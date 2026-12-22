# Ryzen 与 Threadripper（17h 与 19h）

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | macOS 10.13, High Sierra |

## 起点

制作 config.plist 看起来可能很难，其实并不难。只是需要花点时间，而本指南会告诉你每一项该怎么配置，不会让你无从下手。这也意味着，如果你遇到了问题，请回头检查你的配置项是否都正确。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须明确定义**，OpenCore 没有可回退的默认值，因此**除非明确告知，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **Sample.plist 不能直接照搬使用**，必须根据你的系统进行配置
* **不要使用配置器（CONFIGURATORS）**，它们很少能正确遵循 OpenCore 的配置，甚至像 Mackie's 这类工具还会添加 Clover 属性并损坏 plist！

说完了这些，再快速提醒一下我们需要的工具：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用的 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置（config.plist Setup）](../config.plist/README.md)
* [AMD Kernel Patches](https://github.com/AMD-OSX/AMD_Vanilla)
  * 在 AMD 硬件上引导 macOS 所必需（先留着，下面会讲如何使用）
  * 支持 AMD Family 15h、16h、17h 和 19h

::: warning

在开始设置 OpenCore 之前，请把这页指南多读几遍，确保你已正确完成设置。请注意，截图并不总是最新的，所以请阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/AMD/acpi.png)

### Add

::: tip 信息

