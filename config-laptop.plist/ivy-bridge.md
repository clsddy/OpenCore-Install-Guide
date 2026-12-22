# 笔记本 Ivy Bridge

| 支持情况 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.7, Lion |
| 最后支持的 OS | macOS 11, Big Sur |

## 起点

制作 config.plist 看起来可能很难，其实不然。它只是需要花点时间，而本指南会告诉你如何配置每一项，不会让你一头雾水。这也意味着，如果你遇到问题，请回头检查你的配置是否正确。使用 OpenCore 时需要注意的主要事项如下：

* **所有属性都必须定义**，OpenCore 不会回退到任何默认值，所以**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **Sample.plist 不能直接使用**，你必须根据你的系统进行配置
* **不要使用配置工具（Configurator）**，这类工具很少能正确遵循 OpenCore 的配置要求，甚至有些（比如 Mackie 的）还会添加 Clover 的属性并损坏 plist！

说完这些，再快速提醒一下我们需要的工具：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法请参阅上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在配置 OpenCore 之前请把本指南多读几遍，并确保你已经正确配置。请注意，截图并不总是最新的，所以请务必阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/ivy-bridge/acpi.png)

### 添加（Add）

::: tip 信息

这里是为你的系统添加 SSDT 的地方，它们对**引导 macOS** 非常重要，有很多用途，比如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的平台，**它甚至是启动所必需的**。制作方法见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对于我们来说，需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PM](https://github.com/Piker-Alpha/ssdtPRGen.sh)** | 正确的 CPU 电源管理所需，你需要运行 Pike 的 ssdtPRGen.sh 脚本生成此文件。这一步会在[安装后阶段](https://dortania.github.io/OpenCore-Post-Install/)执行。 |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)** | 让所有针对 Windows 的 _OSI 调用在 macOS（Darwin）标识符下也能生效。这有助于启用 XHCI 等功能。 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |
| **[SSDT-IMEI](https://dortania.github.io/Getting-Started-With-ACPI/)** | 用于在 Ivy Bridge CPU 搭配 6 系列主板时补齐缺失的 IMEI 设备，**7 系列主板不需要** |

注意，你**不应**在这里添加自己生成的 `DSDT.aml`，它已经存在于你的固件中。因此如果存在，请删除 `config.plist` 中对应的条目，以及 EFI/OC/ACPI 下的该文件。

对于想深入了解如何转储 DSDT、如何制作这些 SSDT 以及如何编译它们的读者，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译后的 SSDT 扩展名为 **.aml**（Assembled，已汇编），会放入 `EFI/OC/ACPI` 文件夹，并且也**必须**在 config 的 `ACPI -> Add` 中指定。

:::

### 删除（Delete）

::: tip 信息

这一节用于阻止某些 ACPI 表加载，对我们来说这一点很重要。主要原因是 Apple 的 XCPM 对 Ivy Bridge 支持不太好，可能在启动时导致 AppleIntelCPUPowerManagement 内核崩溃（panic）。为避免这种情况，我们在[安装后阶段](https://dortania.github.io/OpenCore-Post-Install/)制作自己的 PM SSDT，并删除旧表（注意这只是暂时的，直到我们制作好 SSDT-PM，之后会重新启用这些表）：

删除 CpuPm：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| All | Boolean | YES |
| Comment | String | Delete CpuPm |
| Enabled | Boolean | YES |
| OemTableId | Data | `437075506d000000` |
| TableLength | Number | 0 |
| TableSignature | Data | `53534454` |

删除 Cpu0Ist：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| All | Boolean | YES |
| Comment | String | Delete Cpu0Ist |
| Enabled | Boolean | YES |
| OemTableId | Data | `4370753049737400` |
| TableLength | Number | 0 |
| TableSignature | Data | `53534454` |

:::

### 补丁（Patch）

::: tip 信息

这一节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的部分内容。对于我们需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时必须此项，因为我们会把所有 OSI 调用重定向到这个 SSDT

| Comment | String | Change _OSI to XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks（兼容性设置）

与 ACPI 相关的设置。这里全部保持默认即可，因为我们用不到这些 Quirks。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

这一节专门用于与 boot.efi 打补丁相关的 Quirks，补丁由 OpenRuntime（AptioMemoryFix.efi 的替代品）完成

### MmioWhitelist

这一节用于把通常被忽略的内存空间放行给 macOS 使用，与 `DevirtualiseMmio` 配合使用时很有用

### Quirks

::: tip 信息
与 boot.efi 打补丁及固件修复相关的设置，对我们来说保持默认即可
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: YES
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**: YES
  * 用于计算 Slide 变量。但此 Quirk 是否必要取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**: YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用，Gigabyte 主板需要此项来解决早期内核崩溃
  
:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/ivy-bridge/DeviceProperties.png)

### 添加（Add）

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

这一节通过 WhateverGreen 的 [Framebuffer 修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于设定重要的 iGPU 属性。

config.plist 中原本没有这一节，因此你需要手动创建。

在设置 iGPU 时，下表可以帮助你找到合适的取值。以下是一些值的说明：

* **AAPL,ig-platform-id**
  * 内部用于设置 iGPU
* **Type**
  * 该项是推荐用于笔记本（即带内置显示屏）还是 Intel NUC（即独立主机）

设置 iGPU 属性时通常遵循以下步骤。如果表格下方的配置说明有不同说法，请以说明为准：

1. 初次配置 config.plist 时，只需设置 AAPL,ig-platform-id —— 通常就足够了
2. 如果启动后没有图形加速（显存只有 7MB，Dock 背景为纯色），那么你可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | 类型 | 备注 |
| ------------------- | ---- | ------- |
| **`03006601`** | 笔记本 | 适用于 **1366 x 768** 或更低分辨率的显示屏 |
| **`04006601`** | 笔记本 | 适用于 **1600 x 900** 或更高分辨率的显示屏，附加补丁见下文 |
| **`09006601`** | 笔记本 | 适用于部分使用 `eDP` 连接显示器的设备（而非传统的 LVDS），尝试之前必须先测试 **03006601** 和 **04006601**。 |
| **`0B006601`** | NUC | 适用于 Intel NUC |

#### 配置说明

* VGA *不*受支持（除非它通过内部的 DP 转 VGA 转接器，而且显然只有少数设备会把它识别为 DP 而不是 VGA，这全凭运气。）

* 如果你使用 `04006601` 作为 ig-platform-id，可能需要添加以下参数来修复外接输出，否则你只会有一个输出。（感谢 Rehabman）

| 键 | 类型 | 值 | 说明 |
| :--- | :--- | :--- | :--- |
| `framebuffer-patch-enable` | Number | `1`                                                          | *从根本上启用语义补丁*（出自 WhateverGreen 手册） |
| `framebuffer-memorycount`  | Number | `2`                                                          | 将 FBMemoryCount 与 `03006601` 的取值匹配（`04` 为 1，`03` 为 2） |
| `framebuffer-pipecount`    | Number | `2`                                                          | 将 PipeCount 与 `03006601` 的取值匹配（`04` 为 3，`03` 为 2） |
| `framebuffer-portcount`    | Number | `4`                                                          | 将 PortCount 与 `03006601` 的取值匹配（`04` 为 1，`03` 为 4） |
| `framebuffer-stolenmem`    | Data   | `00000004`                                                   | 将 STOLEN 内存匹配为 64MB（十六进制 0x04000000 换算为十进制字节数），与 `03006601` 一致<br />更多信息见[这里](https://www.tonymacx86.com/threads/guide-alternative-to-the-minstolensize-patch-with-32mb-dvmt-prealloc.221506/)。 |
| `framebuffer-con1-enable`  | Number | `1`                                                          | 这将启用对驱动*连接器 1（connector 1）*的修补。（即 con0 之后的第二个连接器，con0 是 eDP/LVDS 那个） |
| `framebuffer-con1-alldata` | Data   | `02050000 00040000 07040000 03040000 00040000 81000000 04060000 00040000 81000000` | 对某个连接器使用 `all data` 时，你要么给出该连接器的全部信息（port-bus-type-flag），要么给出该端口及其之后的端口，就像本例这样。<br />在本例中，`04` 的端口只有 `1` 个：<br />`05030000 02000000 30020000`（对应端口 5，即 LVDS）<br />而在 `03` 上还有 3 个额外端口：<br />`05030000 02000000 30000000`（LVDS，con0，与 `04` 相同）<br/>`02050000 00040000 07040000`（DP，con1）<br/>`03040000 00040000 81000000`（DP，con2）<br/>`04060000 00040000 81000000`（DP，con3）<br />由于我们在原本只有 1 个端口的平台上把 PortCount 改成了 `4`，这意味着我们需要定义另外 3 个端口（我们从 con1 开始一直定义到最后）。<br /> |

:::

::: tip PciRoot(0x0)/Pci(0x16,0x0)

**Sandy/IvyBridge 混搭机型：**

这个年代的部分笔记本采用了混合芯片组方案，即 Ivy Bridge CPU 搭配 Sandy Bridge 芯片组，这会给 macOS 带来问题：它期望看到某个特定的 [IMEI](https://en.wikipedia.org/wiki/Intel_Management_Engine) ID，却找不到，从而卡在启动阶段（因为 Apple 的 iGPU 驱动需要一个 [IMEI 设备](https://en.wikipedia.org/wiki/Intel_Management_Engine)）。要解决这个问题，我们需要在这类机型上伪造 IMEI 的 ID。

* 要判断你是否受影响，可用 AIDA64 之类的工具检查你的 CPU 是否为 Intel Core ix-3xxx、芯片组是否为 Hx6x（例如搭载 Core i3-3110M 的 HM65 或 HM67 笔记本）。
* 在 config 中添加一个新的 PciRoot 设备，命名为 `PciRoot(0x0)/Pci(0x16,0x0)`

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `3A1E0000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于应用 AppleALC 音频注入，你需要自行研究你的主板使用哪种声卡芯片（codec），并与 AppleALC 的 layout 匹配。[AppleALC 支持的 Codec](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 你也可以直接删除此属性，因为它目前对我们来说用不到

对我们而言，我们会改用启动参数 `alcid=xxx` 来完成这件事。`alcid` 会覆盖所有其他已存在的 layout-ID。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)

:::

### 删除（Delete）

从映射中移除设备属性，对我们来说可以忽略

## Kernel

![Kernel](../images/config/config-universal/kernel.png)

### 添加（Add）

这里指定要加载哪些 kext、以什么顺序加载，以及每个 kext 面向哪些架构。默认情况下我们建议保留 ProperTree 生成的内容，但如果是 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要记住的主要事项是：

* 加载顺序
  * 记住任何插件都应该在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以使用 **Cmd/Ctrl + Shift + R** 按正确顺序添加所有 kext，而无需手动逐个输入。

* **Arch**
  * 该 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * kext 内部隐藏的可执行文件路径，你可以通过右键点击并选择 `Show Package Contents` 查看你的 kext 使用什么路径。通常为 `Contents/MacOS/Kext`，但有些 kext 会把可执行文件藏在下面的 `Plugin` 文件夹中。注意，仅含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 将被注入的最低内核版本，可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 该 kext 将被注入的最高内核版本，可能的值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * kext 内部隐藏的 `info.plist` 路径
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

用于伪造不受支持的 CPU，如 Pentium 和 Celeron

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### Force

用于从系统卷加载 kext，仅对某些 kext 不在缓存中的较旧操作系统有意义（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### Block

阻止某些 kext 加载。与我们无关。

### Patch

同时对内核和 kext 打补丁。

### Quirks

::: tip 信息

与内核相关的设置，对于我们需要修改以下项目：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock` 则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D` 则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早的处理器
    * 注意：Broadwell 及更早的平台运行 10.10 或更旧版本时需要此项
* **AppleXcpmCfgLock**: NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新的处理器
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**: NO
  * 当 UpdateSMBIOSMode 设为 `Custom` 时执行 GUID 修补。通常与 Dell 笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式时启用此 Quirk 还会禁止向“非 Apple”操作系统注入 SMBIOS，但我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**: YES
  * 在无法于 BIOS 中禁用 VT-D，或因其他操作系统需要 VT-D 时，用于绕过 VT-D；它比 `dart=0` 好得多，因为在 Catalina 中 SIP 可以保持开启
* **DisableIoMapperMapping**: NO
  * 当启用 VT-D 且安装内存超过 16GB 时，如果 Wi-Fi/以太网/Thunderbolt 出现问题，则需要此项。此 Quirk 需要一个移除了 Reserved Memory Regions 的[已修补 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，所以无需启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**: YES
  * 让 Lilu 等组件无需 `keepsyms=1` 也能获得更稳定的表现
* **DisableRtcChecksum**: NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 网卡的接力（Continuity）问题用户有帮助
* **LapicKernelPanic**: NO
  * 禁用 AP 核心 lapic 中断导致的内核崩溃，通常 HP 系统需要。Clover 中的等效项为 `Kernel LAPIC`
* **LegacyCommpage**: NO
  * 解决 macOS 对 64 位 CPU 的 SSSE3 要求，主要适用于 64 位 Pentium 4 CPU（如 Prescott）
* **PanicNoKextDump**: YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**: YES
  * 有助于修复 macOS Catalina 中 Apple 驱动因电源状态变化导致的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**: `-1`
  * 为 SSD 上的 APFS 文件系统设置 TRIM 超时时间（微秒），仅对存在问题的 SSD 且运行 macOS 10.14 及更新版本时适用。
* **XhciPortLimit**: YES
  * 这实际上是 15 端口限制补丁，不要依赖它，因为它并非修复 USB 的可靠方案。尽可能制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么在升级前禁用此 Quirk 并完成映射，要么[从 Windows 进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

原因在于 UsbInjectAll 重新实现了 macOS 的内置功能，却没有针对当前版本进行恰当的调整。更干净的做法是在一个仅含 plist 的 kext 中描述你的端口，这样不会浪费运行时内存等资源。

:::

### Scheme

与旧版启动（即 10.4-10.6）相关的设置，大多数人可以跳过；如果你打算引导旧版操作系统，请参见下文：

::: details 更多深入信息

* **FuzzyMatch**: True
  * 用于在 kernelcache 校验时忽略校验和，转而选用可用的最新缓存。有助于在 10.6 中提升许多机器的启动性能
* **KernelArch**: x86_64
  * 设置内核架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要引导需要 32 位内核的旧版操作系统（即 10.4 和 10.5），我们建议设为 `Auto`，让 macOS 根据你的 SMBIOS 决定。支持的值见下表：
    * 10.4-10.5 —— `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU 必须使用它（或缺少 SSSE3 的 CPU）
      * `x86_64` 仍然使用 32 位内核空间，但会确保 10.4/5 下为 64 位用户空间
    * 10.6 —— `i386`、`i386-user32` 或 `x86_64`
    * 10.7 —— `i386` 或 `x86_64`
    * 10.8 或更新 —— `x86_64`

* **KernelCache**: Auto
  * 设置内核缓存类型，主要用于调试，因此我们建议使用 `Auto` 以获得最佳支持

:::

## Misc

![Misc](../images/config/config-universal/misc.png)

### Boot

::: tip 信息

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**: YES
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和工具。隐藏辅助条目可能会提升多磁盘系统的启动速度。你可以在选择器中按空格键显示这些条目

:::

### Debug

::: tip 信息

用于调试 OpenCore 启动问题（我们会修改除 `DisplayDelay` 以外的*所有*选项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**: YES
  * 启用 boot.efi 日志，便于调试。注意仅在 10.15.4 及更新版本中支持
* **ApplePanic**: YES
  * 尝试把内核崩溃日志写入磁盘
* **DisableWatchDog**: YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**: `2147483650`
  * 显示更多调试信息，需要 OpenCore 的调试版
* **SysReport**: NO
  * 用于调试，例如转储 ACPI 表
  * 注意这仅限于 OpenCore 的 DEBUG 版本
* **Target**: `67`
  * 显示更多调试信息，需要 OpenCore 的调试版

这些数值是根据 [OpenCore 调试](../troubleshooting/debug.md) 中计算得出的

:::

### Security

::: tip 信息

安全性设置基本不言自明，**不要跳过**。我们会修改以下内容：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你的 SMBIOS 对应的正确值。下一页会更详细地介绍此设置。 |
| Vault | Optional | 这是一个单词值，而不是可以省略不填的“可选”项。如果你不把它设为 Optional 你会后悔的，注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**: YES
  * 允许在选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**: 0
  * 用于获取个性化安全启动标识符，目前由于 macOS 安装程序中的漏洞，此 Quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**: NO
  * 为 FileVault 2 启用认证重启，重启时无需再次输入密码。这可能被视为安全风险，因此是可选项
* **BlacklistAppleUpdate**: YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**: Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**: `6`
  * 显示更多调试信息，需要 OpenCore 的调试版
* **Vault**: `Optional`
  * 我们不会使用 Vault 功能，因此可以忽略，**把它设为 Secure 你将无法启动**
  * 这是一个单词值，而不是可以省略不填的“可选”项。如果不设为 `Optional` 你会后悔的，注意它区分大小写
* **ScanPolicy**: `0`
  * `0` 允许你看到所有可用驱动器，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。**保持默认值时将无法引导 USB 设备**
* **SecureBootModel**: Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。
  * 注意：在已安装的系统上升级 OpenCore 可能会导致早期启动失败。解决方法请参见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OC 调试工具，例如 shell；ProperTree 的快照功能会为你添加这些项。

### Entries

用于指定无法由 OpenCore 自动发现的不规则启动路径。

此处不展开，详情请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值对我们来说即可用。详情见深入信息部分

:::

::: details 更多深入信息

Booter 路径，主要用于界面修改

* **DefaultBackgroundColor**: boot.efi 使用的背景色
  * `00000000`: Syrah Black
  * `BFBFBF00`: Light Gray

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户相关

:::

::: details 更多深入信息

* **rtc-blacklist**: <>
  * 与 RTCMemoryFixup 配合使用，详情见这里：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（System Integrity Protection）位掩码

* **通用启动参数（boot-args）**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（verbose），启动时滚动显示所有后台文字，而不是 Apple 标志和进度条。对任何黑苹果玩家都无比宝贵，因为它让你能窥见启动过程，帮助识别问题、有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃后自动重启。这样你*有望*从中获得一些有用信息，顺着线索排查问题。 |
| **keepsyms=1** | 与 debug=0x100 配套的设置，告诉系统在内核崩溃时也打印符号。这能让你更好地了解导致崩溃的原因。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的 codec](https://github.com/acidanthera/applealc/wiki/supported-codecs) 以确定你的系统应使用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用启动参数**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除集成 Intel iGPU 之外的所有其他 GPU，适用于想运行较新版本 macOS 但独立显卡不受支持的用户 |

* **csr-active-config**: `00000000`
  * “系统完整性保护（SIP）”的设置。一般建议通过恢复分区中的 `csrutil` 来修改此项。
  * csr-active-config 默认值为 `00000000`，即启用系统完整性保护。你也可以选择其他各种数值，但总体而言我们建议保持启用，以获得最佳安全性。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**: `No`
  * 用于阻止 Apple 的固件更新包安装并打乱启动顺序；这一点很重要，因为这些（原本面向 Mac 的）固件更新在这里不会生效。

* **prev-lang:kbd**: <>
  * 非拉丁键盘布局所需，格式为 `lang-COUNTRY:keyboard`，建议留空，不过你也可以自行指定（**Sample 配置中的默认值为俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改成 String 类型，这样你就可以直接输入 `en-US:0`，而不必转换成十六进制
  * 提示 2：`prev-lang:kbd` 可以设为一个空变量（如 `<>`），这样首次启动时就会强制弹出语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

强制重写 NVRAM 变量。注意 `Add` **不会覆盖** NVRAM 中已存在的值，所以像 `boot-args` 这样的值应保持不动。

* **LegacySchema**
  * 用于指定 NVRAM 变量，需与 `OpenVariableRuntimeDxe.efi` 配合使用。仅对没有原生 NVRAM 的系统需要

* **WriteFlash**: YES
  * 为所有添加的变量启用写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/ivy-bridge/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Ivy Bridge 示例中，我们选择 iMac13,2 的 SMBIOS——这是为兼容性而有意为之。典型的机型分类如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 |
| :--- | :--- | :--- | :--- |
| MacBookAir5,1 | 双核 17W | iGPU: HD 4000 | 11" |
| MacBookAir5,2 | 双核 17W | iGPU: HD 4000 | 13" |
| MacBookPro10,1 | 四核 45W | iGPU: HD 4000 + dGPU: GT 650M | 15" |
| MacBookPro10,2 | 双核 35W（高端） | iGPU: HD 4000 | 13" |
| Macmini6,1 | 双核 NUC | iGPU: HD 4000 | N/A |
| Macmini6,2 | 四核 NUC | iGPU: HD 4000 | N/A |

**注意**：以下 SMBIOS 仅支持到 macOS 10.15 Catalina（含）。如果你必须引导 Big Sur，请参见下文：

::: details Big Sur SMBIOS 表

注意：不推荐在 Catalina 或更旧系统上从下表中选择 SMBIOS，因为使用未经优化的 SMBIOS 时电源管理等功能可能会出问题。

| SMBIOS | CPU 类型 | 屏幕尺寸 |
| :--- | :--- | :--- |
| MacBookAir6,1 | 双核 15W | 11" |
| MacBookAir6,2 | 双核 15W | 13" |
| MacBookPro11,1 | 双核 28W | 13" |
| MacBookPro11,2 | 四核 45W | 15" |
| MacBookPro11,3 | 四核 45W | 15" |
| MacBookPro11,4 | 四核 45W | 15" |
| MacBookPro11,5 | 四核 45W | 15" |
| Macmini7,1 | NUC 系统 | N/A |

:::

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 选择 SMBIOS。输出大致如下：

```sh
  #######################################################
 #               MacBookPro10,2 SMBIOS Info            #
#######################################################

Type:         MacBookPro10,2
Serial:       C02KCYZLDNCW
Board Serial: C02309301QXF2FRJC
SmUUID:       A154B586-874B-4E57-A1FF-9D6E503E4580
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

我们将 Generic -> ROM 设为 Apple 的 ROM（从真 Mac 中提取）、你的网卡 MAC 地址，或任意随机 MAC 地址（可以只是 6 个随机字节，本指南使用 `11223300 0000`）。安装完成后请按照 [修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面查找你的真实 MAC 地址。

**请记住你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入序列号时，你应该会看到类似 “Unable to check coverage for this serial number.” 的提示。**

**自动（Automatic）**：YES

* 根据 Generic 小节而非 DataHub、NVRAM 和 SMBIOS 小节生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**: NO
  * 用于 EFI 分区不在 Windows 磁盘首位的情况

* **MaxBIOSVersion**: NO
  * 把 BIOS 版本设为最大值，以避免 Big Sur 及以上版本的固件更新，主要适用于正品 Mac。

* **ProcessorType**: `0`
  * 设为 `0` 可自动检测类型，但如有需要可覆盖此值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**: YES
  * 将厂商字段换成 Acidanthera，在大多数情况下把 Apple 作为厂商并不安全

* **SystemMemoryStatus**: Auto
  * 设置 SMBIOS 信息中内存是否为板载焊接，纯属外观显示，因此建议 `Auto`

* **UpdateDataHub**: YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**: YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**: YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**: Create
  * 用新分配的 EfiReservedMemoryType 替换原表，对于需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` 时设为 `Custom` 也可以禁止向“非 Apple”操作系统注入 SMBIOS，但我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-iv-uefi-laptop.png)

**ConnectDrivers**: YES

* 强制加载 .efi 驱动，改为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都会自行连接，例如某些文件系统驱动可能不会加载。

### Drivers

在此添加你的 .efi 驱动。

这里只应存在以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件在 `OC/Drivers` 目录下的路径 |
| LoadEarly | Boolean | 在 NVRAM 初始化之前提前加载驱动，仅在使用旧版 NVRAM 时对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 部分驱动接受额外参数，在此指定。 |

:::

### APFS

默认情况下，OpenCore 只加载 macOS Big Sur 及更新版本的 APFS 驱动。如果你要引导 macOS Catalina 或更旧版本，可能需要设置新的最低版本/日期。
不设置此项可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果引导旧版 macOS，可以跳过这一节。

::: tip APFS 版本

如果修改最低版本，MinVersion 和 MinDate 都需要设置。

| macOS 版本 | Min Version | Min Date |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关，对我们来说可以忽略（保持默认）。这与 macOS 中的音频支持无关。

* 要进一步使用 AudioDxe 和 Audio 小节，请参阅安装后页面：[添加图形界面与启动提示音](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与 boot.efi 键盘直通相关，用于 FileVault 和快捷键支持。这里全部保持默认即可，因为我们用不到这些 Quirks。详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的屏幕输出相关，这里全部保持默认即可，因为我们用不到这些 Quirks。

::: details 更多深入信息

| 输出项 | 值 | 备注 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 会根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、老款 Mac 和 FileVault 用户相关。详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，对于我们会修改以下内容：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要 HP 主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**: YES
  * 用于在 BIOS 中无法禁用 MSR_FLEX_RATIO (0x194) 时使用，所有 Skylake 之前的系统都需要
* **ReleaseUsbOwnership**: YES
  * 从固件驱动手中释放 USB 控制器，当固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，所以我们也需要此项
* **DisableSecurityPolicy**: NO
  * 禁用固件中的平台安全策略，适用于那些禁用 Secure Boot 后仍不允许加载第三方固件驱动的糟糕固件。
  * 如果使用 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**: YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要，建议所有系统都启用，以便正确安装更新、正常使用启动磁盘控制面板等。

* **UnblockFsConnect**: NO
  * 某些固件会以 By Driver 模式打开分区句柄来阻止它们，导致文件系统协议无法安装。主要涉及没有列出任何驱动器的 HP 系统

:::

### ReservedMemory

用于将某些内存区域从操作系统可用范围中豁免，主要涉及 Sandy Bridge iGPU 或内存有故障的系统。本指南不介绍此 Quirk 的用法

## 收尾清理

现在你已准备好保存并将其放入 EFI 的 EFI/OC 目录中。

遇到启动问题的用户，请先阅读[故障排查部分](../troubleshooting/troubleshooting.md)，如果仍有疑问，我们还有大量资源可供使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会在 LAPIC 上发生内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

## Intel BIOS 设置

* 注意：这些选项中的大部分可能并不存在于你的固件中，我们建议尽可能匹配，但如果 BIOS 中缺少很多选项也不必过于担心

以下是需要检查的主要选项，如果你找不到某个选项或与之等效的选项，跳过即可。

### 禁用

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果 `DisableIoMapper` 设为 YES 则可开启）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭，开启时常见的 GPU 错误/卡死如 `gIO` 都会出现**）（或 Legacy Support、Hybrid Boot）
* Thunderbolt（初次安装时建议关闭，因为 Thunderbolt 若设置不当会导致问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleCpuPmCfgLock`。CFG-Lock 开启时你的黑苹果将无法启动**）

### 启用

* VT-x (Virtualization Support)
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（部分主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated(iGPU Memory): 32MB 或更高
* SATA Mode: AHCI

# 完成这些之后，我们还需要额外修改几个值。请前往 [Apple Secure Boot 页面](../config.plist/security.md)

