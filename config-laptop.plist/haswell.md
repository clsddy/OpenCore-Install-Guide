# 笔记本 Haswell

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.8, Mountain Lion |
| 最后支持的 OS | macOS 12 Monterey |
| 注意 | 有关 Ventura 的信息，请参阅 [macOS 13 Ventura](../extras/ventura.md#dropped-cpu-support) |

## 起点

制作 config.plist 看起来可能很难，其实并不难。它只是需要花费一些时间，而本指南会告诉你如何配置每一项，不会让你摸不着头脑。这也意味着，如果你遇到问题，请检查你的配置项，确认它们是否正确。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须定义**，OpenCore 没有可以回退的默认值，因此**除非明确告知，否则不要删除任何小节**。如果指南没有提到某个选项，请保持默认值。
* **Sample.plist 不能直接拿来用**，你必须根据你的系统进行配置
* **不要使用配置工具（Configurator）**，它们很少遵守 OpenCore 的配置规范，甚至像 Mackie 的这类工具还会添加 Clover 的属性并损坏 plist！

说完这些，再快速提醒一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请多读几遍本指南，确保你已正确设置。请注意，图片不一定总是最新的，所以请阅读图片下方的文字；如果没有特别说明，则保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/haswell/acpi.png)

### 添加（Add）

::: tip 信息

这里是你要为系统添加 SSDT 的地方，它们对**引导 macOS** 非常重要，并且有许多用途，比如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[屏蔽不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的系统，**它甚至是启动所必需的**。制作它们的指南在这里：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们而言，需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 所需 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 在 Haswell 及更新平台上启用原生的 CPU 电源管理，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl.zip)** | 创建一个桩（stub），使 VoodooI2C 能够连接；对于无法让 VoodooI2C 正常工作的用户，可以改试 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要此项 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |

请注意，你**不应该**把你生成的 `DSDT.aml` 添加到这里，它已经存在于你的固件中。因此如果存在，请从 `config.plist` 以及 EFI/OC/ACPI 中删除它的条目。

对于想深入了解如何转储 DSDT、如何制作并编译这些 SSDT 的用户，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 具有 **.aml** 扩展名（Assembled，已汇编），将被放入 `EFI/OC/ACPI` 文件夹，并且也必须**在 config 中的 `ACPI -> Add` 下指定**。

:::

### 删除（Delete）

此项用于阻止特定的 ACPI 表加载，对我们来说可以忽略。

### 补丁（Patch）

::: tip 信息

此小节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的各个部分。对我们而言，需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时需要此项，因为我们会把所有 OSI 调用重定向到该 SSDT，**如果你使用的是 SSDT-GPIO，则不需要此项**

| Comment | 类型 | Change _OSI to XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks（兼容性设置）

与 ACPI 相关的设置，这里全部保持默认值，因为这些 Quirks 我们不会用到。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

此小节专门用于设置与 boot.efi 打补丁相关的 Quirks，补丁由 OpenRuntime（AptioMemoryFix.efi 的替代品）完成。

### MmioWhitelist

此小节用于把通常被忽略的内存区域以直通方式暴露给 macOS，配合 `DevirtualiseMmio` 使用时非常有用。

### Quirks

::: tip 信息
与 boot.efi 补丁及固件修复相关的设置，对我们来说保持默认值即可
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，例如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，你就可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复对 SetVirtualAddresses 虚拟地址的调用，技嘉主板需要此项来解决早期内核崩溃（kernel panic）。
  
:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/haswell/DeviceProperties.png)

### 添加（Add）

从映射中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