这里是为你系统添加 SSDT 的地方，这些对于**引导 macOS** 非常重要，有很多用途，例如 [USB 映射（USB maps）](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不支持的 GPU](../extras/spoof.md) 等等。而对于我们的平台来说，**它甚至是启动的必要条件**。制作方法见这里：[**ACPI 入门（Getting started with ACPI）**](https://dortania.github.io/Getting-Started-With-ACPI/)

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情参见 [ACPI 入门指南（Getting Started With ACPI Guide）](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-CPUR](https://github.com/naveenkrdy/Misc/blob/master/SSDTs/SSDT-CPUR.dsl)** | 修复 B550 和 A520 主板上的 CPU 定义，如果你不是 AMD B550 或 A520 平台，**不要使用**。预编译版本可以在这里找到：[SSDT-CPUR.aml](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-CPUR.aml) |

注意你**不应该**把你生成的 `DSDT.aml` 添加到这里，它已经存在于你的固件中。所以如果这里有它的条目，请从 `config.plist` 中删除该条目，并删除 EFI/OC/ACPI 下对应的文件。

如果你想深入了解如何转储 DSDT、如何制作这些 SSDT 以及如何编译它们，请参阅 [**ACPI 入门（Getting started with ACPI）**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译后的 SSDT 扩展名为 **.aml**（Assembled），需要放入 `EFI/OC/ACPI` 文件夹，并且**必须**在配置文件的 `ACPI -> Add` 中一并声明。

:::

### Delete

用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### Patch

这一节允许我们通过 OpenCore 动态修改 ACPI 的某些部分（DSDT、SSDT 等）。对我们来说，补丁已经由 SSDT 处理了。这是更干净的方案，因为它能让我们用 OpenCore 引导 Windows 和其他操作系统。

### Quirks

与 ACPI 相关的设置，这里全部保持默认即可，这些 Quirks 我们用不到。

## Booter

![Booter](../images/config/config-universal/amd-zen-booter.png)

这一节专门用于设置与 boot.efi 补丁相关的 Quirks，由 OpenRuntime（AptioMemoryFix.efi 的替代品）来完成。

### MmioWhitelist

这一节允许把通常被忽略的内存空间透传给 macOS，配合 `DevirtualiseMmio` 使用时很有用。

### Quirks

::: tip 信息
与 boot.efi 补丁和固件修复相关的设置，我们需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| DevirtualiseMmio | NO | 如果你使用的是 TRx40 平台，请启用此项并按照这里的说明操作：<https://dortania.github.io/OpenCore-Install-Guide/extras/kaslr-fix.html> |
| EnableWriteUnprotector | NO | |
| RebuildAppleMemoryMap | YES | |
| ResizeAppleGpuBars | -1 | 如果你的固件支持增大 GPU Bar 大小（即 Resizable BAR Support），请将其设为 `0` |
| SetupVirtualMap | YES | - 注意 X570、B550、A520 和 TRx40 主板可能需要禁用此项<br/>- 更新到 2020 年末 BIOS 的 X470 和 B450 主板也可能需要禁用此项 |
| SyncRuntimePermissions | YES | |
:::

::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复日期、时间、NVRAM、电源控制等 UEFI 运行时服务
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：NO
  * 此 Quirk 与 RebuildAppleMemoryMap 经常冲突，建议在较新的平台上启用后者并禁用此项。
  * 不过，由于部分 OEM 没有使用最新的 EDKII 构建，你可能会发现上述组合会导致启动早期失败。原因是缺少 `MEMORY_ATTRIBUTE_TABLE`，因此我们建议禁用 RebuildAppleMemoryMap 并启用 EnableWriteUnprotector。更多信息见[故障排查部分](/troubleshooting/extended/kernel-issues.md#stuck-on-eb-log-exitbs-start)
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 提示。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，就可以禁用 `ProvideCustomSlide`。
* **RebuildAppleMemoryMap**：YES
  * 生成与 macOS 兼容的内存映射（Memory Map），在部分笔记本 OEM 固件上可能出问题，如果启动早期失败请禁用此项。
* **ResizeAppleGpuBars**：-1
  * 设为 `0` 时会在引导 macOS 时缩小 GPU PCI Bar 的大小，设为 `-1` 则禁用
  * 此 Quirk 也可以设置其他 PCI Bar 数值，但可能导致不稳定
  * 只有当固件中启用了 Resizable BAR Support 时，才需要将此 Quirk 设为 0。
* **SetupVirtualMap**：YES
  * 修复 SetVirtualAddresses 对虚拟地址的调用
  * B550、A520 和 TRx40 主板应禁用此 Quirk
* **SyncRuntimePermissions**：YES
  * 修复与 MAT 表的对齐问题，存在 MAT 表时引导 Windows 和 Linux 所必需，对 macOS 也推荐开启。主要与使用 RebuildAppleMemoryMap 的用户相关。
:::

## DeviceProperties

![DeviceProperties](../images/config/config-universal/DP-no-igpu.png)

### Add

通过映射设置设备属性。

默认情况下，Sample.plist 的这一节是为音频设置的，而我们会通过 boot-args 中的 layout ID 来完成音频设置，因此也建议从 `Add` 中删除 `PciRoot(0x0)/Pci(0x1b,0x0)`。

简单来说：把这里所有的 PciRoot 都删掉，因为我们不会用到这一节。

### Delete

从映射中移除设备属性，我们可以忽略。

## Kernel

| 内核（Kernel） | 内核补丁（Kernel Patches） |
| :--- | :--- |
| ![Kernel](../images/config/AMD/kernel.png) | ![](../images/config/AMD/kernel-patch.png) |

### Add

这里用于指定要加载哪些 kext、以什么顺序加载，以及每个 kext 面向哪些架构。默认情况下我们建议保留 ProperTree 自动生成的结果，不过对于 32 位 CPU 请参阅下文：

::: details 更多深入信息

你需要牢记的重点是：

* 加载顺序
  * 记住，任何插件都应该在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

再提醒一下：[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R**，按正确顺序自动添加所有 kext，无需手动逐个输入。

* **Arch**
  * 该 kext 支持的架构
  * 目前支持的值有 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * 隐藏在 kext 内部的实际可执行文件路径，你可以右键点击并选择 `Show Package Contents` 来查看 kext 里的路径。通常为 `Contents/MacOS/Kext`，但有些 kext 还藏在 `Plugin` 文件夹下。注意，纯 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 将被注入的最低内核版本，可选值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 该 kext 将被注入的最高内核版本，可选值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * 隐藏在 kext 内部的 `info.plist` 的路径
  * 例如：`Contents/Info.plist`

::: details 内核支持表

| OS X 版本 | MinKernel | MaxKernel |
| :--- | :--- | :--- |
| 10.4 | 8.0.0 | 8.99.99 |
| 10.5 | 9.0.0 | 9.99.99 |
| 10.6 | 10.0.0 | 10.99.99 |
| 10.7 | 11.0.0 | 11.99.99 |
| 10.8 | 12.0.0 | 12.99.99 |
| 10.9 | 13.0.0 | 13.99.99 |
| 10.10 | 14.0.0 | 14.99.99 |
| 10.11 | 15.0.0 | 15.99.99 |
| 10.12 | 16.0.0 | 16.99.99 |
| 10.13 | 17.0.0 | 17.99.99 |
| 10.14 | 18.0.0 | 18.99.99 |
| 10.15 | 19.0.0 | 19.99.99 |
| 11 | 20.0.0 | 20.99.99 |
| 12 | 21.0.0 | 21.99.99 |
| 13 | 22.0.0 | 22.99.99 |
| 14 | 23.0.0 | 23.99.99 |
| 15 | 24.0.0 | 24.99.99 |

:::

### Emulate

::: tip 信息

用于伪造不受支持的 CPU（如 Pentium 和 Celeron），以及在不受支持的 CPU（例如 AMD CPU）上禁用 CPU 电源管理

| Quirk | 启用 |
| :--- | :--- |
| DummyPowerManagement | YES |

:::

::: details 更多深入信息

* **Cpuid1Mask**：留空
  * 伪造 CPUID 的掩码
* **Cpuid1Data**：留空
  * 伪造的 CPUID 数据
* **DummyPowerManagement**：YES
  * NullCPUPowerManagement 的全新替代品，所有基于 AMD CPU 的系统都需要启用，因为它们没有原生电源管理。
* **MinKernel**：留空
  * 上述补丁将被注入的最低内核版本，如果不指定值，则会应用到所有版本的 macOS。可选值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**：留空
  * 上述补丁将被注入的最高内核版本，如果不指定值，则会应用到所有版本的 macOS。可选值见下表
  * 例如：OS X 10.7 对应 `11.99.99`

::: details 内核支持表

| OS X 版本 | MinKernel | MaxKernel |
| :--- | :--- | :--- |
| 10.4 | 8.0.0 | 8.99.99 |
| 10.5 | 9.0.0 | 9.99.99 |
| 10.6 | 10.0.0 | 10.99.99 |
| 10.7 | 11.0.0 | 11.99.99 |
| 10.8 | 12.0.0 | 12.99.99 |
| 10.9 | 13.0.0 | 13.99.99 |
| 10.10 | 14.0.0 | 14.99.99 |
| 10.11 | 15.0.0 | 15.99.99 |
| 10.12 | 16.0.0 | 16.99.99 |
| 10.13 | 17.0.0 | 17.99.99 |
| 10.14 | 18.0.0 | 18.99.99 |
| 10.15 | 19.0.0 | 19.99.99 |
| 11 | 20.0.0 | 20.99.99 |
| 12 | 21.0.0 | 21.99.99 |
| 13 | 22.0.0 | 22.99.99 |

:::

### Force

用于从系统卷加载 kext，只对较旧的操作系统有意义，因为这些系统中某些 kext 不在缓存里（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### Block

阻止某些 kext 加载。与我们无关。

### Patch

这里就是 AMD 内核补丁发挥作用的地方。请注意，如果你是从 Clover 迁移过来的，Clover 中的 `KernelToPatch` 和 `MatchOS` 在 OpenCore 中分别对应 `Kernel` 和 `MinKernel`/ `MaxKernel`。最新的 AMD 内核补丁始终可以在 [AMD Vanilla GitHub 仓库](https://github.com/AMD-OSX/AMD_Vanilla) 找到。

内核补丁：

* [Ryzen/Threadripper (17h/19h)](https://github.com/AMD-OSX/AMD_Vanilla) (10.13 - 12.x)

合并方法：

* 打开两个文件，
* 从 config.plist 中删除 `Kernel -> Patch` 这一节
* 从 patches.plist 复制 `Kernel -> Patch` 这一节
* 粘贴回 config.plist 中原来放旧补丁的位置

![](../images/config/AMD/kernel.gif)

你还需要修改四个补丁，它们都名为 `algrey - Force cpuid_cores_per_package`。你只需要修改 `Replace` 的值。应将：

* `B8000000 0000` => `B8 <core count> 0000 0000`
* `BA000000 0000` => `BA <core count> 0000 0000`
* `BA000000 0090` => `BA <core count> 0000 0090`
* `BA000000 00` => `BA <core count> 0000 00`

其中 `<core count>` 替换为你 CPU 的物理核心数（十六进制）。例如，8 核的 5800X 新的 Replace 值应为：

* `B8 08 0000 0000`
* `BA 08 0000 0000`
* `BA 08 0000 0090`
* `BA 08 0000 00`

::: details 核心数 => 十六进制对照表

| 核心数 | 十六进制 |
| :--------- | :---------- |
| 2 核 | `02` |
| 4 核 | `04` |
| 6 核 | `06` |
| 8 核 | `08` |
| 12 核 | `0C` |
| 16 核 | `10` |
| 24 核 | `18` |
| 32 核 | `20` |
| 64 核 | `40` |

:::

### Quirks

::: tip 信息

与内核相关的设置，我们需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| ProvideCurrentCpuInfo | YES | |
| XhciPortLimit | YES | 如果运行 macOS 11.3 及以上版本请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时才需要。AMD 用户可以忽略
* **AppleXcpmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时才需要。AMD 用户可以忽略
* **AppleXcpmExtraMsrs**：NO
  * 禁用不受支持的 CPU（如 Pentium 和部分 Xeon）所需的多重 MSR 访问
* **CustomSMBIOSGuid**：NO
  * 为设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常对戴尔笔记本有用
  * 将此 Quirk 与 `PlatformInfo -> UpdateSMBIOSMode -> Custom` 同时启用，会禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。请自行承担风险。
* **DisableIoMapper**：NO
  * AMD 没有 DMAR 或 VT-D 支持，所以无关
* **DisableIoMapperMapping**：NO
  * AMD 没有 DMAR 或 VT-D 支持，所以无关
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 kext 在没有 `keepsyms=1` 的情况下也能更稳定地运行
* **DisableRtcChecksum**：NO
  * 防止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或直接进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 无线网卡时遇到 Continuity 功能问题的用户有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 LAPIC 中断导致的内核崩溃，通常惠普系统需要。在 Clover 中的对应项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 对 64 位 CPU 的 SSSE3 要求，主要针对 64 位 Pentium 4 CPU（例如 Prescott）
* **PanicNoKextDump**：YES
  * 允许在内核崩溃时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中 Apple 驱动程序因电源状态变化导致的内核崩溃，最常见于数字音频。
* **ProvideCurrentCpuInfo**：YES
  * 为 AMD 平台向内核提供 CPU 频率值。
* **SetApfsTrimTimeout**：`-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时时间（微秒），仅适用于 macOS 10.14 及更高版本中存在问题的 SSD。
* **XhciPortLimit**：YES
  * 这实际上是 15 端口限制补丁，不要依赖它，它并不是修复 USB 问题的可靠方案。请尽可能制作 [USB 映射（USB map）](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3 及更高版本中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成映射，要么[在 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧的版本。

:::

### Scheme

与旧系统引导相关的设置（即 10.4-10.6），大多数人可以跳过；如果你打算引导旧版 macOS，可以看下面：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于忽略 kernelcache 的校验和，转而使用可用的最新缓存。在 10.6 上可以帮助提升很多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核的架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你引导的是需要 32 位内核的旧系统（即 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，所以 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用此项
      * 在 10.4/5 中 `x86_64` 仍使用 32 位内核空间，但会确保 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐 `Auto` 以获得最佳支持

:::

## Misc

![Misc](../images/config/config-universal/misc.png)

### Boot

::: tip 信息

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在启动选择器中隐藏补充条目，例如 macOS 恢复模式和各种工具。隐藏辅助条目可能会提升多磁盘系统的启动速度。你可以在启动选择器中按空格键显示这些条目

:::

### Debug

::: tip 信息

对调试 OpenCore 启动问题很有帮助：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志记录，便于调试。注意仅 10.15.4 及更高版本支持
* **ApplePanic**：YES
  * 尝试把内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决启动早期的问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **SysReport**：NO
  * 对调试很有帮助，例如转储 ACPI 表
  * 注意此项仅限 OpenCore 的 DEBUG 版本
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的调试版本

这些数值基于 [OpenCore 调试](../troubleshooting/debug.md) 中计算得出的结果

:::

### Security

::: tip 信息

安全设置基本不言自明，**不要跳过**。我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，让 OpenCore 自动设置与你 SMBIOS 对应的正确值。下一页会更详细地介绍这个设置。 |
| Vault | Optional | 这是一个单词，不要省略这个设置。如果不设为 Optional 你会后悔的，注意区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在启动选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于获取个性化的安全启动标识符，目前由于 macOS 安装程序的 bug，此 Quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用认证重启，这样重启时无需再次输入密码。这可以被视为安全风险，因此是可选项
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **Vault**：`Optional`
  * 我们不会涉及 Vault 功能，所以可以忽略；**如果设为 Secure 将无法启动**
  * 这是一个单词，不要省略这个设置。如果不设为 `Optional` 你会后悔的，注意区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用的驱动器，详情请参阅 [安全（Security）](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 一节。**保持默认值将无法引导 USB 设备**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅 [安全（Security）](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 一节。
  * 注意：在已安装的系统上升级 OpenCore 可能会导致启动早期失败。解决方法见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OC 调试工具（例如 shell），ProperTree 的快照功能会自动为你添加这些条目。

### Entries

用于指定 OpenCore 无法自动找到的非标准启动路径。

这里不展开介绍，更多信息请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### Add

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值即可满足我们的需要。更多信息见深入说明部分

:::

::: details 更多深入信息

引导器路径（Booter Path），主要用于修改界面

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black（黑色）
  * `BFBFBF00`：Light Gray（浅灰色）

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要对使用 RTCMemoryFixup 的用户有意义

:::

::: details 更多深入信息

* **rtc-blacklist**：<>
  * 与 RTCMemoryFixup 配合使用，更多信息见：[修复 RTC 写入问题（Fixing RTC write issues）](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略此项

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（verbose），引导时会显示滚动的幕后文本，而不是 Apple 标志和进度条。这对任何黑苹果玩家都极其宝贵，因为它能让你看到启动过程的内部细节，帮助你定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃时自动重启。这样你*有望*收集到一些有用信息，顺着线索解决问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉操作系统在内核崩溃时同时打印符号。这能让你更清楚地了解是什么导致了崩溃。 |
| **npci=0x3000** | 禁用与 `kIOPCIConfiguratorPFM64` 和 `gIOPCITunnelledKey` 相关的一些 PCI 调试。这是在 BIOS 中开启 Above 4G Decoding 的替代方案。除非 BIOS 里没有这个选项，否则不要使用。当卡在 `[PCI configuration begin]` 时（由于 PCI 通道存在 IRQ 冲突）需要用到。[来源](https://opensource.apple.com/source/IOPCIFamily/IOPCIFamily-370.0.2/IOPCIBridge.cpp.auto.html) |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，可查看[支持的编解码器（supported codecs）](https://github.com/acidanthera/applealc/wiki/supported-codecs)来确定你的具体系统应使用哪个 layout。更多信息见[安装后页面（Post-Install Page）](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **agdpmod=pikera** | 用于在部分 Navi GPU（RX 5000 与 6000 系列）上禁用板卡 ID 检查，不添加此项会黑屏。**没有 Navi 显卡就不要用**（即 Polaris 和 Vega 显卡不应使用） |
| **-radcodec** | 用于允许官方不支持的 AMD GPU（经伪装）使用硬件视频编码器 |
| **radpg=15** | 用于禁用某些电源门控模式，有助于正确初始化基于 AMD Cape Verde 的 GPU |
| **unfairgva=1** | 用于修复受支持的 AMD GPU 上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 中为 Maxwell 和 Pascal 显卡启用 NVIDIA 的 Web Drivers |

* **csr-active-config**：`00000000`
  * “系统完整性保护（SIP）”的设置。
  * csr-active-config 默认值为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总的来说我们建议保持启用以获得最佳的安全性。更多信息见故障排查页面：[禁用 SIP（Disabling SIP）](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包安装并破坏启动顺序；这很重要，因为这些固件更新是为真机 Mac 准备的，在这里无法工作。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要，格式为 `lang-COUNTRY:keyboard`，建议留空，不过你也可以自行指定（**Sample 配置中默认为俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 的类型可以改为 String，这样就能直接输入 `en-US:0`，而不用转换成十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空值（例如 `<>`），这样首次启动时会强制显示语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### Delete

::: tip 信息

强制重写 NVRAM 变量。请注意 `Add` **不会覆盖** NVRAM 中已有的值，因此像 `boot-args` 这样的值不要在这里处理。我们需要修改以下内容：

| Quirk | 启用 |
| :--- | :--- |
| WriteFlash | YES |

:::

::: details 更多深入信息

* **LegacySchema**
  * 用于分配 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：YES
  * 允许把所有添加的变量写入闪存。

:::

## PlatformInfo

![PlatformInfo](../images/config/config-universal/iMacPro-smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用程序。

在本例中，我们选择 MacPro7,1 的 SMBIOS，不过某些 SMBIOS 与特定 GPU 的兼容性会比其他的更好：

* MacPro7,1：AMD Polaris 及更新型号
  * 注意 MacPro7,1 仅支持 macOS 10.15 Catalina 及更高版本
* iMacPro1,1：NVIDIA Maxwell 和 Pascal 或 AMD Polaris 及更新型号
  * 如果需要 High Sierra 或 Mojave 请使用它，否则使用 MacPro7,1
* iMac14,2：NVIDIA Maxwell 和 Pascal
  * 如果使用 NVIDIA 显卡安装 Web Drivers 后在 iMacPro1,1 上黑屏，请使用它
* MacPro6,1：AMD GCN GPU（受支持的 HD 以及 R5/R7/R9 系列）

运行 GenSMBIOS，选择选项 1 下载 MacSerial，再选择选项 3 生成 SMBIOS。输出结果大致如下：

```sh
  #######################################################
 #               MacPro7,1 SMBIOS Info                 #
#######################################################

Type:         MacPro7,1
Serial:       F5KZV0JVP7QM
Board Serial: F5K9518024NK3F7JC
SmUUID:       535B897C-55F7-4D65-A8F4-40F4B96ED394
Apple ROM:    001D4F0D5E22
```

顺序为 `Product | Serial | Board Serial (MLB)`

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

`Apple ROM` 部分复制到 Generic -> ROM。

**提醒：你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入你的序列号时，应该会看到类似 “Unable to check coverage for this serial number.” 的提示。**

**Automatic**：YES

* 基于 Generic 小节而非 DataHub、NVRAM 和 SMBIOS 小节生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不是 Windows 磁盘上第一个分区的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值，以避免在 Big Sur 及更高版本中发生固件更新，主要适用于真机 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 表示自动检测类型，如有需要也可以覆盖此值。可选值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 将厂商字段替换为 Acidanthera，大多数情况下把厂商设为 Apple 并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为板载焊接，纯属外观显示，因此推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；对于需要 `CustomSMBIOSGuid` Quirk 的戴尔笔记本请使用 `Custom`
  * 设为 `Custom` 并启用 `CustomSMBIOSGuid` Quirk，也可以禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。请自行承担风险

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi.png)

**ConnectDrivers**：YES

* 强制加载 .efi 驱动；改为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都会自行连接，例如某些文件系统驱动可能无法加载。

### Drivers

在这里添加你的 .efi 驱动。

这里只应包含以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用传统 NVRAM 时对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 部分驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只加载 macOS Big Sur 及更高版本的 APFS 驱动。如果你引导的是 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置的话，OpenCore 可能找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果引导的是这些较旧的 macOS 版本，可以跳过这一节。

::: tip APFS Versions

如果要修改最低版本，MinVersion 和 MinDate 必须同时设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关，我们可以忽略（保持默认）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 和 Audio 小节的更多用法，请参阅安装后页面：[添加图形界面与启动音（Add GUI and Boot-chime）](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与 boot.efi 的键盘透传相关，用于 FileVault 和热键支持。这里全部保持默认即可，我们用不到这些 Quirk。更多细节见：[安全与 FileVault（Security and FileVault）](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的可视输出相关，这里全部保持默认即可，我们用不到这些 Quirk。

::: details 更多深入信息

| 输出项 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要对虚拟机、旧款 Mac 和 FileVault 用户有意义。更多细节见：[安全与 FileVault（Security and FileVault）](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirk，我们需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| UnblockFsConnect | NO | 主要是惠普主板需要 |

:::

::: details 更多深入信息

* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，适用于即使禁用 Secure Boot 也不允许加载第三方固件驱动的有缺陷固件。
  * 如果运行在 Microsoft Surface 设备上，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要此项，并且建议在所有系统上启用，以确保更新安装正常、启动磁盘（Startup Disk）控制面板正常工作等。

* **UnblockFsConnect**：NO
  * 某些固件会以 By Driver 模式打开分区句柄并加以阻止，导致文件系统协议无法安装。主要出现在惠普系统上未列出任何驱动器的情况

:::

### ReservedMemory

用于预留某些内存区域、不让操作系统使用，主要对 Sandy Bridge 核显或内存有问题的系统有意义。本指南不涉及此 Quirk 的使用。

## 收尾清理

现在你可以保存文件，并将它放到 EFI 分区下的 EFI/OC 目录中了。

如果你遇到启动问题，请务必先阅读[故障排查部分](../troubleshooting/troubleshooting.md)；如果仍然无法解答你的疑问，我们还有很多资源可供使用：

* [AMD OS X Discord](https://discord.gg/EfCYAJW)
* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)

## AMD BIOS 设置

* 注意：这些选项大多可能并不存在于你的固件中，我们建议尽可能对照设置，但如果 BIOS 里找不到很多选项也不必过于担心

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串行/COM 端口）
* Parallel Port（并行端口）
* Compatibility Support Module (CSM)（兼容性支持模块）（**大多数情况下必须关闭，开启此选项时经常出现 `gIO` 之类的 GPU 错误/卡顿**）
* IOMMU

**3990X 用户特别注意**：macOS 内核目前不支持超过 64 个线程，如果检测到更多线程就会内核崩溃。3990X CPU 总共有 128 个线程，因此需要禁用一半。这种情况我们建议在 BIOS 中禁用超线程（Hyper-Threading）。

### 启用

* Above 4G Decoding（**此项必须开启；如果找不到该选项，请在 boot-args 中添加 `npci=0x3000`。不要同时开启此选项和 npci。**）
  * 如果你使用的是技嘉/猎鹰（Gigabyte/Aorus）或华擎（ASRock）主板，开启此选项可能导致某些驱动（例如有线网卡）失效，或者导致其他系统无法启动；如果确实出现这种情况，请禁用此选项并改用 npci
  * 2020 年及以后的 BIOS 说明：开启 Above4G 后，部分 X570 及更新的主板可能会出现 Resizable BAR Support 选项。如果启用了它，请确保 Booter -> Quirks -> ResizeAppleGpuBars 设为 `0`。
* EHCI/XHCI Hand-off
* OS type（操作系统类型）：Windows 8.1/10 UEFI Mode（部分主板可能需要选择 “Other OS”）
* SATA Mode（SATA 模式）：AHCI

# 完成这些之后，我们还需要修改几个额外的值。请前往 [Apple Secure Boot 页面](../config.plist/security.md)
