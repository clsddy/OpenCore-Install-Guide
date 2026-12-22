# 台式机 Kaby Lake

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | macOS 10.12, Sierra |

## 起点

制作 config.plist 看起来可能很难，其实并非如此。它只是需要一些时间，而本指南会告诉你如何配置所有内容，不会让你无从下手。这也意味着，如果你遇到问题，请检查你的配置设置以确保它们正确。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须定义**，OpenCore 不会回退到任何默认值，所以**除非明确说明，否则不要删除任何小节**。如果本指南没有提到某个选项，请保持默认值。
* **Sample.plist 不能直接按原样使用**，你必须根据你的系统进行配置
* **不要使用 Configurator 类工具**，这些工具很少会尊重 OpenCore 的配置方式，甚至像 Mackie's 这样的工具还会添加 Clover 属性并损坏 plist！

好了，说了这么多，快速回顾一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用的 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请把本指南多读几遍，并确保你设置正确。请注意，截图不一定总是最新的，因此请阅读图片下方的文字；如果文字中没有提到，则保持默认值。

:::

## ACPI

![ACPI](../images/config/config-universal/aptio-v-acpi.png)

### Add

::: tip 信息

这里是你为系统添加 SSDT 的地方，这些 SSDT 对**引导 macOS** 非常重要，并且有很多用途，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等等。而在我们的系统上，**它甚至是启动所必需的**。制作方法见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来恢复 Clover 原先提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 允许在 Haswell 及更新平台上使用原生 CPU 电源管理，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

请注意，你**不应**在此处添加自己生成的 `DSDT.aml`，它已经存在于你的固件中。因此如果存在，请从 `config.plist` 和 EFI/OC/ACPI 中移除它的条目。

对于想深入了解如何转储 DSDT、如何制作和编译这些 SSDT 的用户，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 扩展名为 **.aml**（Assembled，已汇编），会放入 `EFI/OC/ACPI` 文件夹，并且也**必须**在配置中的 `ACPI -> Add` 下指定。

:::

### Delete

此选项用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### Patch

此小节允许我们通过 OpenCore 动态修改 ACPI 的某些部分（DSDT、SSDT 等）。对我们来说，补丁由 SSDT 处理。这是更干净的方案，因为它能让我们用 OpenCore 启动 Windows 和其他操作系统

### Quirks

与 ACPI 相关的设置，这里全部保持默认，因为我们用不到这些 Quirks。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

本节专门用于设置与使用 OpenRuntime（AptioMemoryFix.efi 的替代品）修补 boot.efi 相关的 Quirks

### MmioWhitelist

此小节允许将通常被忽略的内存空间直通给 macOS，与 `DevirtualiseMmio` 配合使用时很有用

### Quirks

::: tip 信息
与 boot.efi 修补和固件修复相关的设置，对我们来说保持默认
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制等。
* **EnableSafeModeSlide**：YES
  * 启用在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：YES
  * 需要用来移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过此 Quirk 的必要性由调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息决定。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，就可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用，Gigabyte 主板需要它来解决早期内核崩溃（kernel panic）。

:::

## DeviceProperties

![DeviceProperties](../images/config/config.plist/kaby-lake/DeviceProperties.png)

### Add

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

本节根据 WhateverGreen 的[帧缓冲修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md)进行设置，用于设置重要的 iGPU 属性。

config.plist 中原本没有这一节，因此你需要手动创建它。

`AAPL,ig-platform-id` 是 macOS 用来决定 iGPU 驱动如何与我们的系统交互的值，可供选择的两个值如下：

| AAPL,ig-platform-id | 说明 |
| :--- | :--- |
| **`00001259`** | 当台式机 iGPU 用于驱动显示器时使用 |
| **`03001259`** | 当台式机 iGPU 仅用于计算任务、不驱动显示器时使用 |

