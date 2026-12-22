# 修复 KASLR slide 值

本节面向希望理解并修复 “Couldn't allocate runtime area” 错误的用户。这种情况最常见于 Z390、X99 和 X299。

* 注意：本指南要求使用 OpenCore，不再支持 Clover

## 那么 KASLR 是什么

KASLR 是 Kernel address space layout randomization（内核地址空间布局随机化）的缩写，它的用途是安全。具体来说，它让攻击者更难确定内存中重要对象的位置，因为这些位置在不同机器之间以及每次启动之间都是随机的。[关于 KASLR 的更深入解释](https://lwn.net/Articles/569635/)

问题出现在你引入了内存映射较小、或者设备数量过多的硬件时。内核可能确实有空间运行，但也可能只剩下一些碎片化的空闲区域，内核无法完整容纳。这正是 `slide=xxx` 的用武之地：我们不再让 macOS 每次启动时随机选择运行区域，而是把它限制在我们确知可用的位置。

## 这些信息面向谁

正如我之前提到的，本节面向那些内核空间不足、或者内核被移动到过小区域的用户。启动时你通常会遇到类似下面的错误：

```
Error allocating 0x1197b pages at 0x0000000017a80000 alloc type 2
Couldn't allocate runtime area
```

或者一些变体：

```
Only 244/256 slide values are usable!
```

甚至运行 macOS 时直接崩溃：

```
panic(cpu 6 caller 0xffffff801fc057ba): a freed zone element has been modified in zone kalloc.4096: expected 0x3f00116dbe8a46f6 but found 0x3f00116d00000000
```

这些错误最让人头疼的地方在于它们是随机出现的，这也是为什么连续开关机 20 次有时也能解决问题，但只是暂时的。

趣味小知识：寻找可运行区域大约需要 31 毫秒，而手动设置 slide 值平均可以把启动时间缩短 0.207%！！！

## 那我该如何修复

真正的修复方法其实相当简单。你需要：

* **OpenCore 用户**：
  * [OpenRuntime](https://github.com/acidanthera/OpenCorePkg/releases)
  * [OpenShell](https://github.com/acidanthera/OpenCorePkg/releases)（别忘了在 `Root -> Misc -> Tools` 下启用它）

另外还需要配置我们的 config.plist -> Booter：

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，例如日期、时间、NVRAM、电源控制等
* **DevirtualiseMmio**：YES
  * 减少被占用的运行时内存（Stolen Memory），扩大 `slide=N` 可选值的范围，对解决 Z390 上的内存分配问题非常有帮助。
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 值
* **ProtectUefiServices**：NO
  * 保护 UEFI 服务不被固件覆盖，主要与虚拟机、300 系列及更新平台（如 Ice Lake 和 Comet Lake）相关
* **ProvideCustomSlide**：YES
  * 确保内核只选择良好的区域，避开那些可能导致启动失败的区域。结果仍然是随机的，但在随机化时排除了这些不良区域
* **RebuildAppleMemoryMap**：YES
  * 生成与 macOS 兼容的内存映射；在某些笔记本 OEM 固件上可能出问题，所以如果遇到早期启动失败请禁用此项。此项确保我们的内存映射符合内核的预期

## 准备 BIOS

我们需要重置内存映射，是为了让它更具确定性。我的意思是，每次启动之间的差异更小，从而减少边缘情况（内存映射在不同启动之间并不总是一致）。准备步骤如下：

* 更新 BIOS（极其重要，因为早期出厂的 BIOS 已知存在内存映射问题，尤其是 Z390）
* 清除 CMOS
* 启用急需的 BIOS 设置：
  * `Above4GDecoding`：允许设备使用 4GB 以上的内存区域，这意味着 macOS 有更多空间容纳内核，但在某些 X99/X299 主板上可能有问题。
    * 如果遇到问题，请确保 “MMIOH Base” 设置为 12 TB 或更低，因为 macOS 只支持 44 位物理寻址。
    * 注意：在支持 Resizable BAR Support 的 BIOS 上，启用 Above 4G 会解锁该选项。如果启用了它，请确保 Booter -> Quirks -> ResizeAppleGpuBars 设为 `0`。
  * `Boot Options -> Windows8.1/10 mode`：这会确保不会加载老的遗留垃圾。趣味小知识：`other OS` 只是为引导旧版本 Windows 而设计的，并不是为其他操作系统准备的。
* 在 BIOS 中禁用尽可能多的不需要的设备（这意味着每次启动时映射的变化更小，启动失败的机会更少）。常见设置：
  * `CSM`：用于旧式兼容，会添加一堆我们不想要的垃圾。它还可能让 shell 无法使用，导致你无法引导进入。
  * `Intel SGX`：Software Guard Extensions，占用大量空间，在 macOS 中毫无作用。
  * `Parallel Port`：macOS 根本看不到并口。
  * `Serial Port`：我倒是很想知道你们中有多少人在调试内核……
  * `iGPU`：不太理想，但有些系统的内存映射实在太臃肿，iGPU 就是塞不进去。
  * `Thunderbolt`：很多黑苹果的雷雳都无法工作，没有雷雳却带有此选项的主板只会浪费更多空间。
  * `LED lighting`：抱歉了朋友，该说再见了。
  * `Legacy USB`：更多遗留垃圾。

## 测试启动

有了调整好的 EFI、config.plist 和 BIOS 设置，是时候试试新配置了。如果仍然有问题，那看来我们需要深入一步，计算你的 slide 值了。

## 寻找 slide 值

接下来你要做的是，在所选启动管理器中打开 EFI Shell 并运行 `memmap`。这会列出所有内存页及其大小。有趣的部分就从这里开始。

你会看到类似下面的输出：

| 类型 | 起始 | 结束 | 页数 | 属性 |
| :--- | :--- | :--- | :--- | :--- |
| RT_Data | `0000000000000000` | `0000000000000FFF` | `0000000000000001` | `800000000000000F` |
| Available | `0000000000001000` | `0000000000057FFF` | `0000000000000057` | `000000000000000F` |
| Reserved | `0000000000058000` | `0000000000058FFF` | `0000000000000001` | `000000000000000F` |
| Available | `0000000000059000` | `000000000008FFFF` | `0000000000000037` | `000000000000000F` |
| RT_Code | `0000000000090000` | `0000000000090FFF` | `0000000000000001` | `800000000000000F` |
| Available | `0000000000091000` | `000000000009DFFF` | `000000000000000D` | `000000000000000F` |
| Reserved | `000000000009E000` | `000000000009FFFF` | `0000000000000002` | `000000000000000F` |
| Available | `0000000000100000` | `000000005B635FFF` | `000000000005B536` | `000000000000000F` |
| BS_Data | `000000005B636000` | `000000005B675FFF` | `0000000000000040` | `000000000000000F` |
| Available | `000000005B676000` | `000000006AF77FFF` | `000000000000F902` | `000000000000000F` |
| LoaderCode | `000000006AF78000` | `000000006B155FFF` | `00000000000001DE` | `000000000000000F` |
| BS_Data | `000000006B156000` | `000000006B523FFF` | `00000000000003CE` | `000000000000000F` |
| ACPI_NVS | `000000006B524000` | `000000006B524FFF` | `0000000000000001` | `000000000000000F` |
| BS_Data | `000000006B526000` | `000000006B625FFF` | `0000000000000100` | `000000000000000F` |
| Available | `000000006B626000` | `000000006B634FFF` | `000000000000000F` | `000000000000000F` |

现在你可能想知道我们到底怎么把它换算成 slide 值，其实很简单。我们关心的是 `Start` 列中最大的可用值。在这个例子中，最大的是 `000000006B626000`。请注意这些值是十六进制，如果有多个彼此接近的值，你可能需要先把它们转换成十进制。计算 slide 值的方法（macOS 自带的计算器按 ⌘+3 即可进入编程模式）：

`000000006B626000` = `0x6B626000`

(`0x6B626000` - `0x100000`)/`0x200000` = `0x35A`

验证该值是否正确：

`0x100000` + (`0x35A` * `0x200000`) = `0x6B500000`

只要计算结果是**不等于**原始值（`0x6B500000` 对比 `0x6B626000`），就在最终的 slide 值上加 +1。这是由于取整导致的。因此例如 `0x35A` 转成十进制是 `858`，再 +1 就得到 `slide=859`。

> 等等，这比 256 还大啊！

没错，这是因为内存映射中包含了无法使用的 `Above4GDecoding` 区域。所以你需要继续沿着列表往下找，直到找到足够小的值（对我们来说就是 `0000000000100000`）。

为了把公式说明得更清楚一点：

(十六进制值 - `0x100000`)/`0x200000` = 十六进制 slide 值

`0x100000` + (十六进制 slide 值 * `0x200000`) = 你原始的十六进制值（如果不等，就给 slide 值加 +1）

记住这个公式，你能使用的、能得到足够小的 slide 值的最高 Start 值就是 0x20100000。

现在进入你的 config.plist，把 slide 值和其他启动参数放在一起（对我们来说，使用 `0x100000` 时就是 `slide=0`）。如果这个值仍然报错，就尝试第二大的 `Start` 值，依此类推。

有时你会发现计算出的 slide 值是非常小的数，比如 `slide=-0.379150390625`，遇到这种情况请四舍五入为 `slide=0`。

另外，找不到合适 slide 值的用户，也可以在 [r/Hackintosh Discord](https://discord.gg/u8V7N5C) 的 #Sandbox 频道输入 `$slide [insert largest #Pages value]`。

> 可这也太难了吧

别担心，还有一个简单的办法。在 shell 中运行 `memmap` 之后，执行：

```
shell> fs0: //replace with your USB

fs0:\> dir //to verify this is the right directory, if not try fs1 and so on

Directory of fs0:\
01/01/01 3:30p   EFI

fs0:\> memmap > memmap.txt
```

这会在 EFI 根目录下添加一个 `memmap.txt` 文件，然后你可以把它发到 r/Hackintosh Discord 的 #Sandbox 频道，并输入 `$slide [insert a link to memmap.txt]`。

<a id="using-devirtualisemmio"></a>

## 使用 DevirtualiseMmio

DevirtualiseMmio 是一个相当有趣的 Quirk，特别是它能为许多拥有大量 PCI 设备的系统解决一个巨大的障碍，比如某些 Z390 主板，以及几乎所有 HEDT 主板（如 X99 和 X299）。它的做法是接管 MMIO 区域并移除其运行时属性，让这些区域可以作为内核舒适运行的空间；再配合 `ProvideCustomSlide` Quirk，我们既能保留 slide 这一安全特性，又能得到一台可以启动的机器。

对于 Threadripper TRX40 19h 这类问题极其严重的系统，我们需要找出那些并非正常运行所必需的特定区域。这时就轮到 `MmioWhitelist` 登场了。请注意大多数系统不需要设置白名单。

如果在启用 DevirtualiseMmio 的情况下运行 OpenCore 的调试版本，你会在日志中注意到以下内容：

```
21:495 00:009 OCABC: MMIO devirt start
21:499 00:003 OCABC: MMIO devirt 0x60000000 (0x10000 pages, 0x8000000000000001) skip 0
21:503 00:003 OCABC: MMIO devirt 0xFE000000 (0x11 pages, 0x8000000000000001) skip 0
21:506 00:003 OCABC: MMIO devirt 0xFEC00000 (0x1 pages, 0x8000000000000001) skip 0
21:510 00:003 OCABC: MMIO devirt 0xFED00000 (0x1 pages, 0x8000000000000001) skip 0
21:513 00:003 OCABC: MMIO devirt 0xFEE00000 (0x1 pages, 0x800000000000100D) skip 0
21:516 00:003 OCABC: MMIO devirt 0xFF000000 (0x1000 pages, 0x800000000000100D) skip 0
21:520 00:003 OCABC: MMIO devirt end, saved 278608 KB
```

* 注意：如何启用日志写入文件，请参见 [OpenCore 调试](../troubleshooting/debug.md)

这里我们有 6 个区域需要逐一检查哪些是有问题的。最好的办法是先屏蔽除其中一个之外的所有 MMIO 段，逐个尝试每个区域，从而得到一份可用区域的列表。

现在就用上面的例子来创建我们自己的 MmioWhitelist，首先需要把地址从十六进制转换为十进制：

* MMIO devirt 0x60000000 -> 1610612736
* MMIO devirt 0xFE000000 -> 4261412864
* MMIO devirt 0xFEC00000 -> 4273995776
* MMIO devirt 0xFED00000 -> 4275044352
* MMIO devirt 0xFEE00000 -> 4276092928
* MMIO devirt 0xFF000000 -> 4278190080

完成后应该看起来像这样：

![](../images/extras/kaslr-fix-md/mmio-white.png)
