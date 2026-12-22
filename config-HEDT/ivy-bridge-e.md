# Sandy Bridge-E 与 Ivy Bridge-E

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.9, Mavericks |
| 最后支持的系统 | macOS 12 Monterey |
| 注意 | 关于 Ventura 的信息，请参见 [macOS 13 Ventura](../extras/ventura.md#dropped-cpu-support) |

## 起点

制作 config.plist 看起来可能很难，其实不然。它只是需要花点时间，而本指南会告诉你如何配置每一项，不会把你晾在一边。这也意味着，如果你遇到问题，请回头检查你的配置设置，确认它们是正确的。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须定义**，OpenCore 没有任何可以回退的默认值，所以**除非明确告知，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **Sample.plist 不能直接照原样使用**，你必须根据你的系统进行配置
* **不要使用配置器（Configurator）**，这些工具很少能正确遵循 OpenCore 的配置，甚至像 Mackie 的那样还会添加 Clover 属性并损坏 plist！

说完这些，再快速回顾一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用的 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方式见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在配置 OpenCore 之前请多读几遍本指南，并确保你已正确配置。请注意，图片不一定总是最新的，所以请阅读图片下方的文字；如果文字没有特别说明，就保持默认值。

:::

## ACPI

![](../images/config/config-legacy/penryn-acpi.png)

### 添加（Add）

::: tip 信息

这里是你为系统添加 SSDT 的地方，这些 SSDT 对于**引导 macOS** 非常重要，并且用途广泛，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的系统，**它甚至是启动所必需的**。制作 SSDT 的指南见这里：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来找回 Clover 曾提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-UNC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 所有 Big Sur 用户都需要它，以确保 UNC 设备兼容，详见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

请注意，你**不应该**把你生成的 `DSDT.aml` 添加到这里，它已经在你的固件中了。因此如果存在对应条目，请在你的 `config.plist` 中以及 EFI/OC/ACPI 目录下将其移除。

对于那些希望深入了解如何转储 DSDT、如何制作这些 SSDT 以及如何编译它们的人，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译好的 SSDT 扩展名为 **.aml**（Assembled），放入 `EFI/OC/ACPI` 文件夹，并且**必须**在你的配置中的 `ACPI -> Add` 下也进行指定。

:::

### 删除（Delete）

此项会阻止某些 ACPI 表加载，对我们来说可以忽略。

### 补丁（Patch）

这一节允许我们通过 OpenCore 动态修改 ACPI 的某些部分（DSDT、SSDT 等）。对我们来说，补丁由 SSDT 负责处理。这是更干净的解决方案，因为它能让我们用 OpenCore 启动 Windows 和其他操作系统

### Quirks

与 ACPI 相关的设置，这里全部保持默认值，因为这些 Quirks 我们用不上。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

本节专门用于配置与 boot.efi 补丁相关的 Quirks，由 OpenRuntime（AptioMemoryFix.efi 的替代者）完成

### MmioWhitelist

这一节允许把通常会被忽略的内存空间透传（passthrough）给 macOS，与 `DevirtualiseMmio` 搭配使用时很有用

### Quirks

::: tip 信息
与 boot.efi 补丁和固件修复相关的设置，对我们来说保持默认值即可
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 信息。如果你的日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，就可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复 SetVirtualAddresses 对虚拟地址的调用，技嘉主板需要它来解决启动早期的内核崩溃

:::

<a id="deviceproperties"></a>

## DeviceProperties（设备属性）

![DeviceProperties](../images/config/config-universal/DP-no-igpu.png)

### 添加（Add）

通过映射（map）设置设备属性。

默认情况下，Sample.plist 中这一节是为音频设置的，而我们将通过在 boot-args 部分设置 layout ID 来配置音频，因此也建议从 `Add` 部分中移除 `PciRoot(0x0)/Pci(0x1b,0x0)`。

::: tip PciRoot(0x0)/Pci(0x1,0x1)/Pci(0x0,0x0)

这一项涉及在许多 Intel 和 Supermicro 服务器主板以及部分 Intel 服务器 PCIe 网卡上搭载的 Intel I350 控制器。我们在这里要做的是骗过 Apple 的 I210 驱动，让它支持我们的 I350 网卡：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `33150000` |

* **注意**：如果你的主板没有板载 I350 网卡，就没有理由添加这一项。
* **注意 2**：如果你在 AppleIntelI210Ethernet kext 上遇到内核崩溃，或者并非所有网卡都能显示出来，你可能需要为每个网卡编辑或添加额外的 PciRoot 属性。

:::

### 删除（Delete）

从映射中移除设备属性，对我们来说可以忽略此项

## 内核（Kernel）

![](../images/config/config-universal/kernel-legacy-HEDT.png)

### 添加（Add）

这里指定要加载哪些 kext、加载的具体顺序，以及每个 kext 面向哪种架构。默认情况下，我们建议保留 ProperTree 所生成的内容，不过对于 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要记住的最主要一点是：

* 加载顺序
  * 记住任何插件都应该在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R**，按正确顺序添加所有 kext，而无需手动逐个输入。

* **Arch**
  * 此 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * 真正的可执行文件藏在 kext 内部的路径，你可以右键点击并选择 `Show Package Contents`（显示包内容）来查看 kext 中的路径。通常它们是 `Contents/MacOS/Kext`，但有些 kext 会藏在 `Plugin` 文件夹下。请注意，仅含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 将被注入的最低内核版本，可能的值见下表
  * 例如 OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 该 kext 将被注入的最高内核版本，可能的值见下表
  * 例如 OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * kext 内隐藏的 `info.plist` 的路径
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

### 仿真（Emulate）

用于伪造不受支持的 CPU，好在 Sandy Bridge-E 和 Ivy Bridge-E 都得到官方支持，因此无需打补丁。

### 强制（Force）

用于从系统卷加载 kext，仅与较旧的操作系统有关，因为这些系统中某些 kext 不在缓存里（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 补丁（Patch）

同时为内核和 kext 打补丁。

### Quirks

::: tip 信息

与内核相关的设置，对我们来说需要修改以下项目：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 如果你的主板没有 USB 3.0，可以禁用<br/>运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：YES
  * 仅在无法于 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：运行 10.10 或更早系统时，Broadwell 及更早平台需要此项
* **AppleXcpmCfgLock**：NO
  * 仅在无法于 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **AppleXcpmExtraMsrs**：YES
  * 为 Pentium 和许多 Xeon 等不受支持的 CPU 禁用所需的多个 MSR 访问。Broadwell-E 及更低平台需要
* **CustomSMBIOSGuid**：NO
  * 为设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 补丁。通常与戴尔笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式时启用此 Quirk，也可能禁止向“非 Apple”操作系统注入 SMBIOS，但我们并不推荐这种做法，因为会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**：YES
  * 在无法于 BIOS 中禁用 VT-D 或需要为其他操作系统保留 VT-D 时用于绕过它；相比 `dart=0` 是更好的替代方案，因为这样在 Catalina 上可以保持 SIP 开启
* **DisableIoMapperMapping**：NO
  * 当启用 VT-D、安装了超过 16GB 内存，并且遇到 Wi-Fi/以太网/Thunderbolt 问题时需要。此 Quirk 需要一份移除了 Reserved Memory Regions 的[已打补丁的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 kext 无需 `keepsyms=1` 也能获得更可靠的性能
* **DisableRtcChecksum**：NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后出现 BIOS 重置或被送入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 网卡而遇到接力（Continuity）问题的用户有帮助
* **IncreasePciBarSize**：NO
  * 将 IOPCIFamily 中的 32 位 PCI BAR 大小从 1GB 增加到 4GB，而在 BIOS 中启用 Above4GDecoding 是更干净、更安全的做法。某些 X99 主板可能需要此项；如果你需要它，通常会在 IOPCIFamily 上遇到内核崩溃。注意 Mojave 及更新版本不应需要此项
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 lapic 中断引发的内核崩溃，HP 系统通常需要。Clover 中的等效选项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 中 64 位 CPU 对 SSSE3 的需求，主要与 64 位 Pentium 4 CPU（例如 Prescott）相关
* **PanicNoKextDump**：YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中 Apple 驱动因电源状态变化导致的内核崩溃，最典型的是数字音频。
* **SetApfsTrimTimeout**：`-1`
  * 设置 SSD 上 APFS 文件系统的 trim 超时（单位：微秒），仅适用于 macOS 10.14 及更新版本且有问题的 SSD。
* **XhciPortLimit**：YES
  * 这实际上是 15 端口限制补丁，不要指望它，因为它并非修复 USB 问题的可靠方案。请尽可能创建 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法正常起作用。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成映射，要么[从 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

原因是 UsbInjectAll 在未经适当调校的情况下重新实现了 macOS 的内置功能。更干净的做法是只用一个仅含 plist 的 kext 描述你的端口，这样不会浪费运行时内存等资源

:::

### 方案（Scheme）

与旧版启动（例如 10.4-10.6）相关的设置，大多数人可以跳过；如果你打算启动旧版操作系统，请参见下文：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于忽略 kernelcache 的校验和，转而使用可用的最新缓存。在 10.6 中有助于提升许多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核的架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要引导需要 32 位内核的旧版操作系统（例如 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自动决定。支持的取值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU 必须使用它（或缺少 SSSE3 的 CPU）
      * `x86_64` 仍然是 32 位内核空间，但会在 10.4/5 中确保 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们建议使用 `Auto` 以获得最佳支持

:::

## 杂项（Misc）

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和各类工具。隐藏辅助条目可能会提升多磁盘系统的启动性能。你可以在启动选择器处按空格键显示这些条目

:::

### 调试（Debug）

::: tip 信息

有助于调试 OpenCore 启动问题（我们会修改除 `DisplayDelay` 之外的所有项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志记录，便于调试。注意仅 10.15.4 及更新版本支持
* **ApplePanic**：YES
  * 尝试将内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决启动早期问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **SysReport**：NO
  * 有助于调试，例如转储 ACPI 表
  * 注意此项仅限 OpenCore 的 DEBUG 版本
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本

这些数值基于 [OpenCore 调试](../troubleshooting/debug.md) 中计算出的结果

:::

### 安全（Security）

::: tip 信息

安全设置基本不言自明，**不要跳过**。我们将修改以下项目：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你 SMBIOS 对应的正确值。下一页会更详细地介绍此设置。 |
| Vault | Optional | 这是一个单词值，并不是说可以省略此项。如果不设为 Optional，你会后悔的；注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在启动选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于获取个性化的安全启动标识符，目前由于 macOS 安装程序中的 bug，此 Quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用已验证重启，重启时无需输入密码。可视为安全风险，因此为可选项
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **Vault**：`Optional`
  * 我们不会涉及 vault 机制，因此可以忽略，**设为 Secure 时你将无法启动**
  * 这是一个单词值，并不是说可以省略此项。如果不设为 `Optional`，你会后悔的；注意它区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用驱动器，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)一节。**设为默认值时将无法从 USB 设备启动**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)一节。
  * 注意：用户可能会发现，在已安装好的系统上升级 OpenCore 会导致启动早期失败。要解决此问题，请参见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### 序列（Serial）

用于串口调试（全部保持默认值）。

### 工具（Tools）

用于运行 OC 调试工具，例如 shell；ProperTree 的快照功能会为你添加这些条目。

### 条目（Entries）

用于指定 OpenCore 无法自动发现的不规则启动路径。

这里不会介绍，更多信息请参见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的 UI 缩放，默认值对我们来说即可用。详见深入信息部分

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
  * 需与 RTCMemoryFixup 配合使用，详情见此处：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），在启动过程中滚动显示所有后台文字，而不是显示 Apple 标志和进度条。对任何黑苹果玩家来说都极其有用，因为它能让你窥探启动过程内部，帮助你定位问题、排查有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃后立即重启。这样你就能*有希望*获得一些有用信息，顺着线索越过问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉操作系统在内核崩溃时也打印符号表。这能对内核崩溃本身的成因提供更多有价值的线索。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请参见[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs) 来确定适合你系统的 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **agdpmod=pikera** | 用于在部分 Navi GPU（RX 5000 和 6000 系列）上禁用 board ID 检查，不加此项会黑屏。**如果你没有 Navi 显卡，请不要使用**（即 Polaris 和 Vega 显卡不应使用） |
| **-radcodec** | 允许官方不支持的 AMD GPU（已伪装）使用硬件视频编码器 |
| **radpg=15** | 用于禁用某些电源门控模式，有助于正确初始化基于 AMD Cape Verde 的 GPU |
| **unfairgva=1** | 用于修复受支持的 AMD GPU 上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 中为 Maxwell 和 Pascal 显卡启用 NVIDIA 的 Web Drivers |

* **csr-active-config**：`00000000`
  * '系统完整性保护'（SIP）的设置。通常建议通过恢复分区中的 `csrutil` 来修改它。
  * csr-active-config 默认设置为 `00000000`，即启用系统完整性保护。你可以选择多种不同的取值，但总体而言，为了获得最佳安全性，我们建议保持启用。更多信息见我们的故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包安装并打乱启动顺序；这很重要，因为这些固件更新（原本是为 Mac 准备的）无法正常工作。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要此项，格式为 `lang-COUNTRY:keyboard`，建议留空，不过你也可以自行指定（**Sample 配置中的默认值为俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为 String 类型，这样就能直接输入 `en-US:0`，而不必转换成十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空变量（例如 `<>`），这样首次启动时会强制弹出语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

::: tip 信息

强制重写 NVRAM 变量，请注意 `Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这类值应当保持不动。对我们来说，我们将修改以下项目：

| Quirk | 启用 |
| :--- | :--- |
| WriteFlash | YES |

:::

::: details 更多深入信息

* **LegacySchema**
  * 用于指定 NVRAM 变量，需与 `OpenVariableRuntimeDxe.efi` 配合使用。仅原生 NVRAM 不可用的系统才需要

* **WriteFlash**：YES
  * 为所有添加的变量启用写入闪存。

:::

## 平台信息（PlatformInfo）

![PlatformInfo](../images/config/config-universal/iMacPro-smbios.png)

::: tip 信息

为设置 SMBIOS 信息，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Ivy Bridge-E 示例中，我们选择 MacPro6,1 SMBIOS。

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 选择 SMBIOS。它将给出类似下面的输出：

```sh
  #######################################################
 #               MacPro6,1 SMBIOS Info                 #
#######################################################

Type:         MacPro6,1
Serial:       C02YX0TZHX87
Board Serial: C029269024NJG36CB
SmUUID:       DEA17B2D-2F9F-4955-B266-A74C47678AD3
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

Generic -> ROM 可以设为 Apple ROM（从真实 Mac 转储得到）、你的网卡 MAC 地址，或任意随机 MAC 地址（可以只是 6 个随机字节，本指南将使用 `11223300 0000`）。安装完成后请参照 [修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何找到你真实的 MAC 地址。

**提醒：你需要使用一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入你的序列号时，应该得到类似“Unable to check coverage for this serial number.”的提示。**

**Automatic**：YES

* 基于 Generic 小节（而不是 DataHub、NVRAM 和 SMBIOS 小节）生成 PlatformInfo

:::

### Generic（通用）

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不在 Windows 磁盘首位的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值以避免 Big Sur 及以上系统中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 以自动检测类型，不过如有需要可以覆盖此值。可能的值请参见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 将厂商字段替换为 Acidanthera；在多数情况下，以 Apple 作为厂商并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为板载焊接，纯属外观设置，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换原有表；对于需要 `CustomSMBIOSGuid` Quirk 的戴尔笔记本请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 的同时设为 `Custom`，也可能禁止向“非 Apple”操作系统注入 SMBIOS，但我们并不推荐这种做法，因为会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-iv-uefi.png)

**ConnectDrivers**：YES

* 强制连接 .efi 驱动，改为 NO 则会自动连接添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都能自行连接。例如，某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在这里添加你的 .efi 驱动。

这里应该只有以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用旧式 NVRAM 时对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只从 macOS Big Sur 及更新版本加载 APFS 驱动。如果你要引导 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置此项可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果要引导旧版 macOS，可以跳过此节。

::: tip APFS 版本

如果要修改最低版本，MinVersion 和 MinDate 必须同时设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra（`10.13.6`） | `748077008000000` | `20180621` |
| Mojave（`10.14.6`） | `945275007000000` | `20190820` |
| Catalina（`10.15.4`） | `1412101001000000` | `20200306` |
| 不限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置相关，对我们来说忽略即可（保持默认值）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 和 Audio 部分的进一步用法，请见安装后页面：[添加 GUI 和开机提示音](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

与 boot.efi 键盘直通（用于 FileVault 和快捷键支持）相关，这里全部保持默认值，因为这些 Quirks 我们用不上。详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### 输出（Output）

与 OpenCore 的显示输出相关，这里全部保持默认值，因为这些 Quirks 我们用不上。

::: details 更多深入信息

| 输出项 | 值 | 备注 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1x 缩放，适用于普通显示器<br/>`2` 为 2x 缩放，适用于 HiDPI 显示器 |

:::

### 协议覆盖（ProtocolOverrides）

主要与虚拟机、旧款 Mac 以及 FileVault 用户相关。详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，对我们来说需要修改以下项目：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| UnblockFsConnect | NO | 主要供 HP 主板使用 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**：YES
  * 用于解决 BIOS 中无法禁用 MSR_FLEX_RATIO（0x194）的情况，所有 Skylake 之前的系统都需要

* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，适用于那些在禁用 Secure Boot 后仍无法加载第三方固件驱动的有 bug 固件。
  * 如果你使用的是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要它，并且建议在所有系统上启用，以确保更新能正确安装、启动磁盘（Startup Disk）控制面板正常工作等。

* **UnblockFsConnect**：NO
  * 某些固件会以 By Driver 模式打开分区句柄从而阻止其访问，导致文件系统协议无法安装。主要与 HP 系统在未列出任何驱动器时相关

:::

### 保留内存（ReservedMemory）

用于把某些内存区域保留起来不让操作系统使用，主要与 Sandy Bridge 核显或内存有故障的系统相关。本指南不涉及此 Quirk 的使用

## 清理收尾

现在你可以保存，并将其放到你的 EFI 下的 EFI/OC 中。

如果你遇到启动问题，请务必先阅读[故障排查小节](../troubleshooting/troubleshooting.md)；如果仍有疑问，我们还有很多资源可供你使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

## Intel BIOS 设置

* 注意：这些选项大多可能不在你的固件中，我们建议尽可能对应设置，但如果 BIOS 中没有很多选项也不必过于担心

### 禁用（Disable）

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果把 `DisableIoMapper` 设为 YES，则可以启用）
* Compatibility Support Module（CSM）（**多数情况下必须关闭，启用此选项时常见 `gIO` 之类的 GPU 错误/卡顿**）
* Thunderbolt（首次安装时建议禁用，因为配置不当的 Thunderbolt 可能引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭；如果你找不到该选项，请启用 Kernel -> Quirks 下的 `AppleXcpmCfgLock`。在启用 CFG-Lock 的情况下你的黑苹果将无法启动**）
  * 对于 10.10 及更早版本，你还需要同时启用 AppleCpuPmCfgLock

### 启用（Enable）

* VT-x
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type：Windows 8.1/10 UEFI Mode（某些主板可能需要选择 "Other OS"）
* SATA Mode：AHCI

# 到这里完成后，我们还需要编辑几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