此小节依据 WhateverGreen 的[帧缓冲补丁指南（Framebuffer Patching Guide）](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于配置重要的 iGPU 属性。

config.plist 中默认并没有这一小节，因此你需要手动创建它。

配置 iGPU 时，下面的表格应有助于你找到合适的值。以下是一些取值的解释：

* **AAPL,ig-platform-id**
  * 内部用于设置 iGPU
* **Type**
  * 该条目是推荐用于笔记本（即带内置显示屏的设备）还是 Intel NUC（即独立的小主机）

设置 iGPU 属性时，一般请遵循以下步骤。如果表格下方的配置说明有不同要求，则以说明为准：

1. 初次设置 config.plist 时，只设置 AAPL,ig-platform-id——通常这就足够了
2. 如果启动后没有图形加速（显存显示为 7MB，程序坞背景为纯色），那么你很可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | 类型 | 说明 |
| ------------------- | ---- | ------- |
| **`0500260A`** | 笔记本 | 通常用于 HD 5000、HD 5100 和 HD 5200 |
| **`0600260A`** | 笔记本 | 通常用于 HD 4200、HD 4400 和 HD 4600，你**必须**使用 `device-id`（见下文） |
| **`0300220D`** | NUC | 通常用于所有 Haswell NUC，HD 4200/4400/4600 **必须**使用 `device-id`（见下文） |

#### 配置说明

除了 AAPL,ig-platform-id 之外，你还需要把光标内存大小的补丁从 6MB（00006000）改为 9MB，以解决一些画面异常问题：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-cursormem | Data | `00009000` |

**HD 4200、HD 4400 和 HD 4600 特别说明**：

你还需要伪造 device-id 才能获得支持：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `12040000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于 AppleALC 的音频注入，你需要自行研究你的主板使用的是哪种编解码器（Codec），并与 AppleALC 的 layout 相匹配。参见 [AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 这个属性在当前阶段我们不会用到，你可以直接删除它

对我们而言，我们将改用启动参数 `alcid=xxx` 来实现这一目的。`alcid` 会覆盖所有其他已存在的 layout-ID。更多信息请参见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)

:::

### 删除（Delete）

从映射中移除设备属性，对我们来说可以忽略

## 内核（Kernel）

![Kernel](../images/config/config-universal/kernel-legacy-XCPM.png)

### 添加（Add）

这里我们指定要加载哪些 kext（内核扩展）、按什么顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保持 ProperTree 自动生成的结果，不过对于 32 位 CPU，请参阅下文：

::: details 更多深入信息

你需要记住的主要内容是：

* 加载顺序
  * 记住，任何插件（plugin）都应该在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**在 VirtualSMC、AppleALC、WhateverGreen 等之前加载

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R** 来按正确顺序添加所有 kext，无需手动逐个输入。

* **Arch**
  * 此 kext 支持的架构
  * 当前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，用于启用或禁用该 kext
* **ExecutablePath**
  * 实际可执行文件在 kext 内部的隐藏路径，你可以右键点击并选择 `Show Package Contents`（显示包内容）来查看你的 kext 的路径。通常它们是 `Contents/MacOS/Kext`，但有些 kext 会把其他 kext 藏在 `Plugin` 文件夹下。注意，仅包含 plist 的 kext 无需填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 将被注入的最低内核版本，可能的取值见下表
  * 例如 OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 该 kext 将被注入的最高内核版本，可能的取值见下表
  * 例如 OS X 10.7 对应 `11.99.99`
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

### 模拟（Emulate）

用于伪造不受支持的 CPU，例如 Pentium 和 Celeron

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### 强制（Force）

用于从系统卷加载 kext，仅适用于较旧的操作系统——其中某些 kext 不在缓存中（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 补丁（Patch）

同时对内核和 kext 打补丁。

### Quirks（兼容性设置）

::: tip 信息

与内核相关的设置，我们需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | NO | 运行 10.10 或更旧系统且无法在 BIOS 中禁用 `CFG-Lock` 时需要 |
| AppleXcpmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要启用此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 运行 macOS 11.3 及以上版本时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更旧系统时需要此项
* **AppleXcpmCfgLock**：YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 同样包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 为设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 补丁。通常与戴尔笔记本相关
  * 配合 UpdateSMBIOSMode 的 Custom 模式启用此 Quirk 时，也会禁用向“非 Apple”操作系统注入 SMBIOS；不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。风险自负
* **DisableIoMapper**：YES
  * 用于绕过 VT-D——无论是因为无法在 BIOS 中禁用，还是因为其他操作系统需要它。它比 `dart=0` 好得多，因为这样在 Catalina 中系统完整性保护（SIP）可以保持开启
* **DisableIoMapperMapping**：NO
  * 当启用 VT-D 且安装了超过 16GB 内存，并遇到 Wi-Fi/以太网/Thunderbolt 问题时需要。此 Quirk 需要一个移除了保留内存区域（Reserved Memory Regions）的[已修补 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本无需此项
* **DisableLinkeditJettison**：YES
  * 让 Lilu 及其他 kext 在没有 `keepsyms=1` 的情况下也能获得更稳定的性能
* **DisableRtcChecksum**：NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 有助于解决非 Apple/非 Fenvi 网卡遇到的连续互通（Continuity）问题
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 LAPIC 中断引发的内核崩溃，通常 HP 系统需要。Clover 中的对应项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 中 64 位 CPU 对 SSSE3 的要求，主要与 64 位 Pentium 4 CPU（即 Prescott）相关
* **PanicNoKextDump**：YES
  * 允许在内核崩溃时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中 Apple 驱动在电源状态切换时导致的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**：`-1`
  * 以微秒为单位设置 SSD 上 APFS 文件系统的 trim 超时时间，仅适用于 macOS 10.14 及更新版本中的问题 SSD。
* **XhciPortLimit**：YES
  * 这实际上是 15 端口限制补丁，不要依赖它，因为它并不能保证解决 USB 问题。有条件时请务必创建 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3 及更高版本中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成映射，要么[从 Windows 进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

原因在于 UsbInjectAll 重新实现了 macOS 的内置功能，却没有针对当前系统进行适当调整。更干净的做法是用一个只含 plist 的 kext 来描述你的端口，这样不会浪费运行时内存等资源

:::

### Scheme

与旧式引导（即 10.4-10.6）相关的设置，大多数人可以跳过；不过如果你打算引导旧版操作系统，请参阅下文：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于在检查 kernelcache 时忽略校验和，改为使用可用的最新缓存。在 10.6 下可以提升许多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核的架构类型，可以在 `Auto`、`i386`（32 位）和 `x86_64`（64 位）之间选择。
  * 如果你要引导需要 32 位内核的旧版系统（即 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 来决定。支持的取值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU 必须使用它（或缺少 SSSE3 的 CPU）
      * `x86_64` 仍会使用 32 位内核空间，但会确保 10.4/5 下为 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们建议设为 `Auto` 以获得最佳支持

:::

## Misc

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和工具。隐藏辅助条目可以提升多磁盘系统的启动性能。你可以在选择器中按空格键显示这些条目

:::

### 调试（Debug）

::: tip 信息

有助于调试 OpenCore 启动问题（我们会修改除 `DisplayDelay` 之外的*所有*项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志记录，对调试很有用。注意此功能仅在 10.15.4 及更新版本中受支持
* **ApplePanic**：YES
  * 尝试将内核崩溃日志记录到磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **SysReport**：NO
  * 有助于调试，例如转储 ACPI 表
  * 注意此功能仅限 OpenCore 的 DEBUG 版本使用
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的调试版本

这些数值是根据 [OpenCore 调试](../troubleshooting/debug.md) 中计算得出的

:::

### 安全（Security）

::: tip 信息

安全设置基本不言自明，**不要跳过**。我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，让 OpenCore 自动设置与你 SMBIOS 对应的正确值。下一页会更详细地介绍此项设置。 |
| Vault | Optional | 这是一个单词值，并不是说可以省略此项。如果不设为 Optional，你一定会后悔，注意它是区分大小写的 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在启动选择器中用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于获取个性化的安全启动标识符，目前由于 macOS 安装程序中的 bug，此 Quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用认证重启（Authenticated Restart），这样重启时就无需输入密码。这可能被视为安全风险，因此为可选项
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外的保护层，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **Vault**：`Optional`
  * 我们不会涉及 Vaulting，因此可以忽略，**此项设为 Secure 时你将无法启动**
  * 这是一个单词值，并不是说可以省略此项。如果不设为 `Optional`，你一定会后悔，注意它是区分大小写的
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用的驱动器，详情请参阅[安全（Security）](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。**设为默认值时将无法从 USB 设备启动**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅[安全（Security）](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。
  * 注意：在已安装的系统上升级 OpenCore 可能会导致早期启动失败。要解决此问题，请参阅：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### 串口（Serial）

用于串口调试（全部保持默认值）。

### 工具（Tools）

用于运行 OC 调试工具，例如 shell。ProperTree 的快照功能会为你添加这些内容。

### 条目（Entries）

用于指定 OpenCore 无法自然找到的非标准启动路径。

此处不涉及，详情请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值对我们来说就够用了。更多信息请参阅深入信息部分

:::

::: details 更多深入信息

Booter 路径，主要用于修改界面

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black（黑）
  * `BFBFBF00`：Light Gray（浅灰）

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户相关

:::

::: details 更多深入信息

* **rtc-blacklist**：<>
  * 与 RTCMemoryFixup 配合使用，更多信息请参阅这里：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略此小节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（System Integrity Protection）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），启动时会滚动显示所有后台文本，而不是 Apple 标志和进度条。它对任何黑苹果玩家都极其宝贵，因为它能让你窥探启动过程内部，并帮助你定位问题、有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃时直接重启。这样你*有望*获取一些有用信息，顺着线索排查问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告知系统在内核崩溃时同时打印符号。这能为崩溃的原因提供更多有用的线索。 |
| **alcid=1** | 用于设置 AppleALC 的 layout-id，请参阅[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs)以确定适合你具体系统的 layout。更多信息请参见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除 Intel 核显之外的所有其他 GPU，适合那些想运行更新版本 macOS 但 dGPU 不再受支持的用户 |

* **csr-active-config**：`00000000`
  * “系统完整性保护”（SIP）的设置。一般建议在恢复分区中通过 `csrutil` 进行修改。
  * csr-active-config 默认为 `00000000`，即启用系统完整性保护。你可以选择许多不同的值，但总体而言我们建议保持启用，以获得最佳的安全性。更多信息可在故障排查页面中找到：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包安装并破坏启动顺序；这很重要，因为这些（原本面向 Mac 的）固件更新在你的机器上无法工作。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要此项，格式为 `lang-COUNTRY:keyboard`，建议保持留空，但你也可以自行指定（**Sample 配置中默认为俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表可在 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt) 中找到
  * 提示：`prev-lang:kbd` 可以改为字符串（String）类型，这样你就可以直接输入 `en-US:0`，而无需转换为十六进制
  * 提示 2：`prev-lang:kbd` 可以设置为空值（例如 `<>`），这样在首次启动时会强制显示语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

强制重写 NVRAM 变量，需要注意 `Add` **不会覆盖** NVRAM 中已有的值，因此像 `boot-args` 这样的值应在此处处理。

* **LegacySchema**
  * 用于分配 NVRAM 变量，与 `OpenVariableRuntimeDxe.efi` 配合使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：YES
  * 允许把所有添加的变量写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/haswell/smbios.png)

::: tip 信息

要设置 SMBIOS 信息，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用程序。

在这个 Haswell 示例中，我们选择了 MacBookPro11,1 的 SMBIOS。常见的分类如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 |
| :--- | :--- | :--- | :--- |
| MacBookAir6,1 | 双核 15W | iGPU: HD 5000 | 11" |
| MacBookAir6,2 | 双核 15W | iGPU: HD 5000 | 13" |
| MacBookPro11,1 | 双核 28W | iGPU: Iris 5100 | 13" |
| MacBookPro11,2 | 四核 45W | iGPU: Iris Pro 5200 | 15" |
| MacBookPro11,3 | 四核 45W | iGPU: Iris Pro 5200 + dGPU: GT 750M | 15" |
| MacBookPro11,4 | 四核 45W | iGPU: Iris Pro 5200 | 15" |
| MacBookPro11,5 | 四核 45W | iGPU: Iris Pro 5200 + dGPU: R9 M370X | 15" |
| Macmini7,1 | NUC 系统 | HD 5000/Iris 5100 | N/A |

**注意**：对于 macOS Monterey，仅支持以下 SMBIOS

::: details Monterey SMBIOS 表

| SMBIOS | 硬件 |
| :--- | :--- |
| MacBookPro11,4 | 四核 45W | iGPU: Iris Pro 5200 | 15" |
| MacBookPro11,5 | 四核 45W | iGPU: Iris Pro 5200 + dGPU: R9 M370X | 15" |
| Macmini7,1 | NUC 系统 | HD 5000/Iris 5100 | N/A |

:::

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 来生成 SMBIOS。输出大致如下：

```sh
  #######################################################
 #               MacBookPro11,1 SMBIOS Info            #
#######################################################

Type:         MacBookPro11,1
Serial:       C02M9SYJFY10
Board Serial: C02408101J9G2Y7A8
SmUUID:       7B227BEC-660D-405F-8E60-411B3E4EF055
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

Generic -> ROM 可以设置为 Apple ROM（从真 Mac 上转储得到）、你的网卡 MAC 地址，或者任意随机 MAC 地址（可以只是 6 个随机字节，本指南中我们使用 `11223300 0000`）。安装完成后请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面查找你真实的 MAC 地址

**再次提醒，你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入你的序列号时，应该会出现类似 “Unable to check coverage for this serial number.” 的提示。**

**Automatic**：YES

* 根据 Generic 小节生成 PlatformInfo，而不是使用 DataHub、NVRAM 和 SMBIOS 小节

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不在 Windows 磁盘首位的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及以上版本中的固件更新，主要适用于正品 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 即自动检测类型，不过如有需要也可以覆盖此值。可能的取值请参阅 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 把厂商字段替换为 Acidanthera，大多数情况下把 Apple 用作厂商并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为焊接的，纯属外观显示，因此我们建议 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；对于需要 `CustomSMBIOSGuid` Quirk 的戴尔笔记本，请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 的情况下设为 `Custom`，也会禁用向“非 Apple”操作系统注入 SMBIOS；不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-iv-uefi-laptop.png)

