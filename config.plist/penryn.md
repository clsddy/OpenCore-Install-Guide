# 台式机 Yonah、Conroe 与 Penryn

| 支持情况 | 版本 |
| :--- | :--- |
| 初始 macOS 支持：Penryn | OS X 10.4.10, Tiger |
| 最后支持的 OS：Penryn | macOS 10.13.6 High Sierra |
| 注意 | 本指南不涉及 iGPU 支持，请参见：[GMA 修补](https://dortania.github.io/OpenCore-Post-Install/gpu-patching/)|
| 注意 2 | 引导 macOS 10.12 Sierra 及更新版本需要 SSE4，因此 Conroe 及更早的 CPU 不受支持 |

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

![](../images/config/config-legacy/penryn-acpi.png)

### 添加（Add）

::: tip 信息

这里是为你的系统添加 SSDT 的地方，它们对**引导 macOS** 非常重要，有很多用途，比如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的平台，**它甚至是启动所必需的**。制作方法见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对于我们来说，需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

注意，你**不应**在这里添加自己生成的 `DSDT.aml`，它已经存在于你的固件中。因此如果存在，请删除 `config.plist` 中对应的条目，以及 EFI/OC/ACPI 下的该文件。

对于想深入了解如何转储 DSDT、如何制作这些 SSDT 以及如何编译它们的读者，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译后的 SSDT 扩展名为 **.aml**（Assembled，已汇编），会放入 `EFI/OC/ACPI` 文件夹，并且也**必须**在 config 的 `ACPI -> Add` 中指定。

:::

### 删除（Delete）

这一节用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### 补丁（Patch）

这一节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的部分内容。对于我们来说，补丁由我们自己的 SSDT 处理。这是一种干净得多的方案，因为它能让我们用 OpenCore 同时启动 Windows 和其他操作系统

### Quirks（兼容性设置）

与 ACPI 相关的设置。这里全部保持默认即可，因为我们用不到这些 Quirks。

## Booter

| Legacy | UEFI
| :--- | :--- |
| ![](../images/config/config-legacy/booter-duetpkg.png) | ![](../images/config/config-universal/aptio-iv-booter-sl.png) |

这一节专门用于与 boot.efi 打补丁相关的 Quirks，补丁由 OpenRuntime（AptioMemoryFix.efi 的替代品）完成

### MmioWhitelist

这一节用于把通常被忽略的内存空间放行给 macOS 使用，与 `DevirtualiseMmio` 配合使用时很有用

### Quirks

::: tip 信息
与 boot.efi 打补丁及固件修复相关的设置。根据你的主板是否支持 UEFI，你有 2 种选择，具体取决于你的主板支持什么：

#### 传统（Legacy）设置

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AvoidRuntimeDefrag | No | Big Sur 可能需要启用此 Quirk |
| EnableSafeModeSlide | No | |
| EnableWriteUnprotector | No | |
| FixupAppleEfiImages | Yes | 引导 OS X 10.4 到 10.12 需要此项 |
| ProvideCustomSlide | No | |
| RebuildAppleMemoryMap | Yes | 引导 OS X 10.4 到 10.6 需要此项 |
| SetupVirtualMap | No | |

#### UEFI 设置

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| RebuildAppleMemoryMap | Yes | 引导 OS X 10.4 到 10.6 需要此项 |

:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: NO
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制；
  * 但 macOS Big Sur 要求 APIC 表存在，否则会导致早期内核崩溃，因此建议这些用户启用此 Quirk。
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: NO
  * 在 UEFI 平台上用于移除 CR0 寄存器的写保护。
* **FixupAppleEfiImages**: YES
  * 修复 macOS 的 boot.efi 中的错误，使用 DuetPkg 的机器需要
  * 在启用 SecureBootModel 的 macOS 10.13+ 上不需要
* **ProvideCustomSlide**: YES
  * 用于计算 Slide 变量。但此 Quirk 是否必要取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **RebuildAppleMemoryMap**: YES
  * 解决 10.6 及更低版本上的早期内存内核崩溃。
* **SetupVirtualMap**: YES
  * 在 UEFI 主板上修复对虚拟地址的 SetVirtualAddresses 调用。

:::

## DeviceProperties

![DeviceProperties](../images/config/config-universal/DP-no-igpu.png)

### 添加（Add）

从映射表中设置设备属性。

默认情况下，Sample.plist 中这一节是为音频设置的，而我们会通过 boot-args 小节设置 layout ID 来完成音频配置，因此也建议从 `Add` 小节中删除 `PciRoot(0x0)/Pci(0x1b,0x0)`。在其他平台上这一节还用于设置 iGPU，但在 Penryn 上这由[另一篇指南](https://dortania.github.io/OpenCore-Post-Install/gpu-patching/legacy-intel/)介绍。

### 删除（Delete）

从映射中移除设备属性，对我们来说可以忽略

## Kernel

![](../images/config/config-legacy/penryn-kernel.png)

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
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D` 则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | 10.12 及更旧版本不需要 |
| PowerTimeoutKernelPanic | YES | 10.14 及更旧版本不需要 |
| XhciPortLimit | YES | 运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: NO
  * Penryn 上不存在 CFG-Lock，因此不需要此 Quirk
* **AppleXcpmCfgLock**: NO
  * Penryn 上不存在 CFG-Lock，因此不需要此 Quirk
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
| **agdpmod=pikera** | 用于禁用部分 Navi GPU（RX 5000 和 6000 系列）的主板 ID 检查，不添加此参数会黑屏。**没有 Navi 显卡请不要使用**（例如 Polaris 和 Vega 显卡不应使用） |
| **-radcodec** | 用于让官方不支持的 AMD GPU（经伪装后）使用硬件视频编码器 |
| **radpg=15** | 用于禁用部分电源门控模式，有助于正确初始化基于 AMD Cape Verde 的 GPU |
| **unfairgva=1** | 用于修复受支持的 AMD GPU 上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 中为 Maxwell 和 Pascal 显卡启用 NVIDIA Web 驱动 |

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

::: tip 信息

强制重写 NVRAM 变量。注意 `Add` **不会覆盖** NVRAM 中已存在的值，所以像 `boot-args` 这样的值应保持不动。对于我们会修改以下内容：

| Quirk | 启用 |
| :--- | :--- |
| WriteFlash | YES |

:::

::: details 更多深入信息

* **LegacySchema**
  * 用于指定 NVRAM 变量，需与 `OpenVariableRuntimeDxe.efi` 配合使用。仅对没有原生 NVRAM 的系统需要

* **WriteFlash**: YES
  * 为所有添加的变量启用写入闪存。

:::

## PlatformInfo

![PlatformInfo](../images/config/config.plist/ivy-bridge/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Penryn 示例中，我们选择 iMac10,1 的 SMBIOS——这是为兼容性而有意为之。旧硬件主要使用 4 种 SMBIOS：

| SMBIOS | 硬件 | OS 支持 |
| :--- | :--- | :--- |
| iMac4,1 | Yonah SMBIOS（32 位） | 10.4 到 10.6.8 |
| iMac7,1 | Conroe SMBIOS（64 位，SSE3） | 10.4 到 10.11.6 |
| iMac10,1 | Penryn SMBIOS（64 位，SSE4） | 10.6 到 10.13.6 |
| MacPro6,1 | Mojave 及更新版本的 SMBIOS | 10.9 至最新版本 |

* 如果你日后打算运行 macOS 10.14 Mojave 或更新版本，MacPro6,1 将是推荐的 SMBIOS。但请注意，你需要 [telemetrap.kext](https://forums.macrumors.com/threads/mp3-1-others-sse-4-2-emulation-to-enable-amd-metal-driver.2206682/page-4?post=28447707#post-28447707) 来解决安装问题

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 选择 SMBIOS。输出大致如下：

```sh
  #######################################################
 #               iMac10,1 SMBIOS Info                  #
#######################################################

Type:         iMac10,1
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

![](../images/config/config-legacy/uefi-sandy-desktop.png)

**ConnectDrivers**: YES

* 强制加载 .efi 驱动，改为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都会自行连接，例如某些文件系统驱动可能不会加载。

### Drivers

在此添加你的 .efi 驱动。

这里只应存在以下驱动：

* HfsPlusLegacy.efi
* OpenRuntime.efi
* OpenUsbKbDxe.efi（如果你的固件不支持 UEFI）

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

::: tip 信息

与 boot.efi 键盘直通相关，用于 FileVault 和快捷键支持；除以下项目外，这里全部保持默认：

| Quirk | 值 | 备注 |
| :--- | :--- | :--- |
| KeySupport | NO | 如果你的 BIOS 支持 UEFI 则启用 |

:::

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
| IgnoreInvalidFlexRatio | NO | 如果你的 BIOS 是 UEFI BIOS，请启用此项 |
| UnblockFsConnect | NO | 主要 HP 主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**: NO
  * 用于在 BIOS 中无法禁用 MSR_FLEX_RATIO (0x194) 时使用，所有 Skylake 之前的系统都需要
  * 仅与 UEFI BIOS 相关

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

## Intel BIOS 设置

* 注意：这些选项中的大部分可能并不存在于你的固件中，我们建议尽可能匹配，但如果 BIOS 中缺少很多选项也不必过于担心

### 禁用

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果 `DisableIoMapper` 设为 YES 则可开启）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭，开启时常见的 GPU 错误/卡死如 `gIO` 都会出现**）
* Intel SGX
* Intel Platform Trust

### 启用

* VT-x
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（部分主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated(iGPU Memory): 32MB 或更高
* SATA Mode: AHCI

# 完成这些之后，我们还需要额外修改几个值。请前往 [Apple Secure Boot 页面](../config.plist/security.md)

