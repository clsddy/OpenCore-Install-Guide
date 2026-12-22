# Haswell-E

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.11, El Capitan |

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

::: warning

在开始设置 OpenCore 之前，请把这页指南多读几遍，确保你已正确完成设置。请注意，截图并不总是最新的，所以请阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-universal/aptio-v-acpi.png)

### Add

::: tip 信息

这里是为你系统添加 SSDT 的地方，这些对于**引导 macOS** 非常重要，有很多用途，例如 [USB 映射（USB maps）](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不支持的 GPU](../extras/spoof.md) 等等。而对于我们的平台来说，**它甚至是启动的必要条件**。制作方法见这里：[**ACPI 入门（Getting started with ACPI）**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 允许 Haswell 及更新平台使用原生 CPU 电源管理，详情参见 [ACPI 入门指南（Getting Started With ACPI Guide）](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情参见 [ACPI 入门指南（Getting Started With ACPI Guide）](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-RTC0-RANGE](https://dortania.github.io/Getting-Started-With-ACPI/)** | 所有 Big Sur 用户都需要，用于确保 RTC 设备兼容，详情参见 [ACPI 入门指南（Getting Started With ACPI Guide）](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-UNC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 所有 Big Sur 用户都需要，用于确保 UNC 设备兼容，详情参见 [ACPI 入门指南（Getting Started With ACPI Guide）](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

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

![Booter](../images/config/config-universal/aptio-iv-booter.png)

这一节专门用于设置与 boot.efi 补丁相关的 Quirks，由 OpenRuntime（AptioMemoryFix.efi 的替代品）来完成。

### MmioWhitelist

这一节允许把通常被忽略的内存空间透传给 macOS，配合 `DevirtualiseMmio` 使用时很有用。

### Quirks

::: tip 信息
与 boot.efi 补丁和固件修复相关的设置，对我们来说保持默认即可
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复日期、时间、NVRAM、电源控制等 UEFI 运行时服务
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：YES
  * 用于解除 CR0 寄存器的写保护。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 提示。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，就可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复 SetVirtualAddresses 对虚拟地址的调用，技嘉主板需要用它来解决启动早期的内核崩溃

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

![Kernel](../images/config/config-HEDT/haswell-e/kernel.png)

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

用于伪造不受支持的 CPU，并在 Haswell-E 和 Broadwell-E 上启用电源管理

* **Haswell E：**

  * Cpuid1Data: `C3060300 00000000 00000000 00000000`
  * Cpuid1Mask: `FFFFFFFF 00000000 00000000 00000000`

:::

::: details 更多深入信息

* **Cpuid1Data**：`C3060300 00000000 00000000 00000000`
  * 伪造的 CPUID 数据
* **Cpuid1Mask**：`FFFFFFFF 00000000 00000000 00000000`
  * 伪造 CPUID 的掩码
* **DummyPowerManagement**：No
  * 禁用 AppleIntelCPUPowerManagement，仅 AMD CPU 需要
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

同时对内核和 kext 打补丁。

### Quirks

::: tip 信息

与内核相关的设置，我们需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | NO | 如果运行 10.10 或更旧版本且无法在 BIOS 中禁用 `CFG-Lock` 则需要启用 |
| AppleXcpmCfgLock | YES | 如果已在 BIOS 中禁用 `CFG-Lock` 则不需要 |
| AppleXcpmExtraMsrs | YES | |
| DisableIoMapper | YES | 如果已在 BIOS 中禁用 `VT-D` 则不需要 |
| LapicKernelPanic | NO | 惠普机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 如果运行 macOS 11.3 及以上版本请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时才需要
  * 仅适用于 Ivy Bridge 及更早的平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更旧版本时需要此项
* **AppleXcpmCfgLock**：YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时才需要
  * 仅适用于 Haswell 及更新的平台
    * 注意：Ivy Bridge-E 也包括在内，因为它支持 XCPM
* **AppleXcpmExtraMsrs**：YES
  * 禁用不受支持的 CPU（如 Pentium 和许多 Xeon）所需的多重 MSR 访问。Broadwell-E 及更低平台需要
* **CustomSMBIOSGuid**：NO
  * 为设置为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常对戴尔笔记本有用
  * 将此 Quirk 与 UpdateSMBIOSMode 的 Custom 模式同时启用，也会禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。请自行承担风险
* **DisableIoMapper**：YES
  * 在无法于 BIOS 中禁用 VT-D，或其他操作系统需要 VT-D 时，用于绕过 VT-D；相比 `dart=0` 是更好的替代方案，因为在 Catalina 上可以保持 SIP 开启
* **DisableIoMapperMapping**：NO
  * 如果在启用 VT-D 且安装内存超过 16GB 时遇到 Wi-Fi/有线网卡/Thunderbolt 问题，则需要此项。此 Quirk 需要一个已移除 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，所以不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 kext 在没有 `keepsyms=1` 的情况下也能更稳定地运行
* **DisableRtcChecksum**：NO
  * 防止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或直接进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 无线网卡时遇到 Continuity 功能问题的用户有帮助
* **IncreasePciBarSize**：NO
  * 将 IOPCIFamily 中 32 位 PCI bar 的大小从 1 GB 增加到 4 GB，而在 BIOS 中开启 Above4GDecoding 是更干净、更安全的做法。部分 X99 主板可能需要此项，如果你需要它，通常会在 IOPCIFamily 上出现内核崩溃。注意 Mojave 及更新版本不应需要此项
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 LAPIC 中断导致的内核崩溃，通常惠普系统需要。在 Clover 中的对应项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 对 64 位 CPU 的 SSSE3 要求，主要针对 64 位 Pentium 4 CPU（例如 Prescott）
* **PanicNoKextDump**：YES
  * 允许在内核崩溃时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中 Apple 驱动程序因电源状态变化导致的内核崩溃，最常见于数字音频。
* **SetApfsTrimTimeout**：`-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时时间（微秒），仅适用于 macOS 10.14 及更高版本中存在问题的 SSD。
* **XhciPortLimit**：YES
  * 这实际上是 15 端口限制补丁，不要依赖它，它并不是修复 USB 问题的可靠方案。请尽可能制作 [USB 映射（USB map）](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3 及更高版本中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成映射，要么[在 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧的版本。

这样做的原因是 UsbInjectAll 重新实现了 macOS 内置的功能，却没有针对当前版本进行恰当调优。只用一个纯 plist 的 kext 来描述你的端口要干净得多，不会浪费运行时内存等资源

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

对调试 OpenCore 启动问题很有帮助（除了 `DisplayDelay` 之外我们都会修改）：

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

![NVRAM](../images/config/config-HEDT/broadwell-e/nvram.png)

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
| **npci=0x2000** | 禁用与 `kIOPCIConfiguratorPFM64` 相关的一些 PCI 调试；替代方案是 `npci=0x3000`，它还会额外禁用与 `gIOPCITunnelledKey` 相关的调试。当卡在 `PCI Start Configuration` 时（由于 PCI 通道存在 IRQ 冲突）需要用到。[来源](https://opensource.apple.com/source/IOPCIFamily/IOPCIFamily-370.0.2/IOPCIBridge.cpp.auto.html) |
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
  * “系统完整性保护（SIP）”的设置。一般建议通过恢复分区里的 `csrutil` 来修改它。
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

强制重写 NVRAM 变量。请注意 `Add` **不会覆盖** NVRAM 中已有的值，因此像 `boot-args` 这样的值不要在这里处理。由于 X99 存在 NVRAM 问题，我们需要修改以下内容：

| Quirk | 启用 |
| :--- | :--- |
| LegacyOverwrite | YES |
| WriteFlash | NO |

:::

::: details 更多深入信息

* **LegacyOverwrite**：YES
  * 允许从 nvram.plist 覆写固件变量，仅对像 X99 这样没有原生 NVRAM 的系统需要

* **LegacySchema**
  * 用于分配 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：NO
  * 允许把所有添加的变量写入闪存，与模拟 NVRAM 不兼容

:::

## PlatformInfo

![PlatformInfo](../images/config/config-universal/iMacPro-smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用程序。

在这个 Haswell-E 示例中，我们选择 iMacPro1,1 的 SMBIOS。

运行 GenSMBIOS，选择选项 1 下载 MacSerial，再选择选项 3 生成 SMBIOS。输出结果大致如下：

```sh
  #######################################################
 #              iMacPro1,1 SMBIOS Info                 #
#######################################################

Type:         iMacPro1,1
Serial:       C02YX0TZHX87
Board Serial: C029269024NJG36CB
SmUUID:       DEA17B2D-2F9F-4955-B266-A74C47678AD3
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

我们将 Generic -> ROM 设置为 Apple ROM（从真机 Mac 转储得到）、你网卡的 MAC 地址，或者任意随机 MAC 地址（可以只是 6 个随机字节，本指南中使用 `11223300 0000`）。安装完成后请参阅 [修复 iServices（Fixing iServices）](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面，了解如何查找你真实的 MAC 地址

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

![UEFI](../images/config/config-universal/aptio-iv-uefi.png)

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
| IgnoreInvalidFlexRatio | YES | |
| UnblockFsConnect | NO | 主要是惠普主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**：YES
  * 用于在 BIOS 中无法禁用 MSR_FLEX_RATIO (0x194) 的情况，所有 Skylake 之前的平台都需要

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

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

## Intel BIOS 设置

* 注意：这些选项大多可能并不存在于你的固件中，我们建议尽可能对照设置，但如果 BIOS 里找不到很多选项也不必过于担心

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串行/COM 端口）
* Parallel Port（并行端口）
* VT-d（如果将 `DisableIoMapper` 设为 YES 则可以开启）
* Compatibility Support Module (CSM)（兼容性支持模块）（**大多数情况下必须关闭，开启此选项时经常出现 `gIO` 之类的 GPU 错误/卡顿**）
* Thunderbolt（首次安装时建议禁用，因为 Thunderbolt 如果没有正确设置可能会引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock (MSR 0xE2 write protection)（**此项必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。开启 CFG-Lock 将无法启动**）
  * 对于 10.10 及更旧版本，你还需要同时启用 AppleCpuPmCfgLock

### 启用

* VT-x
* Above 4G Decoding
  * 如果遇到问题，请确保 "MMIOH Base" 设置为 12 TB 或更低
  * Hyper-Threading（超线程）
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type（操作系统类型）：Windows 8.1/10 UEFI Mode（部分主板可能需要选择 "Other OS"）
* SATA Mode（SATA 模式）：AHCI

# 完成这些之后，我们还需要修改几个额外的值。请前往 [Apple Secure Boot 页面](../config.plist/security.md)