**ConnectDrivers**：YES

* 强制连接 .efi 驱动；改为 NO 时，会自动连接已添加的 UEFI 驱动。这能让启动稍微快一点，但并非所有驱动都能自行连接，例如某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在这里添加你的 .efi 驱动。

这里应该只保留以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用旧式 NVRAM 时应为 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外的参数，在此指定。 |

:::

### APFS

默认情况下，OpenCore 只从 macOS Big Sur 及更新版本加载 APFS 驱动。如果你要引导 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置此项可能会导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而不是 APFS。如果你引导的是较旧版本的 macOS，可以跳过此小节。

::: tip APFS Versions

如果要修改最低版本，MinVersion 和 MinDate 都需要设置。

| macOS 版本 | Min Version | Min Date |
| :------------ | :---------- | :------- |
| High Sierra（`10.13.6`） | `748077008000000` | `20180621` |
| Mojave（`10.14.6`） | `945275007000000` | `20190820` |
| Catalina（`10.15.4`） | `1412101001000000` | `20200306` |
| 不限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置相关，对我们来说可以忽略（保持默认值）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 和 Audio 小节的进一步用法，请参阅安装后页面：[添加 GUI 与启动音](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

与 boot.efi 的键盘直通相关，用于 FileVault 和快捷键支持。这里全部保持默认值即可，因为这些 Quirks 我们不会用到。更多详情请参阅：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### 输出（Output）

与 OpenCore 的视觉输出相关，这里全部保持默认值即可，因为这些 Quirks 我们不会用到。

::: details 更多深入信息

| 输出 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 会根据分辨率自动设置<br/>`-1` 保持原样不变<br/>`1` 表示 1 倍缩放，适用于普通显示器<br/>`2` 表示 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、旧款 Mac 以及 FileVault 用户相关。更多详情请参阅：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks（兼容性设置）

::: tip 信息
与 UEFI 环境相关的 Quirks，我们需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要供 HP 主板使用 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**：YES
  * 用于解决 BIOS 中无法禁用 MSR_FLEX_RATIO（0x194）的问题，所有 Skylake 之前的系统都需要此项
* **ReleaseUsbOwnership**：YES
  * 从固件驱动手中释放 USB 控制器的所有权，当你的固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，因此我们同样需要此项
* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，推荐在那些即使禁用 Secure Boot 仍不允许加载第三方固件驱动的有问题的固件上使用。
  * 如果你运行的是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要，并且建议在所有系统上启用，以确保更新正确安装、“启动磁盘”控制面板正常工作等。

* **UnblockFsConnect**：NO
  * 某些固件会以 By Driver 模式打开分区句柄来阻止它们，导致文件系统协议无法安装。主要与未列出任何驱动器的 HP 系统相关

:::

### ReservedMemory

用于把某些内存区域保留起来，不供操作系统使用，主要与 Sandy Bridge 核显或内存有问题的系统相关。本指南不涉及此 Quirk 的用法。

## 收尾清理

现在你可以保存它，并放到 EFI 分区下的 EFI/OC 目录中了。

如果你遇到启动问题，请务必先阅读[故障排查章节](../troubleshooting/troubleshooting.md)；如果仍有疑问，我们还有许多资源可供你使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则 LAPIC 会导致内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

## Intel BIOS 设置

* 注意：这些选项中的大部分可能并不存在于你的固件中，我们建议尽可能对照设置，但如果 BIOS 中找不到其中许多选项，也不必过于担心

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串口/COM 端口）
* Parallel Port（并口）
* VT-d（如果把 `DisableIoMapper` 设为 YES，也可以保持启用）
* Compatibility Support Module（CSM，兼容性支持模块）（**大多数情况下必须关闭，开启此选项时常见的现象是 GPU 报错或卡在类似 `gIO` 的位置**）
* Thunderbolt（首次安装时请关闭，因为 Thunderbolt 若配置不当会引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**此项必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。CFG-Lock 启用时你的黑苹果将无法启动**）
  * 对于 10.10 及更旧版本，你还需要启用 AppleCpuPmCfgLock

### 启用

* VT-x
* Above 4G Decoding
* Hyper-Threading（超线程）
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type（操作系统类型）：Windows 8.1/10 UEFI Mode（某些主板可能需要改为“Other OS”）
* DVMT Pre-Allocated（iGPU Memory，预分配显存）：64MB 或更高
* SATA Mode：AHCI

# 到这里完成后，我们还需要修改几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
