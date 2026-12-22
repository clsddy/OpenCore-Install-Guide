# 硬件限制

在开始安装 macOS 之前，有大量硬件限制是你必须了解的。这是因为 Apple 支持的硬件数量有限，所以我们要么受限于 Apple，要么受限于社区制作的补丁。

需要确认的主要硬件部分如下：

[[toc]]

关于这方面的更详细指南，请参见：

* [GPU 选购指南](https://dortania.github.io/GPU-Buyers-Guide/)
  * 检查你的 GPU 是否受支持，以及你能运行哪个 macOS 版本。
* [无线网卡选购指南](https://dortania.github.io/Wireless-Buyers-Guide/)
  * 检查你的 WiFi 网卡是否受支持。
* [反硬件选购指南](https://dortania.github.io/Anti-Hackintosh-Buyers-Guide/)
  * 关于应避开哪些硬件、你的硬件可能遇到哪些坑的综合指南。

## CPU 支持

关于 CPU 支持，情况分解如下：

* 32 位和 64 位 CPU 都受支持
  * 但这要求操作系统支持你的架构，详见下方的 CPU 要求小节
* Intel 的桌面级 CPU 受支持。
  * 本指南支持 Yonah 到 Comet Lake。
* Intel 的高端桌面（HEDT）和服务器 CPU。
  * 本指南支持 Nehalem 到 Cascade Lake X。
* Intel 的 Core“i”和 Xeon 系列笔记本 CPU
  * 本指南支持 Arrandale 到 Ice Lake。
  * 注意，移动版 Atom、Celeron 和 Pentium CPU 不受支持
* AMD 的桌面级 Bulldozer（15h）、Jaguar（16h）和 Ryzen（17h）CPU
  * 笔记本 CPU **不**受支持
  * 注意，AMD 平台下并非 macOS 的所有功能都受支持，详见下文

**更多深入信息请参见：[反硬件选购指南](https://dortania.github.io/Anti-Hackintosh-Buyers-Guide/)**

::: details CPU 要求

架构要求

* 32 位 CPU 在 10.4.1 至 10.6.8 中受支持
  * 注意 10.7.x 要求 64 位用户空间，因此 32 位 CPU 最高只能用到 10.6
* 64 位 CPU 从 10.4.1 到当前版本均受支持

SSE 要求：

* 所有 Intel 版 OS X/macOS 都需要 SSE3
* 所有 64 位版 OS X/macOS 都需要 SSSE3
  * 对于缺少 SSSE3 的 CPU（即某些 64 位 Pentium），我们建议运行 32 位用户空间（`i386-user32`）
* macOS 10.12 及更新版本需要 SSE4
* macOS 10.14 及更新版本需要 SSE4.2
  * 仅支持 SSE4.1 的 CPU 可通过 [telemetrap.kext](https://forums.macrumors.com/threads/mp3-1-others-sse-4-2-emulation-to-enable-amd-metal-driver.2206682/post-28447707) 获得支持
  * 较新的 AMD 驱动在 Metal 支持方面同样需要 SSE4.2。解决方法请参见：[MouSSE：SSE4.2 模拟](https://forums.macrumors.com/threads/mp3-1-others-sse-4-2-emulation-to-enable-amd-metal-driver.2206682/)
* macOS 13 及更新版本需要 AVX2

::: details macOS Ventura 与 AVX2 详情

macOS Ventura 放弃了对 Haswell 之前 CPU 的支持。大部分用户空间现在都要求 AVX2 支持，此外，AMD Polaris GPU 驱动以及某些 kext 中也使用了 AVX2 指令。虽然这些 kext 可以[打补丁](https://forums.macrumors.com/threads/monterand-probably-the-start-of-an-ongoing-saga.2320479/post-31125212)或[降级](https://github.com/dortania/OpenCore-Legacy-Patcher/blob/92ff4244ae78de715977d9f8d054cdf9bdce4011/payloads/Kexts/Misc/NoAVXFSCompressionTypeZlib-AVXpel-v12.6.zip)，但 Polaris GPU 驱动和大部分用户空间对 AVX2 的依赖过深，无法打补丁。

Apple 在 Ventura 中留下了一份不使用 AVX2 指令的 dyld 缓存，以支持 Apple Silicon 机器上的 Rosetta，但这份缓存默认不会安装。你可以使用 [CryptexFixup](https://github.com/acidanthera/CryptexFixup) 强制安装该 dyld 缓存，但是：

* 如果 Apple 将来为 Rosetta 添加 AVX2 支持，可能会随时移除这份缓存
* 增量更新（1-3GB 的小更新）将不再可用，你必须安装完整更新（12GB），因为增量更新只包含 Apple Silicon 机器上的非 AVX2 缓存
* 在没有 AVX2 的机器上，Polaris GPU 仍然不受支持

由于这些限制，Dortania 指南将不再为 Ventura 及以上版本支持 Haswell 之前的 CPU。这些 CPU 的页面仍会针对 Monterey 保持更新。

:::

固件要求：

* OS X 10.4.1 到 10.4.7 需要 EFI32（即 OpenCore 的 IA32（32 位）版本）
  * OS X 10.4.8 到 10.7.5 同时支持 EFI32 和 EFI64
* OS X 10.8 及更新版本需要 EFI64（即 OpenCore 的 x64（64 位）版本）
* OS X 10.7 到 10.9 需要 OpenPartitionDxe.efi 才能引导恢复分区

内核要求：

* OS X 10.4 和 10.5 仅支持 32 位内核空间，因此需要 32 位 kext
  * OS X 10.6 和 10.7 同时支持 32 位和 64 位内核空间
* OS X 10.8 及更新版本仅支持 64 位内核空间，因此需要 64 位 kext
  * 运行 `lipo -archs` 可以查看你的 kext 支持哪些架构（记得在二进制文件本身上运行，而不是 .kext 包）

核心数/线程数限制：

* OS X 10.10 及更早版本在线程数超过 24 时可能无法启动（表现为 `mp_cpus_call_wait() timeout` 内核崩溃）
* OS X 10.11 及更新版本有 64 线程限制
* 可以使用启动参数 `cpus=` 作为变通方案，或者禁用超线程

特别说明：

* OS X 10.6 及更旧版本需要启用 RebuildAppleMemoryMap
  * 这是为了解决早期内核的问题

:::

::: details Intel CPU 支持图表

以下支持情况基于原版内核（Vanilla Kernels，即未做任何修改）：

| CPU 代际 | 初始支持版本 | 最后支持版本 | 备注 | CPUID |
| :--- | :--- | :--- | :--- | :--- |
| [Pentium 4](https://en.wikipedia.org/wiki/Pentium_4) | 10.4.1 | 10.5.8 | 仅用于开发套件 | 0x0F41 |
| [Yonah](https://en.wikipedia.org/wiki/Yonah_(microprocessor)) | 10.4.4 | 10.6.8 | 32 位 | 0x0006E6 |
| [Conroe](https://en.wikipedia.org/wiki/Conroe_(microprocessor)), [Merom](https://en.wikipedia.org/wiki/Merom_(microprocessor)) | 10.4.7 | 10.11.6 | 无 SSE4 | 0x0006F2 |
| [Penryn](https://en.wikipedia.org/wiki/Penryn_(microarchitecture)) | 10.4.10 | 10.13.6 | 无 SSE4.2 | 0x010676 |
| [Nehalem](https://en.wikipedia.org/wiki/Nehalem_(microarchitecture)) | 10.5.6 | 12.7.6 | N/A | 0x0106A2 |
| [Lynnfield](https://en.wikipedia.org/wiki/Lynnfield_(microprocessor)), [Clarksfield](https://en.wikipedia.org/wiki/Clarksfield_(microprocessor)) | 10.6.3 | ^^ | 10.14 及以上不支持 iGPU | 0x0106E0 |
| [Westmere, Clarkdale, Arrandale](https://en.wikipedia.org/wiki/Westmere_(microarchitecture)) | 10.6.4 | ^^ | ^^ | 0x0206C0 |
| [Sandy Bridge](https://en.wikipedia.org/wiki/Sandy_Bridge) | 10.6.7 | ^^ | ^^ | 0x0206A0(M/H) |
| [Ivy Bridge](https://en.wikipedia.org/wiki/Ivy_Bridge_(microarchitecture)) | 10.7.3 | ^^ | 12+ 不支持 iGPU | 0x0306A0(M/H/G) |
| [Ivy Bridge-E5](https://en.wikipedia.org/wiki/Ivy_Bridge_(microarchitecture)) | 10.9.2 | ^^ | N/A | 0x0306E0 |
| [Haswell](https://en.wikipedia.org/wiki/Haswell_(microarchitecture)) | 10.8.5 | <span style="color:green"> 当前 </span> | 13+ 不支持 iGPU | 0x0306C0(S) |
| [Broadwell](https://en.wikipedia.org/wiki/Broadwell_(microarchitecture)) | 10.10.0 | ^^ | ^^ | 0x0306D4(U/Y) |
| [Skylake](https://en.wikipedia.org/wiki/Skylake_(microarchitecture)) | 10.11.0 | ^^ | 当前 | 0x0506e3(H/S) 0x0406E3(U/Y) |
| [Kaby Lake](https://en.wikipedia.org/wiki/Kaby_Lake) | 10.12.4 | ^^ | ^^ | 0x0906E9(H/S/G) 0x0806E9(U/Y) |
| [Coffee Lake](https://en.wikipedia.org/wiki/Coffee_Lake) | 10.12.6 | ^^ | ^^ | 0x0906EA(S/H/E) 0x0806EA(U)|
| [Amber](https://en.wikipedia.org/wiki/Kaby_Lake#List_of_8th_generation_Amber_Lake_Y_processors), [Whiskey](https://en.wikipedia.org/wiki/Whiskey_Lake_(microarchitecture)), [Comet Lake](https://en.wikipedia.org/wiki/Comet_Lake_(microprocessor)) | 10.14.1 | ^^ | ^^ | 0x0806E0(U/Y) |
| [Comet Lake](https://en.wikipedia.org/wiki/Comet_Lake_(microprocessor)) | 10.15.4 | ^^ | ^^ | 0x0906E0(S/H)|
| [Ice Lake](https://en.wikipedia.org/wiki/Ice_Lake_(microprocessor)) | ^^ | ^^ | ^^ | 0x0706E5(U) |
| [Rocket Lake](https://en.wikipedia.org/wiki/Rocket_Lake) | ^^ | ^^ | 需要 Comet Lake CPUID | 0x0A0671 |
| 更新的 CPU | <span style="color:red"> N/A </span> | ^^ | ^^ | N/A |

:::

::: details macOS 中 AMD CPU 的限制

遗憾的是，macOS 的许多功能在 AMD 平台上完全不支持，还有许多功能只有部分可用。这些包括：

* 依赖 AppleHV 的虚拟机
  * 包括 VirtualBox、VMWare、Parallels、Docker、Android Studio 等
  * VirtualBox 6、VMware 10 和 Parallels 13.1.0 确实支持它们自己的虚拟机监控程序，但使用这些过时的虚拟机软件会带来很大的安全威胁
* Adobe 以及 Intel MKL/OneAPI 库支持
  * Adobe 的大部分软件套装依赖 Intel 的 Memfast 指令集，在 AMD CPU 上会崩溃
  * 其他应用会用到 Intel 的 MKL/OneAPI 库，这些库假定 macOS 只运行在 Intel CPU 上，因此在 AMD 上无法正常工作
  * 你可以使用 [AMDFriend](https://github.com/NyaomiDEV/AMDFriend) 之类的补丁工具来绕过这个问题
* 32 位支持
  * 对于仍在 Mojave 及更低版本中依赖 32 位软件的用户，请注意原版补丁不支持 32 位指令
  * 一种变通方法是安装[定制内核](https://files.amd-osx.com/?dir=Kernels)，但你会失去 iMessage 支持，而且这些内核不提供任何支持
* 许多应用的稳定性问题
  * 音频类应用最容易出问题，例如 Logic Pro
  * DaVinci Resolve 也已知偶发问题

:::

## GPU 支持

::: tip

有关兼容 GPU 的信息，请参阅 [GPU 选购指南](https://dortania.github.io/GPU-Buyers-Guide/)。

:::

另外，对于**配备独立显卡的笔记本**，有几点重要说明：

* 90% 的独立显卡都无法使用，因为它们的接线方式（可切换显卡）是 macOS 不支持的。对于 NVIDIA 独立显卡，这通常称为 Optimus。这些独立显卡无法驱动内置显示屏，所以一般建议禁用它们并断电（本指南后文会介绍）。
* 不过在某些情况下，独立显卡负责驱动所有外接输出（HDMI、mini DisplayPort 等），它可能能用也可能不能用；如果确实能用，你就必须让这张显卡保持开启并运行。
* 另外，也有少数笔记本并不使用可切换显卡，因此独立显卡可以直接使用（如果 macOS 支持），但这些机型的布线和设置通常也会带来问题。

<a id="motherboard-support"></a>

## 主板支持

在绝大多数情况下，只要 CPU 受支持，所有主板都受支持。

::: details MSI（微星）500 系列 AMD 主板说明

~~例外是 MSI 500 系列 AMD 主板（A520、B550 和 X570）。这些主板在 macOS Monterey 及以上版本中存在问题：~~

* ~~PCIe 设备不总是能被正确枚举~~
* ~~为支持 Zen 3 而发布的 BIOS 更新会破坏启动~~

~~建议这些主板使用 macOS Big Sur 或更早版本。~~

多亏了 CaseySJ，这个问题已经在最新版的 AMD 原版补丁中得到修复！

:::

## 存储支持

在绝大多数情况下，所有 SATA 硬盘都受支持，大多数 NVMe 硬盘也是如此。只有少数例外：

* **Samsung PM981、PM991 和 Micron 2200S NVMe SSD**
  * 这些 SSD 开箱即不兼容（会导致内核崩溃），因此需要 [NVMeFix.kext](https://github.com/acidanthera/NVMeFix/releases) 来修复这些内核崩溃。注意，即使使用 NVMeFix.kext，这些硬盘仍可能导致启动问题。
  * 顺便一提，Samsung 970 EVO Plus NVMe SSD 也曾有同样的问题，但已通过固件更新修复；更新（通过 Samsung Magician 在 Windows 下获取，或使用可启动 ISO）可在[此处](https://www.samsung.com/semiconductor/minisite/ssd/download/tools/)获取。
  * 另外需要注意的是，使用 [Intel Optane Memory](https://www.intel.com/content/www/us/en/architecture-and-technology/optane-memory.html) 或 [Micron 3D XPoint](https://www.micron.com/products/advanced-solutions/3d-xpoint-technology) 为 HDD 加速的笔记本在 macOS 中不受支持。有些用户报告在 Catalina 下甚至连读写都正常，但我们强烈建议拆掉该硬盘，以免出现潜在的启动问题。
    * 注意，如果 Optane 部分在 macOS 中被禁用，Intel Optane Memory H10/H20 型号是兼容的。更多信息见[此处](https://blog.csdn.net/weixin_46341175/article/details/126626808)（[中文原文](https://zhuanlan.zhihu.com/p/429073173)）。
  
* **Intel 600p**
  * 虽然并非完全无法启动，但请注意该型号可能导致大量问题。[Any fix for Intel 600p NVMe Drive? #1286](https://github.com/acidanthera/bugtracker/issues/1286)
  * 660p 型号没有问题

## 有线网络

几乎所有有线网卡在 macOS 中都有某种形式的支持，要么通过内置驱动，要么通过社区制作的 kext。主要例外：

* Intel I225-V 2.5Gb 网卡
  * 出现在高端桌面级 Comet Lake 主板上
  * 需要设备属性：[来源](https://www.hackintosh-forum.de/forum/thread/48568-i9-10900k-gigabyte-z490-vision-d-er-läuft/?postID=606059#post606059) 和 [示例](config.plist/comet-lake.md#deviceproperties)
* Intel I350 1Gb 服务器网卡
  * 常见于各代 Intel 和 Supermicro 服务器主板
  * [需要设备属性](config-HEDT/ivy-bridge-e.md#deviceproperties)
* Intel 10Gb 服务器网卡
  * [X520 和 X540 芯片组](https://www.tonymacx86.com/threads/how-to-build-your-own-imac-pro-successful-build-extended-guide.229353/) 有可行的变通方案
* Mellanox 和 Qlogic 服务器网卡

## 无线网络

笔记本自带的 WiFi 网卡大多不受支持，因为它们通常是 Intel/Qualcomm 的。运气好的话，你可能有一块受支持的 Atheros 网卡，但支持只到 High Sierra。

最好的选择是换一块受支持的 Broadcom 网卡；推荐型号见 [无线网卡选购指南](https://dortania.github.io/Wireless-Buyers-Guide/)。

注意：Intel WiFi 在 macOS 上由第三方驱动非官方支持，有关驱动和受支持网卡的更多信息，请查看 [无线网卡选购指南](https://dortania.github.io/Wireless-Buyers-Guide/)。

## 其他杂项

* **指纹传感器**
  * 目前无法模拟 Touch ID 传感器，因此指纹传感器无法使用。
* **Windows Hello 人脸识别**
  * 部分笔记本配备的 WHFR 通过 I2C 连接（并经你的 iGPU 工作），这些无法使用。
  * 部分笔记本配备的 WHFR 通过 USB 连接，运气好的话摄像头功能可用，但其他功能都没有。
* **Intel Smart Sound Technology**
  * 配备 Intel SST 的笔记本，连接到它的设备（通常是内置麦克风）都无法工作，因为不受支持。你可以在 Windows 的设备管理器中查看。
* **耳机耳麦二合一接口**
  * 部分配备二合一耳机接口的笔记本无法通过该接口获得音频输入，只能使用内置麦克风或通过 USB 连接外置音频输入设备。
* **Thunderbolt USB-C 接口**
  * （Hackintosh）Thunderbolt 在 macOS 中的支持目前仍不稳定，对于大多数当前笔记本所带的 Alpine Ridge 控制器更是如此。已经有人尝试让控制器保持通电，从而使 Thunderbolt 和 USB-C 热插拔可用，但代价是内核崩溃和/或睡眠后 USB-C 失效。如果你想使用该接口的 USB-C 部分且希望能睡眠，就必须在启动时插入并保持插入。
  * 注意：这不适用于仅有 USB-C 的接口——只适用于 Thunderbolt 3 与 USB-C 合并的接口。
  * 在 BIOS 中禁用 Thunderbolt 也能解决这个问题。
