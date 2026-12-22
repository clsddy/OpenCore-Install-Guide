# 笔记本 Sandy Bridge

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.6.7, Snow Leopard |
| 最后支持的 OS | macOS 10.13, High Sierra |
| 注意 | 大多数 Sandy Bridge 主板不支持 UEFI |

## 起点

配置 config.plist 看起来可能很难，其实并不难。只是需要花点时间，而本指南会告诉你如何配置每一项，不会让你无从下手。这也意味着，如果你遇到问题，请检查你的配置项是否正确。使用 OpenCore 时主要需要注意的事项：

* **所有属性都必须定义**，OpenCore 没有可回退的默认值，因此**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，请保持默认值。
* **Sample.plist 不能直接使用**，你必须根据自己的系统进行配置
* **不要使用配置工具（Configurator）**，它们很少遵循 OpenCore 的配置规范，有些（比如 Mackie 的）甚至会添加 Clover 的属性并损坏 plist！

说了这么多，现在快速回顾一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用的 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请不止一次地阅读本指南，确保你已正确设置。请注意，图片并不总是最新的，所以请阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/ivy-bridge/acpi.png)

### 添加（Add）

::: tip 信息

这里是你为系统添加 SSDT 的地方，它们对于**启动 macOS** 非常重要，有很多用途，比如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不支持的 GPU](../extras/spoof.md) 等。而对于我们的系统来说，**它甚至是启动所必需的**。制作指南见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PM](https://github.com/Piker-Alpha/ssdtPRGen.sh)** | 正确的 CPU 电源管理所需，你需要运行 Pike 的 ssdtPRGen.sh 脚本来生成此文件。这将在[安装后阶段](https://dortania.github.io/OpenCore-Post-Install/)进行。 |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)** | 让所有特定于 Windows 的 _OSI 调用对 macOS（Darwin）标识符也能生效。这有助于启用 XHCI 等功能。 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |
| **[SSDT-IMEI](https://dortania.github.io/Getting-Started-With-ACPI/)** | 用于为采用 7 系主板的 Sandy Bridge CPU 添加缺失的 IMEI 设备。**6 系主板不需要此项** |

注意你**不应**在此处添加自己生成的 `DSDT.aml`，它已经在你的固件中了。因此如果存在，请从你的 `config.plist` 以及 EFI/OC/ACPI 中删除它的条目。

对于想深入了解如何转储 DSDT、如何制作和编译这些 SSDT 的读者，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译后的 SSDT 扩展名为 **.aml**（Assembled，已汇编），需放入 `EFI/OC/ACPI` 文件夹，并且同样**必须**在 config 的 `ACPI -> Add` 下进行指定。

:::

### 删除（Delete）

::: tip 信息

此小节用于阻止某些 ACPI 表加载，对我们来说非常重要。主要原因是 Apple 的 XCPM 对 Sandy Bridge 支持得并不好，启动时可能导致 AppleIntelCPUPowerManagement 内核崩溃（panic）。为避免这种情况，我们在[安装后阶段](https://dortania.github.io/OpenCore-Post-Install/)制作自己的 PM SSDT 并丢弃旧表（注意：这只是在我们制作好 SSDT-PM 之前的临时措施，之后我们会重新启用这些表）：

移除 CpuPm：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| All | Boolean | YES |
| Comment | String | Delete CpuPm |
| Enabled | Boolean | YES |
| OemTableId | Data | `437075506d000000` |
| TableLength | Number | 0 |
| TableSignature | Data | `53534454` |

移除 Cpu0Ist：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| All | Boolean | YES |
| Comment | String | Delete Cpu0Ist |
| Enabled | Boolean | YES |
| OemTableId | Data | `4370753049737400` |
| TableLength | Number | 0 |
| TableSignature | Data | `53534454` |

:::

### 修补（Patch）

::: tip 信息

此小节允许我们通过 OpenCore 动态修改 ACPI 的某些部分（DSDT、SSDT 等）。对我们来说，需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时必须这样做，因为我们会将所有 OSI 调用重定向到这个 SSDT

| Comment | String | Change _OSI to XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks

与 ACPI 相关的设置，这里全部保持默认，因为这些 Quirks 我们用不到。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

本节专门介绍与使用 OpenRuntime（AptioMemoryFix.efi 的替代者）修补 boot.efi 相关的 Quirks。

### MmioWhitelist

此小节允许将通常会被忽略的内存空间直通给 macOS，与 `DevirtualiseMmio` 配合使用时很有用

### Quirks

::: tip 信息
与 boot.efi 修补和固件修复相关的设置，对我们来说保持默认
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复日期、时间、NVRAM、电源控制等 UEFI 运行时服务
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过此 quirk 是否必要取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果你的日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用，Gigabyte 主板需要它来解决早期内核崩溃
  
:::

## DeviceProperties

![](../images/config/config-legacy/laptop-sandy-igpu.png)

### 添加（Add）

从映射中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

此小节通过 WhateverGreen 的 [帧缓冲修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于设定重要的 iGPU 属性。

config.plist 中默认没有这一小节，因此你需要手动创建它。

设置 iGPU 时，下表有助于找到正确的取值。以下是一些值的说明：

* **AAPL,snb-platform-id**
  * 内部用于设置 iGPU
* **Type**
  * 该条目是推荐用于笔记本（即带内置显示屏的设备），还是用于 Intel NUC（即独立的小盒子）

一般来说，请按照以下步骤设置 iGPU 属性。如果表格下方的配置说明有不同的说法，请以说明为准：

1. 初次设置 config.plist 时，只设置 AAPL,snb-platform-id 即可——通常这就足够了

| AAPL,snb-platform-id | 类型 | 说明 |
| ------------------- | ---- | ------- |
| **`00000100`** | 笔记本 | 用于笔记本 |
| **`10000300`** | NUC | 用于 Intel NUC |

#### 配备高端高清屏幕的笔记本

对于分辨率达到 1600x900 或更高的笔记本显示屏，需要额外添加一个条目，让 macOS 知道我们使用的是 DualLink 显示屏。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| AAPL00,DualLink | Data | `01000000` |

#### 配置说明

* VGA *不*受支持（除非它经过内置的 DP 转 VGA 适配器，显然只有极少数设备会将其识别为 DP 而不是 VGA，这完全靠运气。）
* HD 2000 系列同样不受支持

:::

::: tip PciRoot(0x0)/Pci(0x16,0x0)

**Sandy/Ivy Bridge 混搭机型：**

那个时代的一些笔记本采用了混合芯片组方案，即 Sandy Bridge CPU 搭配 Ivy Bridge 芯片组。这会给 macOS 带来问题，因为 macOS 期望找到某个特定的 [IMEI](https://en.wikipedia.org/wiki/Intel_Management_Engine) ID，却找不到，从而卡在启动阶段（因为 Apple 的 iGPU 驱动需要一个 [IMEI 设备](https://en.wikipedia.org/wiki/Intel_Management_Engine)）。要解决这个问题，我们需要在这类机型上伪造 IMEI 的 ID

* 要判断你是否受影响，可借助 AIDA64 等工具，检查你的 CPU 是否为 Intel Core ix-3xxx，芯片组是否为 Hx6x（例如配备 Core i3-3110M 的 HM65 或 HM67 笔记本）。
* 在 config 中添加一个名为 `PciRoot(0x0)/Pci(0x16,0x0)` 的新 PciRoot 设备

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `3A1C0000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于 AppleALC 音频注入，你需要自行研究你的主板使用的是哪款声卡芯片，并与 AppleALC 的 layout 进行匹配。[AppleALC 支持的声卡](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 你可以直接删除此属性，因为我们目前用不到它

对我们来说，我们改用启动参数 `alcid=xxx` 来实现这一目的。`alcid` 会覆盖所有其他已存在的 layout-id。更多信息请参见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)

:::

### 删除（Delete）

从映射中移除设备属性，对我们来说可以忽略

## 内核（Kernel）

![Kernel](../images/config/config-universal/kernel-sandy-usb.png)

### 添加（Add）

这里我们指定要加载哪些 kext、按什么顺序加载，以及每个 kext 面向哪些架构。默认情况下我们建议保留 ProperTree 的自动结果，不过对于 32 位 CPU 请见下文：

::: details 更多深入信息

你需要记住的主要事项是：

* 加载顺序
  * 记住，任何插件都应该在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

再次提醒，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R** 来按正确顺序添加所有 kext，无需手动逐个输入。

* **Arch**
  * 此 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * kext 内部实际可执行文件的路径，你可以右键点击并选择 `Show Package Contents` 来查看 kext 的路径结构。通常为 `Contents/MacOS/Kext`，但有些 kext 隐藏在 `Plugin` 文件夹下。注意，仅含 plist 的 kext 无需填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 你的 kext 会被注入的最低内核版本，可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 你的 kext 会被注入的最高内核版本，可能的值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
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

用于伪造不受支持的 CPU，例如 Pentium 和 Celeron

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### 强制加载（Force）

用于从系统卷加载 kext，仅对某些 kext 不在缓存中的旧版操作系统有意义（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。对我们来说无关。

### 修补（Patch）

同时修补内核和 kext。

### Quirks

::: tip 信息

与内核相关的设置，对我们来说需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要启用此 quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 如果你的主板没有 USB 3.0，可以禁用<br/>运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早的 CPU
    * 注意：Broadwell 及更早的系统在运行 10.10 或更旧版本时需要此项
* **AppleXcpmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新的 CPU
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 对设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常与 Dell 笔记本相关
  * 启用此 quirk 并配合 UpdateSMBIOSMode Custom 模式，也会导致无法向“非 Apple”操作系统注入 SMBIOS；不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**：YES
  * 当无法在 BIOS 中禁用 VT-D，或其他操作系统需要 VT-D 时，用于绕过它；相比 `dart=0` 是更好的选择，因为在 Catalina 中可以保持 SIP 开启
* **DisableIoMapperMapping**：NO
  * 当启用了 VT-D 且安装内存超过 16GB 时，如果 Wi-Fi/以太网/Thunderbolt 出现问题，则需要此项。此 quirk 需要一个移除了 Reserved Memory Regions 的[已修补 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此无需启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 及其他 kext 在不设置 `keepsyms=1` 的情况下也能获得更稳定的性能
* **DisableRtcChecksum**：NO
  * 防止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后遇到 BIOS 重置或进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 网卡且遇到连续互通（Continuity）问题的用户有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 lapic 中断引发的内核崩溃，通常 HP 系统需要。Clover 中的等效选项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 中 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（如 Prescott）相关
* **PanicNoKextDump**：YES
  * 允许在内核崩溃时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中与 Apple 驱动电源切换相关的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**：`-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时时间（微秒），仅适用于 macOS 10.14 及更新版本且 SSD 存在问题的系统。
* **XhciPortLimit**：YES
  * 这实际上是 15 端口限制补丁，不要依赖它，它并不能保证解决 USB 问题。请尽可能创建一份 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 quirk 并在升级前完成映射，要么[在 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧版本。

原因在于 UsbInjectAll 重新实现了 macOS 的内置功能，却没有正确调整电流。更干净的做法是在单个仅含 plist 的 kext 中描述你的端口，这样不会浪费运行时内存等等

:::

### Scheme

与旧式方式启动（即 10.4-10.6）相关的设置，大多数人可以跳过；如果你打算启动旧版系统，可以看下面：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于在对 kernelcache 进行校验时忽略校验和，转而选用可用的最新缓存。在 10.6 中有助于提升许多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核的架构类型，可在 `Auto`、`i386`（32 位）和 `x86_64`（64 位）之间选择。
  * 如果你要启动需要 32 位内核的较旧系统（即 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 来决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指的是 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用此项
      * `x86_64` 仍然是 32 位内核空间，但会确保在 10.4/5 中使用 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐使用 `Auto` 以获得最佳支持

:::

## 其他（Misc）

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在选择器中隐藏辅助条目，例如 macOS 恢复模式和工具。隐藏辅助条目可能会提升多磁盘系统的启动性能。你可以在选择器中按空格键显示这些条目

:::

### 调试（Debug）

::: tip 信息

有助于调试 OpenCore 启动问题（除了 `DisplayDelay` 之外，我们会修改所有项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志记录，便于调试。注意仅支持 10.15.4 及更新版本
* **ApplePanic**：YES
  * 尝试将内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **SysReport**：NO
  * 有助于调试，例如转储 ACPI 表
  * 注意此功能仅限 OpenCore 的 DEBUG 版本
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的调试版本

这些数值基于 [OpenCore 调试](../troubleshooting/debug.md) 中的计算结果

:::

### 安全（Security）

::: tip 信息

安全设置基本不言自明，**不要跳过**。我们会修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你的 SMBIOS 对应的正确值。下一页会更详细地介绍此项设置。 |
| Vault | Optional | 这是一个单词值，并不是说可以省略此项。如果不设为 Optional 你会后悔的，注意它是区分大小写的 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于获取个性化的安全启动标识，目前由于 macOS 安装程序的一个 bug，此 quirk 并不可靠，因此我们强烈建议保持默认。
* **AuthRestart**：NO
  * 为 FileVault 2 启用经过认证的重启，这样重启时无需输入密码。可视为安全风险，因此是可选项
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **Vault**：`Optional`
  * 我们不会涉及 vault 机制，因此可以忽略，**将其设为 Secure 将无法启动**
  * 这是一个单词值，并不是说可以省略此项。如果不设为 `Optional` 你会后悔的，注意它是区分大小写的
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用的驱动器，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。**设为默认值时将无法启动 USB 设备**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。
  * 注意：用户可能会发现在已安装的系统上升级 OpenCore 会导致早期启动失败。要解决此问题，请参见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OC 调试工具，比如 shell；ProperTree 的快照功能会自动为你添加这些工具。

### Entries

用于指定 OpenCore 无法自然找到的特殊启动路径。

此处不涉及，更多信息请参见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值即可满足我们的需要。详情见深入说明部分。

:::

::: details 更多深入信息

Booter 路径，主要用于修改界面

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black（西拉黑）
  * `BFBFBF00`：Light Gray（浅灰）

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户相关

:::

::: details 更多深入信息

* **rtc-blacklist**：<>
  * 与 RTCMemoryFixup 配合使用，更多信息见：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略此小节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），启动时显示滚动而过的所有底层文本，而不是 Apple 标志和进度条。对任何黑苹果玩家来说都极其宝贵，因为它能让你窥见启动过程，帮助你定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃后自动重启。这样你*有望*收集到一些有用信息，顺藤摸瓜解决问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉系统在内核崩溃时同时打印符号。这能为查明崩溃本身的原因提供更多有用的线索。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，参见[支持的声卡](https://github.com/acidanthera/applealc/wiki/supported-codecs) 来确定你的系统应使用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除 Intel 集成 iGPU 以外的所有 GPU，适合想在较新版本 macOS 上运行、但 dGPU 不受支持的用户 |

* **csr-active-config**：`00000000`
  * 'System Integrity Protection'（SIP，系统完整性保护）的设置。一般建议通过恢复分区中的 `csrutil` 来修改。
  * csr-active-config 默认值为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总体上我们建议保持启用，以获得最佳安全性。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包被安装而打乱启动顺序；这很重要，因为这些（面向真机的）固件更新在非 Mac 上无法工作。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要，格式为 `lang-COUNTRY:keyboard`，建议留空，但你也可以自行指定（**Sample 配置中的默认值是俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为 String 类型，这样你可以直接输入 `en-US:0`，无需转换成 HEX
  * 提示 2：`prev-lang:kbd` 可以设为空变量（例如 `<>`），这样首次启动时会强制显示语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

强制重写 NVRAM 变量，请注意 `Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这样的值应保持不动。

* **LegacySchema**
  * 用于分配 NVRAM 变量，与 `OpenVariableRuntimeDxe.efi` 配合使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：YES
  * 为所有添加的变量启用写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/ivy-bridge/smbios.png)

::: tip 信息

设置 SMBIOS 信息时，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Sandy Bridge 示例中，我们选择 MacBookPro8,1 SMBIOS——这是出于兼容性考虑而故意为之。典型的分类如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 |
| :--- | :--- | :--- | :--- |
| MacBookAir4,1 | 双核 17W | iGPU: HD 3000 | 11" |
| MacBookAir4,2 | 双核 17W | iGPU: HD 3000 | 13" |
| MacBookPro8,1 | 双核 35W | iGPU: HD 3000 | 13" |
| MacBookPro8,2 | 四核 45W（高端） | iGPU: HD 3000 + 6490M | 15" |
| MacBookPro8,3 | 四核 45W（高端） | iGPU: HD 3000 + 6750M | 17" |
| Macmini5,1 | 双核 NUC | iGPU: HD 3000 | N/A |
| Macmini5,3 | 四核 NUC | iGPU: HD 3000 | N/A |

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 来选择 SMBIOS。它会给出类似下面的输出：

```sh
  #######################################################
 #                MacBookPro8,2 SMBIOS Info            #
#######################################################

Type:         MacBookPro8,2
Serial:       C02KCYZLDNCW
Board Serial: C02309301QXF2FRJC
SmUUID:       A154B586-874B-4E57-A1FF-9D6E503E4580
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

我们将 Generic -> ROM 设为 Apple ROM（从真实 Mac 转储）、你的网卡 MAC 地址，或任意随机 MAC 地址（可以只是 6 个随机字节，本指南使用 `11223300 0000`）。安装完成后，请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何找到你真实的 MAC 地址。

**提醒：你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入序列号时，你应该会看到类似“Unable to check coverage for this serial number.”的提示。**

**Automatic**：YES

* 根据 Generic 小节而不是 DataHub、NVRAM 和 SMBIOS 小节来生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不在 Windows 驱动器首位的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及更新版本中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 即自动检测类型，但你也可以根据需要覆盖此值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 将厂商字段替换为 Acidanthera，因为在大多数情况下使用 Apple 作为厂商并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为焊接式，纯粹是外观性质，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；对于需要 `CustomSMBIOSGuid` quirk 的 Dell 笔记本请使用 `Custom`
  * 设为 `Custom` 并启用 `CustomSMBIOSGuid` quirk，也会导致无法向“非 Apple”操作系统注入 SMBIOS；不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![](../images/config/config-legacy/uefi-legacy-laptop.png)

**ConnectDrivers**：YES

* 强制加载 .efi 驱动；改为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍微快一点，但并非所有驱动都能自行连接。例如某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在此添加你的 .efi 驱动。

此处应该只有以下驱动：

* HfsPlusLegacy.efi
* OpenRuntime.efi
* OpenUsbKbDxe.efi（如果你的固件不支持 UEFI）

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在设置 NVRAM 之前提前加载驱动；仅在使用旧式 NVRAM 时，对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此指定。 |

:::

### APFS

默认情况下，OpenCore 只会从 macOS Big Sur 及更新版本中加载 APFS 驱动。如果你启动的是 macOS Catalina 或更旧版本，可能需要设置新的最低版本/日期。
不进行设置可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果你启动的是旧版本 macOS，可以跳过此小节。

::: tip APFS 版本

如果要修改最低版本，MinVersion 和 MinDate 都需要设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置相关，对我们来说忽略即可（保持默认）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 和 Audio 小节的进一步用法，请参见安装后页面：[添加图形界面和开机提示音](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

::: tip 信息

与 boot.efi 的键盘直通相关，用于 FileVault 和快捷键支持；除以下项外，其余全部保持默认：

| Quirk | 值 | 说明 |
| :--- | :--- | :--- |
| KeySupport | NO | 如果你的 BIOS 支持 UEFI 则启用 |

:::

### 输出（Output）

与 OpenCore 的视觉输出有关，这里全部保持默认，因为这些 Quirks 我们用不到。

::: details 更多深入信息

| 输出 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示屏<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示屏 |

:::

### ProtocolOverrides

主要与虚拟机、旧式 Mac 和 FileVault 用户相关。更多详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境的 Quirks 相关，对我们来说需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**：YES
  * 修复 BIOS 中无法禁用 MSR_FLEX_RATIO（0x194）的情况，所有 Skylake 之前的系统都需要
* **ReleaseUsbOwnership**：YES
  * 从固件驱动手中释放 USB 控制器，当你的固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，因此我们也需要此项
* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，建议用于那些禁用 Secure Boot 后仍不允许加载第三方固件驱动的有问题的固件。
  * 如果你运行的是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 的变量从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要，建议在所有系统上启用以确保更新安装、启动磁盘控制面板等功能正常。

* **UnblockFsConnect**：NO
  * 某些固件会以 By Driver 模式打开分区句柄从而将其阻止，导致文件系统协议无法安装。主要与不列出任何驱动器的 HP 系统相关

:::

### ReservedMemory

用于为操作系统保留某些内存区域，主要与 Sandy Bridge iGPU 或内存有故障的系统相关。本指南不涉及此 quirk 的使用

## 收尾

现在你可以保存并将其放入 EFI 下的 EFI/OC 中了。

如果你遇到启动问题，请务必先阅读[故障排查部分](../troubleshooting/troubleshooting.md)；如果问题仍未得到解答，我们还有大量资源可供使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会因 LAPIC 导致内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

## Intel BIOS 设置

* 注意：这些选项中的大多数可能并不存在于你的固件中，我们建议尽可能对应设置，但如果 BIOS 中没有很多这些选项，也不必过于担心

以下是需要检查的主要选项，如果你找不到它或它的等效选项，跳过即可。

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串口/COM 端口）
* Parallel Port（并口）
* VT-d（如果将 `DisableIoMapper` 设为 YES，则可以启用）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭；启用此选项时常出现 `gIO` 之类的 GPU 错误/卡死**）（或 Legacy Support、Hybrid Boot）
* Thunderbolt（首次安装时禁用，因为如果设置不正确，Thunderbolt 可能导致问题；如果有此选项）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭，如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleCpuPmCfgLock`。CFG-Lock 启用时你的黑苹果将无法启动**）

### 启用

* VT-x（虚拟化支持）
* Above 4G Decoding（4G 以上解码）
* Hyper-Threading（超线程）
* Execute Disable Bit（执行禁用位）
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated（iGPU 显存）：32MB 或更高
* SATA Mode: AHCI

# 完成以上设置后，我们还需要编辑几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
