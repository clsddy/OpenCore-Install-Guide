# 笔记本 Coffee Lake 与 Whiskey Lake

| 支持情况 | 版本 |
| :--- | :--- |
| 最初支持的 macOS 版本（[Coffee Lake](https://en.wikipedia.org/wiki/Coffee_Lake)） | macOS 10.13, High Sierra |
| 最初支持的 macOS 版本（[Whiskey Lake](https://en.wikipedia.org/wiki/Whiskey_Lake_(microarchitecture))） | macOS 10.14.1, Mojave |

## 起点

制作 config.plist 听起来可能很难，其实并不难。它只是需要花一些时间，而本指南会告诉你如何配置每一项，你不会被晾在一边。这也意味着，如果你遇到了问题，请复查你的配置项，确保它们是正确的。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须明确写出**，OpenCore 没有可供回退的默认值，因此**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **不能直接照搬 Sample.plist**，你必须针对自己的系统进行配置
* **不要使用各类配置生成器（Configurator）**，它们很少会遵循 OpenCore 的配置规范，甚至像 Mackie's 这样的工具还会塞入 Clover 的属性并损坏 plist！

说完了这些，再快速提醒一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在开始设置 OpenCore 之前，请多读几遍本指南，并确保你已正确设置。请注意，截图不一定总是最新的，所以请阅读图片下方的文字；如果没有提到任何改动，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/coffeelake/acpi.png)

### 添加（Add）

::: tip 信息

这里是你为系统添加 SSDT 的地方，它们对**引导 macOS** 非常重要，且用途广泛，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[屏蔽不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的系统而言，**它甚至是启动所必需的**。制作 SSDT 的指南见这里：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对于我们的系统，需要几个 SSDT 来恢复 Clover 原先提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 为 Haswell 及更新的平台启用原生 CPU 电源管理，更多细节见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器与 USB 供电，更多细节见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl)** | 创建一个占位桩，以便 VoodooI2C 能够连接；如果你在让 VoodooI2C 正常工作时遇到困难，可以改用 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要这一项 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，更多细节见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要这一项 |
| **[SSDT-AWAC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 这就是 [300 系列 RTC 补丁](https://www.hackintosh-forum.de/forum/thread/39846-asrock-z390-taichi-ultimate/?pageNo=2)，大多数 B360、B365、H310、H370、Z390 以及部分 Z370 主板都需要它，否则系统无法引导 macOS。替代方案是 [SSDT-RTC0](https://dortania.github.io/Getting-Started-With-ACPI/)，适用于因缺少 Legacy RTC 时钟而无法使用 AWAC SSDT 的情况；要确认你是否需要以及该用哪一个，请参见 [ACPI 入门](https://dortania.github.io/Getting-Started-With-ACPI/) 页面。 |

注意，你**不应该**把你生成的 `DSDT.aml` 添加到这里，它已经存在于固件中。因此如果它出现在你的 `config.plist` 以及 EFI/OC/ACPI 下，请删除该条目。

如果你希望深入了解如何转储 DSDT、如何制作和编译这些 SSDT，请参见 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译好的 SSDT 扩展名为 **.aml**（已汇编），需要放入 `EFI/OC/ACPI` 文件夹，并且**必须**同时在配置文件的 `ACPI -> Add` 下声明。

:::

### 删除（Delete）

此项用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### 补丁（Patch）

::: tip 信息

这一节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的某些部分。对我们来说，需要如下设置：

* OSI 重命名
  * 使用 SSDT-XOSI 时必须设置，因为我们会把所有 OSI 调用都重定向到这个 SSDT，**如果你使用的是 SSDT-GPIO，则不需要此项**

| Comment | String | Change _OSI to XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks（兼容性设置）

与 ACPI 相关的设置，我们在这里用不到这些 quirks，全部保持默认值即可。

## Booter

![Booter](../images/config/config-universal/aptio-v-booter.png)

这一节专门用于设置与 boot.efi 修补相关的 quirks，由 OpenRuntime 负责，它是 AptioMemoryFix.efi 的替代品。

### MmioWhitelist

这一节允许把通常被忽略的内存区域透传给 macOS，在与 `DevirtualiseMmio` 搭配使用时很有用。

### Quirks（兼容性设置）

::: tip 信息
与 boot.efi 修补和固件修复相关的设置，对我们来说需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| EnableWriteUnprotector | NO |
| ProtectMemoryRegions| YES | 仅适用于 Chromebook，其他情况请保持禁用。 |
| RebuildAppleMemoryMap | YES |
| SyncRuntimePermissions | YES |

:::

::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，例如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：NO
  * 此 quirk 与 RebuildAppleMemoryMap 常常冲突，建议在较新的平台上启用后者并禁用此项。
  * 但是，由于部分 OEM 厂商没有使用最新的 EDKII 构建，你可能会发现上述组合会导致早期启动失败。这是因为缺少 `MEMORY_ATTRIBUTE_TABLE`，因此我们建议禁用 RebuildAppleMemoryMap 并启用 EnableWriteUnprotector。更多信息见[故障排查章节](/troubleshooting/extended/kernel-issues.md#stuck-on-eb-log-exitbs-start)
* **ProtectMemoryRegions**：YES
  * 为映射错误的 CSM/MMIO 区域修补内存区域类型。所有使用 coreboot UEFI 固件的 Chromebook 都需要此项。
* **ProvideCustomSlide**：YES
  * 用于计算 slide 变量。但该 quirk 是否必要取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，就可以禁用 `ProvideCustomSlide`。
* **RebuildAppleMemoryMap**：YES
  * 生成与 macOS 兼容的内存映射，在部分笔记本 OEM 固件上可能出问题，因此如果遇到早期启动失败，请禁用此项
* **SetupVirtualMap**：YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用
* **SyncRuntimePermissions**：YES
  * 修复与 MAT 表的对齐问题，并且在使用 MAT 表时是引导 Windows 和 Linux 所必需的，对 macOS 也推荐开启。主要影响使用 RebuildAppleMemoryMap 的用户
:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/coffeelake/DeviceProperties.png)

### 添加（Add）

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

这一节根据 WhateverGreen 的 [帧缓冲修补指南（Framebuffer Patching Guide）](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于配置重要的 iGPU 属性。

config.plist 中默认没有这一节，因此你需要手动创建它。

在配置 iGPU 时，下面的表格能帮助你找到合适的取值。以下是部分取值的说明：

* **AAPL,ig-platform-id**
  * 内部用于设置 iGPU
* **Type**
  * 该条目是推荐给笔记本（即带内置显示屏的机型）还是 Intel NUC（即独立的小主机）

通常按以下步骤设置你的 iGPU 属性。如果表格下方的配置说明有不同要求，请以说明为准：

1. 初次配置 config.plist 时，只设置 AAPL,ig-platform-id 即可——通常这就足够了
2. 如果启动后没有图形加速（显存显示为 7MB，Dock 背景为纯色），那你很可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | 类型 | 说明 |
| ------------------- | ---- | ------- |
| **`0900A53E`** | 笔记本 | UHD 630 的推荐值 |
| **`00009B3E`** | 笔记本 | UHD 620 的推荐值 |
| **`07009B3E`** | NUC | UHD 620/630 的推荐值 |
| **`0000A53E`** | NUC | UHD 655 的推荐值 |

#### 配置说明

* 对于 UHD 630，你通常不需要伪造 `device-id`，因为它本身就是 `0x3E9B`。如果实际值不是这个，可以使用 `device-id`=`9B3E0000`：
  * 你可以在 Windows 的设备管理器中展开 iGPU，打开属性，切换到详细信息，然后点击硬件 ID 来查看。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `9B3E0000` |
  
* Coffee Lake CPU 中的 UHD 620 **必须** 设置 `device-id`=`9B3E0000`：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `9B3E0000` |

* 在某些情况下，如果你无法在 UEFI 设置中把这些显卡的 DVMT-prealloc 设置为 64MB 或更高，可能会遇到内核崩溃。它们通常被配置为 32MB 的 DVMT-prealloc，这种情况下需要向 iGPU 属性中添加以下取值：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于 AppleALC 音频注入，你需要自行研究主板使用的是哪款声卡芯片，并与 AppleALC 的 layout 进行匹配。[AppleALC 支持的音频编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 目前这对我们来说用不到，你可以直接删除这个属性

对我们而言，我们将改用启动参数 `alcid=xxx` 来实现这一功能。`alcid` 会覆盖所有其他已有的 layout-ID。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### 删除（Delete）

从映射表中移除设备属性，对我们来说可以忽略。

## 内核（Kernel）

![Kernel](../images/config/config-universal/kernel-modern-XCPM.png)

### 添加（Add）

这里指定要加载哪些 kext、按什么顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保留 ProperTree 自动完成的结果；不过对于 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要牢记的主要事项是：

* 加载顺序
  * 记住，任何插件都应当加载在其依赖项*之后*
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

再次提醒：[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按下 **Cmd/Ctrl + Shift + R**，它会按正确的顺序添加所有 kext，无需手动逐个输入。

* **Arch**
  * 该 kext 支持的架构
  * 目前支持的取值有 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * kext 内部实际可执行文件的路径，你可以右键点击并选择 `Show Package Contents`（显示包内容）来查看 kext 的路径结构。一般情况下是 `Contents/MacOS/Kext`，不过有些 kext 的可执行文件藏在 `Plugin` 文件夹下。请注意，仅含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 会被注入的最低内核版本，可能的值见下表
  * 例如：`12.00.00` 对应 OS X 10.8
* **MaxKernel**
  * 该 kext 会被注入的最高内核版本，可能的值见下表
  * 例如：`11.99.99` 对应 OS X 10.7
* **PlistPath**
  * kext 内部 `info.plist` 的路径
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

### 模拟（Emulate）

用于伪造不受支持的 CPU，例如 Pentium 和 Celeron。

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### 强制加载（Force）

用于从系统卷加载 kext，只对较老的操作系统有意义——那些系统上某些 kext 不在缓存中（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 补丁（Patch）

同时对内核和 kext 打补丁。

### Quirks（兼容性设置）

::: tip 信息

与内核相关的设置，对我们来说需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleXcpmCfgLock | YES | 如果已在 BIOS 中关闭 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果已在 BIOS 中关闭 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在无法于 BIOS 中关闭 CFG-Lock 时才需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更旧系统时需要此项
* **AppleXcpmCfgLock**：YES
  * 仅在无法于 BIOS 中关闭 CFG-Lock 时才需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 为设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常与戴尔笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式下启用此 quirk，还可能禁用对“非 Apple”操作系统的 SMBIOS 注入；不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**：YES
  * 当无法在 BIOS 中关闭 VT-D，或需要为其他操作系统保留 VT-D 时，用它来绕过 VT-D；它比 `dart=0` 好得多，因为在 Catalina 下 SIP 仍可保持开启
* **DisableIoMapperMapping**：NO
  * 如果你在启用 VT-D 且安装了超过 16GB 内存时遇到 Wi-Fi/以太网/Thunderbolt 问题，就需要此项。该 quirk 需要一张移除了 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 driver 无需 `keepsyms=1` 也能获得更稳定的性能
* **DisableRtcChecksum**：NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后遇到 BIOS 被重置或直接进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 网卡且遇到“连续互通”（Continuity）问题的人有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 lapic 中断引发的内核崩溃，通常 HP 系统需要此项。Clover 中的对应项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 中 64 位 CPU 对 SSSE3 的要求，主要适用于 64 位 Pentium 4 CPU（例如 Prescott）
* **PanicNoKextDump**：YES
  * 允许在内核崩溃时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中 Apple 驱动因电源状态变化引起的内核崩溃，最典型的是数字音频相关的问题。
* **SetApfsTrimTimeout**：`-1`
  * 以微秒为单位设置 SSD 上 APFS 文件系统的 trim 超时时间，仅适用于 macOS 10.14 及更新版本中存在问题的 SSD。
* **XhciPortLimit**：YES
  * 这实际上是解除 15 端口限制的补丁，不要依赖它，它并不是修复 USB 问题的可靠方案。条件允许时请制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作](https://github.com/dortania/bugtracker/issues/162)。我们建议用户要么在升级前禁用此 quirk 并完成映射，要么[在 Windows 中完成映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

原因在于，UsbInjectAll 重新实现了 macOS 的内置功能，却没有针对当前版本进行恰当的调校。更干净的做法是只用一个仅含 plist 的 kext 描述你的端口，这样不会浪费运行时内存。

:::

### Scheme

与旧式引导（即 10.4-10.6）相关的设置，大多数人可以跳过；如果你计划引导旧版系统，可以看下面：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于忽略 kernelcache 的校验和，转而选择可用的最新缓存。在 10.6 上有助于提升许多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核的架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要引导需要 32 位内核的旧系统（即 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用它
      * `x86_64` 仍然使用 32 位内核空间，但会确保 10.4/10.5 下使用 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐 `Auto` 以获得最佳兼容性

:::

## 杂项（Misc）

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键可显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在选择器中隐藏辅助条目，例如 macOS 恢复模式和各类工具。隐藏辅助条目可能会提升多磁盘系统的启动速度。你可以在选择器界面按空格键显示这些条目

:::

### 调试（Debug）

::: tip 信息

有助于调试 OpenCore 启动问题（除 `DisplayDelay` 之外，我们都会修改）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志，对调试很有用。注意仅支持 10.15.4 及更新版本
* **ApplePanic**：YES
  * 尝试把内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **SysReport**：NO
  * 对调试很有帮助，例如转储 ACPI 表
  * 注意这仅限 DEBUG 版本的 OpenCore
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本

这些数值是根据 [OpenCore 调试](../troubleshooting/debug.md) 中的计算得出的

:::

### 安全（Security）

::: tip 信息

安全部分基本一看就懂，**不要跳过**。我们会修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你 SMBIOS 对应的正确值。下一页会更详细地介绍这一设置。 |
| Vault | Optional | 这是一个单词值，不能省略该设置。如果不设为 Optional 你会后悔的，注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在选择器中用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于生成个性化的安全启动标识符，由于 macOS 安装程序中的一个 bug，目前此 quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用授权重启，这样重启时无需再次输入密码。这可以被视为安全隐患，因此是可选项
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外的保护层，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **Vault**：`Optional`
  * 我们不做 Vault（保险库）相关设置，可以忽略；**把它设为 Secure 将无法启动**
  * 这是一个单词值，省略该设置并不是“可选”的。如果不设为 `Optional`，你会后悔的，注意它区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用驱动器，详情请参考[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)章节。**设为默认值时将无法引导 USB 设备**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参考[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)章节。
  * 注意：用户可能会发现在已安装好的系统中升级 OpenCore 会导致早期启动失败。要解决此问题，请参见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### 串口（Serial）

用于串口调试（全部保持默认值即可）。

### 工具（Tools）

用于运行 OC 的调试工具（例如 shell），ProperTree 的快照功能会自动为你添加这些条目。

### 条目（Entries）

用于指定 OpenCore 无法自然发现的非常规启动路径。

此处不展开介绍，更多信息请参见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值即可，详见深入信息部分。

:::

::: details 更多深入信息

Booter 路径，主要用于界面修改

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black（深空黑）
  * `BFBFBF00`：Light Gray（浅灰）

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户相关

:::

::: details 更多深入信息

* **rtc-blacklist**：<>
  * 与 RTCMemoryFixup 配合使用，更多信息见这里：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用的 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），在启动时滚动显示所有幕后信息，而不是只显示 Apple 标志和进度条。它对任何黑苹果玩家都不可或缺，因为它能让你看清启动过程，帮助你定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于在内核崩溃时避免立即重启。这样你*或许*能搜集到一些有用的信息，顺藤摸瓜解决问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉系统在内核崩溃时同时打印符号。这能让你更清楚地了解崩溃本身的原因。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查阅[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs)来确定你的系统应使用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。 |

* **GPU 专用的 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除 Intel 核显之外的所有其他 GPU，适用于想在较新版本 macOS 上使用不受支持的 dGPU 的用户 |
| **-igfxnotelemetryload** | 阻止 iGPU 遥测数据加载。在 macOS 10.15 及更高版本上，iGPU 遥测可能导致某些笔记本（如 Chromebook）在启动时卡死，更多信息见[这里](https://github.com/acidanthera/WhateverGreen#intel-hd-graphics)。

* **csr-active-config**：`00000000`
  * “系统完整性保护”（SIP）的设置。一般建议在恢复分区中通过 `csrutil` 来修改它。
  * csr-active-config 默认为 `00000000`，即启用系统完整性保护。你可以选择多种不同的取值，但总的来说我们建议保持启用，以获得最佳安全性。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包安装并打乱启动顺序；这一点很重要，因为这些（面向 Mac 的）固件更新在黑苹果上无法正常工作。

* **prev-lang:kbd**：<>
  * 非拉丁语键盘需要此项，格式为 `lang-COUNTRY:keyboard`；建议留空，不过你也可以自行指定（**Sample 配置中默认为俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：可以把 `prev-lang:kbd` 改成 String 类型，这样就能直接输入 `en-US:0`，无需转换为十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空值（例如 `<>`），这样首次启动时会强制弹出语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

强制重写 NVRAM 变量，请注意 `Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这样的值应当单独处理。

* **LegacySchema**
  * 用于指定 NVRAM 变量，需配合 `OpenVariableRuntimeDxe.efi` 使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：YES
  * 为所有添加的变量启用写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/coffeelake/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 工具。

在这个 Coffee Lake 示例中，我们选择 MacBookPro15,1 的 SMBIOS——这是出于兼容性考虑而特意选择的。具体分析如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 | Touch ID |
| :--- | :--- | :--- | :--- | :--- |
| MacBookPro15,1 | 六核 45W | iGPU: UHD 630 + dGPU: Radeon Pro 555X/560X | 15" | 有 |
| MacBookPro15,2 | 四核 15W | iGPU: Iris 655 | 13" | 有 |
| MacBookPro15,3 | 六核 45W | iGPU: UHD 630 + dGPU: Vega 16/20 | 15" | 有 |
| MacBookPro15,4 | 四核 15W | iGPU: Iris 645 | 13" | 有 |
| Macmini8,1 | NUC 系统 | HD 6000/Iris Pro 6200 |  N/A | 无 |

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 生成 SMBIOS。输出大致如下：

```sh
  #######################################################
 #               MacBookPro15,1 SMBIOS Info            #
#######################################################

Type:         MacBookPro15,1
Serial:       C02XG0FDH7JY
Board Serial: C02839303QXH69FJA
SmUUID:       DBB364D6-44B2-4A02-B922-AB4396F16DA8
```

`Type` 部分填入 Generic -> SystemProductName。

`Serial` 部分填入 Generic -> SystemSerialNumber。

`Board Serial` 部分填入 Generic -> MLB。

`SmUUID` 部分填入 Generic -> SystemUUID。

Generic -> ROM 可以设为 Apple 的 ROM（从真 Mac 转储得到）、你的网卡 MAC 地址，或者任意随机 MAC 地址（任意 6 个随机字节即可，本指南中使用 `11223300 0000`）。安装完成后请按照 [修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面查找你真实的 MAC 地址。

**再次提醒：你需要一个无效的序列号！把序列号输入 [Apple 的保修查询页面](https://checkcoverage.apple.com) 时，应当得到诸如“无法查询此序列号的保修信息（Unable to check coverage for this serial number.）”的提示。**

**Automatic**：YES

* 根据 Generic 部分而非 DataHub、NVRAM 和 SMBIOS 部分生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不是 Windows 磁盘上第一个分区的情况

* **MaxBIOSVersion**：NO
  * 把 BIOS 版本设为最大，以避免 Big Sur 及以上版本的固件更新，主要适用于真正的 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 表示自动检测类型，不过如有需要也可以覆盖该值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 把厂商字段替换为 Acidanthera，大多数情况下把 Apple 作为厂商并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为焊接的，纯属展示用途，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换原表；对于需要 `CustomSMBIOSGuid` quirk 的戴尔笔记本，请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` quirk 的情况下设为 `Custom`，还可能禁用对“非 Apple”操作系统的 SMBIOS 注入；不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi-laptop.png)

**ConnectDrivers**：YES

* 强制连接 .efi 驱动；改为 NO 时会由 OpenCore 自动连接已添加的 UEFI 驱动。这能让启动稍快一些，但并非所有驱动都能自行连接，例如某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在这里添加你的 .efi 驱动。

这里只应当存在以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用旧式 NVRAM 时对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 部分驱动接受额外参数，在此指定。 |

:::

### APFS

默认情况下，OpenCore 只会加载 macOS Big Sur 及更新版本中的 APFS 驱动。如果你要引导 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置的话，OpenCore 可能找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果你引导的是较旧的 macOS 版本，可以跳过这一节。

::: tip APFS Versions

若要修改最低版本，MinVersion 和 MinDate 必须同时设置。

| macOS 版本 | Min Version | Min Date |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置相关，对我们来说直接忽略（保持默认）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 和音频部分的进一步用法，请参见安装后页面：[添加图形界面与启动音](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

与用于 FileVault 和热键支持的 boot.efi 键盘透传相关，这里全部保持默认值，我们用不到这些 quirks。更多详情见这里：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### 输出（Output）

与 OpenCore 的视觉输出相关，这里全部保持默认值，我们用不到这些 quirks。

::: details 更多深入信息

| 输出项 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 会根据分辨率自动设置<br/>`-1` 表示保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、老款 Mac 以及 FileVault 用户相关。更多详情见这里：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks（兼容性设置）

::: tip 信息
与 UEFI 环境相关的 quirks，对我们来说需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要适用于 HP 主板 |

:::

::: details 更多深入信息

* **ReleaseUsbOwnership**：YES
  * 从固件驱动手中释放 USB 控制器，当你的固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，所以我们同样需要这一项
* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，推荐用于那些即使关闭 Secure Boot 也仍然不允许加载第三方固件驱动的、有 bug 的固件。
  * 如果是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**：YES
  * 把 AptioMemoryFix 的行为从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要此项，并且建议在所有系统上都启用，以确保更新安装、启动磁盘控制面板等功能正常工作。

* **UnblockFsConnect**：NO
  * 某些固件会以 By Driver 模式打开分区句柄，从而阻止文件系统协议安装。主要影响不显示任何硬盘的 HP 系统

:::

### ReservedMemory

用于保留某些内存区域不让操作系统使用，主要与 Sandy Bridge 核显或内存有故障的系统相关。本指南不涉及该 quirk 的使用。

## 收尾

现在你可以保存配置文件，并把它放到 EFI 分区的 EFI/OC 目录下。

如果你在启动时遇到问题，请务必先阅读[故障排查章节](../troubleshooting/troubleshooting.md)；如果问题仍然没有得到解答，我们还有大量资源可供你查阅：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会在 LAPIC 处触发内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

**Dell 用户**：

 对于 Skylake 及更新平台：

* Kernel -> Quirk -> CustomSMBIOSGuid -> True
* PlatformInfo -> UpdateSMBIOSMode -> Custom

## Intel BIOS 设置

* 注意：这些选项中的大部分可能并不存在于你的固件中，我们建议尽量贴近以下设置，但如果 BIOS 中缺少其中许多选项，也不必过于担心

### 禁用（Disable）

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串口/COM 端口）
* Parallel Port（并口）
* VT-d（如果已把 `DisableIoMapper` 设为 YES，则可以保持启用）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭，启用此项时经常出现 `gIO` 之类的 GPU 错误/卡顿**）
* Thunderbolt（首次安装时禁用，因为 Thunderbolt 如果配置不当会引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。开启 CFG-Lock 时你的黑苹果将无法启动**）

### 启用（Enable）

* VT-x
* Above 4G Decoding
* Hyper-Threading（超线程）
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated(iGPU Memory): 64MB 或更高
* SATA Mode: AHCI

# 到这里就完成了，不过我们还需要再修改几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