我们还会添加另外 2 个属性：`framebuffer-patch-enable` 和 `framebuffer-stolenmem`。前者启用通过 WhateverGreen.kext 进行修补，后者将最小 stolen memory 设置为 19MB。通常并不需要这样做，因为可以在 BIOS 中配置（建议 64MB），但在 BIOS 中无法设置时则需要。

* **注意**：无头帧缓冲（Headless，即由 dGPU 负责显示输出）不需要 `framebuffer-patch-enable` 和 `framebuffer-stolenmem`

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| AAPL,ig-platform-id | Data | `00001259` |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |

（这是没有独立显卡、且 BIOS 中没有 iGPU 显存选项的台式机 HD 630 的示例）

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于应用 AppleALC 音频注入，你需要自行研究你的主板使用哪个音频编解码器（codec），并与 AppleALC 的 layout 相匹配。[AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 你完全可以删除这个属性，因为我们目前用不到它

对我们来说，我们会改用启动参数 `alcid=xxx` 来实现。`alcid` 会覆盖所有其他 layout-id。更多信息请参阅[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### Delete

从映射表中移除设备属性，对我们来说可以忽略

趣味小知识：字节序之所以是反的，是因为大多数现代处理器都是[小端序（Little Endian）](https://en.wikipedia.org/wiki/Endianness)

## Kernel

![Kernel](../images/config/config-universal/kernel-modern-XCPM.png)

### Add

这里我们指定要加载哪些 kext、加载的具体顺序，以及每个 kext 面向的架构。默认情况下，我们建议保留 ProperTree 所做的设置；不过对于 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要牢记的主要一点是：

* 加载顺序
  * 记住，任何插件都应该在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以运行 **Cmd/Ctrl + Shift + R** 按正确顺序添加所有 kext，而无需手动逐个输入。

* **Arch**
  * 此 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * kext 内部隐藏的可执行文件路径，右键点击并选择 `Show Package Contents` 即可查看你的 kext 具有什么路径。通常为 `Contents/MacOS/Kext`，但有些 kext 的插件隐藏在 `Plugin` 文件夹下。请注意，仅包含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 将被注入的最低内核版本，可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 该 kext 将被注入的最高内核版本，可能的值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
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
| 10.8 | 12.00.0 | 12.99.99 |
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

用于伪造不受支持的 CPU（如 Pentium 和 Celeron）

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### Force

用于从系统卷加载 kext，仅与某些 kext 不在缓存中的旧版操作系统相关（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### Block

阻止某些 kext 加载。与我们无关。

### Patch

同时修补内核和 kext。

### Quirks

::: tip 信息

与内核相关的设置，我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleXcpmCfgLock | YES | 如果在 BIOS 中已禁用 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果在 BIOS 中已禁用 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 如果运行 macOS 11.3+ 请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更早版本时需要此项
* **AppleXcpmCfgLock**：YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 对设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常与 Dell 笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式下启用此 Quirk 也可能禁用向“非 Apple”操作系统注入 SMBIOS，但我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**：YES
  * 当无法在 BIOS 中禁用 VT-D，或其他操作系统需要 VT-D 时用来绕过它，比 `dart=0` 好得多，因为 Catalina 中可以保持 SIP 开启
* **DisableIoMapperMapping**：NO
  * 如果在启用 VT-D 且安装内存超过 16GB 时遇到 Wi-Fi/以太网/Thunderbolt 问题，则需要此项。此 Quirk 需要一份移除了 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 kext 在不用 `keepsyms=1` 的情况下也能更可靠地运行
* **DisableRtcChecksum**：NO
  * 防止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后出现 BIOS 重置或被送入安全模式的用户
* **ExtendBTFeatureFlags**：NO
  * 对使用非 Apple/非 Fenvi 网卡遇到连续互通（Continuity）问题的用户有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 lapic 中断时的内核崩溃（kernel panic），通常 HP 系统需要。Clover 中的等效项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 中 64 位 CPU 对 SSSE3 的要求，主要与 64 位 Pentium 4 CPU（例如 Prescott）相关
* **PanicNoKextDump**：YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 帮助修复 macOS Catalina 中 Apple 驱动因电源状态变化导致的内核崩溃，最典型的是数字音频相关问题。
* **SetApfsTrimTimeout**：`-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时（微秒），仅适用于 macOS 10.14 及更高版本中遇到问题的 SSD。
* **XhciPortLimit**：YES
  * 这实际上是解除 15 个端口限制的补丁，不要依赖它，因为它并不是修复 USB 问题的可靠方案。尽可能创建一个 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成映射，要么[从 Windows 进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

:::

### Scheme

与旧版系统启动（如 10.4-10.6）相关的设置，大多数人可以跳过；如果你打算引导旧版操作系统，可以看下面的内容：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于在使用 kernelcache 时忽略校验和，转而选择可用的最新缓存。在 10.6 中有助于提升许多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核的架构类型，可在 `Auto`、`i386`（32 位）和 `x86_64`（64 位）之间选择。
  * 如果你要引导需要 32 位内核的旧版系统（如 10.4 和 10.5），建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的取值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU 必须使用它（或缺少 SSSE3 的 CPU）
      * `x86_64` 仍然拥有 32 位内核空间，但会在 10.4/10.5 中确保 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们建议使用 `Auto` 以获得最佳支持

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
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和工具。在多磁盘系统上，隐藏辅助条目可能会提升启动性能。你可以在选择器中按空格键显示这些条目

:::

### Debug

::: tip 信息

有助于调试 OpenCore 启动问题（除了 `DisplayDelay` 之外，我们会修改*所有*选项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志记录，对调试很有用。注意仅支持 10.15.4 及更高版本
* **ApplePanic**：YES
  * 尝试将内核崩溃（kernel panic）记录到磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 DEBUG 版的 OpenCore
* **SysReport**：NO
  * 有助于调试，例如转储 ACPI 表
  * 注意这仅限于 OpenCore 的 DEBUG 版本
* **Target**：`67`
  * 显示更多调试信息，需要 DEBUG 版的 OpenCore

这些值是根据 [OpenCore 调试](../troubleshooting/debug.md) 中计算得出的

:::

### Security

::: tip 信息

安全性部分不言自明，**不要跳过**。我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你的 SMBIOS 对应的正确值。下一页会更详细地介绍此设置。 |
| Vault | Optional | 这是一个字面值，并不是说可以省略此项设置。如果不设为 Optional 你会后悔的，注意它是区分大小写的 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许使用 `CTRL+Enter` 和 `CTRL+Index` 在选择器中设置默认启动设备
* **ApECID**：0
  * 用于生成个性化的安全启动标识符，目前由于 macOS 安装程序的一个 bug，此 Quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用经过认证的重启，这样重启时无需输入密码。可能被视为安全风险，因此是可选的
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外的保护层，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载经过签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 DEBUG 版的 OpenCore
* **Vault**：`Optional`
  * 我们不会涉及 Vault 功能，可以忽略，**设为 Secure 时你将无法启动**
  * 这是一个字面值，并不是说可以省略此项设置。如果不设为 `Optional` 你会后悔的，注意它区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用的驱动器，更多详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)章节。**保持默认值将无法启动 USB 设备**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，更多详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)章节。
  * 注意：用户可能会发现在已安装的系统上升级 OpenCore 会导致早期启动失败。解决方法见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OC 调试工具（如 shell），ProperTree 的快照功能会帮你添加这些项。

### Entries

用于指定 OpenCore 无法自动发现的不规则启动路径。

此处不再赘述，更多信息请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### Add

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的 UI 缩放，默认值对我们来说就够用。更多信息见深入说明部分

:::

::: details 更多深入信息

Booter 路径，主要用于修改 UI

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black（黑色）
  * `BFBFBF00`：Light Gray（浅灰）

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要对使用 RTCMemoryFixup 的用户有用

:::

::: details 更多深入信息

* **rtc-blacklist**：<>
  * 与 RTCMemoryFixup 配合使用，更多信息请见：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略此小节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），它会在启动时显示滚屏的所有幕后文本，而不是 Apple 标志和进度条。对任何黑苹果玩家来说都极其宝贵，因为它能让你深入了解启动过程，并帮助你找出问题所在、有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃时自动重启。这样你就*有望*获得一些有用的信息，并顺着线索找出问题所在。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉操作系统在内核崩溃时同时打印符号。这可以让你对导致崩溃的原因有更深入的了解。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请参阅[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs)来确定适合你系统的 layout。更多信息请参阅[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **显卡专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **agdpmod=pikera** | 用于在某些 Navi 显卡（RX 5000 和 6000 系列）上禁用板卡 ID 检查，没有它会出现黑屏。**如果没有 Navi 显卡请不要使用**（即 Polaris 和 Vega 显卡不应使用） |
| **-radcodec** | 用于允许官方不支持的 AMD 显卡（伪造后）使用硬件视频编码器 |
| **radpg=15** | 用于禁用某些电源门控模式，有助于正确初始化基于 AMD Cape Verde 的显卡 |
| **unfairgva=1** | 用于修复受支持的 AMD 显卡上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 中为 Maxwell 和 Pascal 显卡启用 NVIDIA Web 驱动 |
| **-wegnoegpu** | 用于禁用除 Intel 核显之外的所有其他 GPU，适合那些想在较新版本 macOS 上运行而不受 dGPU 支持限制的用户 |

* **csr-active-config**：`00000000`
  * 用于设置“系统完整性保护”（SIP）。一般建议通过恢复分区用 `csrutil` 修改。
  * csr-active-config 默认值为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总体而言，为了最佳安全性，我们建议保持启用。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包安装并破坏启动顺序；这很重要，因为这些（为 Mac 设计的）固件更新不会起作用。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要此项，格式为 `lang-COUNTRY:keyboard`，建议留空，不过你也可以自行指定（**Sample 配置中的默认值是俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为字符串类型，这样就能直接输入 `en-US:0`，而无需转换为十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空变量（例如 `<>`），这样在首次启动时会强制出现语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### Delete

::: tip 信息

强制重写 NVRAM 变量，请注意 `Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这样的值应保持不动。我们将修改以下内容：

| Quirk | 启用 |
| :--- | :--- |
| WriteFlash | YES |

:::

::: details 更多深入信息

* **LegacySchema**
  * 用于指定 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：YES
  * 为所有添加的变量启用写入闪存。

:::

## PlatformInfo

![PlatformInfo](../images/config/config.plist/kaby-lake/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Kaby Lake 示例中，我们选择 iMac18,1 SMBIOS——这是出于兼容性考虑有意为之。Kaby Lake 主要使用两种 SMBIOS：

| SMBIOS | 硬件 |
| :--- | :--- |
| iMac18,1 | 用于使用 iGPU 显示输出的电脑 |
| iMac18,3 | 用于使用 dGPU 显示输出、iGPU 仅用于计算任务的电脑 |

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 选出 SMBIOS。这会得到类似下面的输出：

```sh
  #######################################################
 #               iMac18,1 SMBIOS Info                  #
#######################################################

Type:         iMac18,1
Serial:       C02Z2CZ5H7JY
Board Serial: C02928701GUH69FFB
SmUUID:       AA043F8D-33B6-4A1A-94F7-46972AAD0607
```

`Type` 部分会被复制到 Generic -> SystemProductName。

`Serial` 部分会被复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分会被复制到 Generic -> MLB。

`SmUUID` 部分会被复制到 Generic -> SystemUUID。

我们将 Generic -> ROM 设置为 Apple ROM（从真机 Mac 导出）、你的网卡 MAC 地址，或任意随机 MAC 地址（可以只是 6 个随机字节，本指南使用 `11223300 0000`。安装完成后请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何查找你真实的 MAC 地址）

**提醒：你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入序列号时，你应该会看到类似 “Unable to check coverage for this serial number.” 的提示。**

**Automatic**：YES

* 根据 Generic 部分而不是 DataHub、NVRAM 和 SMBIOS 部分生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不在 Windows 磁盘首位的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设置为最大值，以避免 Big Sur+ 中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 表示自动检测类型，不过如有需要也可以覆盖此值。可能的取值请参阅 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 将厂商字段替换为 Acidanthera，在大多数情况下使用 Apple 作为厂商并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为焊接式，纯属外观性设置，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换这些表，对于需要 CustomSMBIOSGuid Quirk 的 Dell 笔记本请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 的情况下设置为 `Custom` 也可能禁用向“非 Apple”操作系统注入 SMBIOS，但我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi.png)

**ConnectDrivers**：YES

* 强制加载 .efi 驱动，改为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都会自行连接。例如某些文件系统驱动可能不会加载。

### Drivers

在这里添加你的 .efi 驱动。

此处应只包含以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件在 `OC/Drivers` 目录下的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用传统 NVRAM 时对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只从 macOS Big Sur 及更新版本加载 APFS 驱动。如果你引导的是 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置这项可能会导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果引导较旧版本的 macOS，可以跳过此小节。

::: tip APFS Versions

如果要修改最低版本，MinVersion 和 MinDate 都必须设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关，对我们来说忽略即可（保持默认）。这与 macOS 中的音频支持无关。

* 有关 AudioDxe 和 Audio 小节的更多用法，请参阅安装后页面：[添加 GUI 和启动提示音（Boot-chime）](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与 boot.efi 键盘直通相关，用于 FileVault 和快捷键支持，这里全部保持默认，因为我们用不到这些 Quirks。更多详情请见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的视觉输出相关，这里全部保持默认，因为我们用不到这些 Quirks。

::: details 更多深入信息

| 输出项 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 会根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、老款 Mac 和 FileVault 用户相关。更多详情请见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，建议用于那些即使禁用 Secure Boot 也不允许第三方固件驱动加载的问题固件。
  * 如果运行在 Microsoft Surface 设备上，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要此项，建议在所有系统上启用，以确保更新安装、启动磁盘控制面板正常工作等。

* **UnblockFsConnect**：NO
  * 有些固件通过以 By Driver 模式打开分区句柄来阻止它们，导致文件系统协议无法安装。主要与未列出任何驱动器的 HP 系统相关

:::

### ReservedMemory

用于保留某些内存区域不让操作系统使用，主要与 Sandy Bridge 核显或内存有问题的系统相关。本指南不涉及此 Quirk 的使用

## 收尾清理

现在你可以保存它，并放到 EFI 下的 EFI/OC 中。

如果遇到启动问题，请务必先阅读[故障排查章节](../troubleshooting/troubleshooting.md)，如果问题仍未得到解答，我们还有很多资源可供使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

## Intel BIOS 设置

* 注意：这些选项中的大多数可能在你的固件中并不存在，我们建议尽可能对照设置，但如果你的 BIOS 中没有很多这些选项，也不必过于担心

### 禁用

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果你将 `DisableIoMapper` 设为 YES，则可以启用）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭，启用此项时常见 `gIO` 之类的 GPU 错误/卡顿**）
* Thunderbolt（仅首次安装时，因为 Thunderbolt 如果未正确设置可能引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。启用 CFG-Lock 时你的黑苹果将无法启动**）

### 启用

* VT-x
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择 “Other OS”）
* DVMT Pre-Allocated(iGPU Memory)：64MB 或更高
* SATA Mode：AHCI

# 完成以上步骤后，我们还需要编辑几个额外的值。前往 [Apple Secure Boot 页面](../config.plist/security.md)
