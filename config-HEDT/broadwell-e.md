# Broadwell-E

| 支持情况 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.11, El Capitan |

## 起点

制作 config.plist 看起来可能很难，但其实并不难。只是需要花点时间，而本指南会告诉你如何配置每一项，不会让你摸不着头脑。这也意味着，如果遇到问题，请回顾你的配置设置，确认它们是否正确。使用 OpenCore 时要注意的主要事项：

* **所有属性都必须定义**，OpenCore 没有可回退的默认值，所以**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，保持默认值即可。
* **不能直接原样使用 Sample.plist**，你必须根据自己的系统进行配置
* **不要使用配置器（Configurator）**，它们很少能正确处理 OpenCore 的配置，甚至像 Mackie 的这类工具还会添加 Clover 属性并损坏 plist！

说完了这些，再快速回顾一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[配置 config.plist](../config.plist/README.md)

::: warning

在配置 OpenCore 之前，请多读几遍本指南，并确保配置正确。请注意，截图不一定总是最新的，所以请阅读图片下方的文字；如果没有提到某项，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-universal/aptio-v-acpi.png)

### 添加（Add）

::: tip 信息

这里是你为系统添加 SSDT 的地方。这些文件对**引导 macOS** 非常重要，用途很多，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[屏蔽不受支持的 GPU](../extras/spoof.md) 等。对于我们的平台，**它们甚至是启动所必需的**。制作方法见：[**Getting started with ACPI**](https://dortania.github.io/Getting-Started-With-ACPI/)

我们需要几个 SSDT 来找回 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 允许在 Haswell 及更新平台上使用原生 CPU 电源管理，详情见 [Getting Started With ACPI 指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情见 [Getting Started With ACPI 指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-RTC0-RANGE](https://dortania.github.io/Getting-Started-With-ACPI/)** | 所有 Big Sur 用户都需要，用于确保 RTC 设备兼容，详情见 [Getting Started With ACPI 指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-UNC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 所有 Big Sur 用户都需要，用于确保 UNC 设备兼容，详情见 [Getting Started With ACPI 指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

注意你**不应**在此处添加自己生成的 `DSDT.aml`，它已经存在于固件中。因此如果存在，请从 `config.plist` 和 EFI/OC/ACPI 中移除它的条目。

如果你希望深入了解如何导出 DSDT、如何制作这些 SSDT 并编译它们，请参阅 [**Getting started with ACPI**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 扩展名为 **.aml**（Assembled），需要放入 `EFI/OC/ACPI` 文件夹，并且也**必须**在配置的 `ACPI -> Add` 中声明。

:::

### 删除（Delete）

此项用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### 补丁（Patch）

此小节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的某些部分。对我们来说，补丁由 SSDT 来处理。这是更干净的方案，因为它还能让我们用 OpenCore 启动 Windows 和其他操作系统

### Quirks

与 ACPI 相关的设置，这里全部保持默认即可，我们用不到这些 Quirks。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

本节专门用于设置与 OpenRuntime（AptioMemoryFix.efi 的替代品）对 boot.efi 打补丁相关的 Quirks

### MmioWhitelist

此小节用于允许那些通常会被忽略的区域透传给 macOS，与 `DevirtualiseMmio` 搭配使用时很有用

### Quirks

::: tip 信息
与 boot.efi 补丁和固件修复相关的设置，对我们来说保持默认即可
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: YES
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**: YES
  * 用于计算 slide 变量。但其实是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，就可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**: YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用，Gigabyte 主板需要此项来避免早期内核崩溃

:::

## DeviceProperties

![DeviceProperties](../images/config/config-universal/DP-no-igpu.png)

### 添加（Add）

从映射表中设置设备属性。

默认情况下，Sample.plist 的这一小节是为音频设置的，而我们将通过 boot-args 小节设置 layout ID，因此也建议从 `Add` 小节中删除 `PciRoot(0x0)/Pci(0x1b,0x0)`。

简而言之，删除这里所有的 PciRoot，因为我们不会使用这一小节。

### 删除（Delete）

从映射中移除设备属性，对我们来说可以忽略

## Kernel

![Kernel](../images/config/config-HEDT/broadwell-e/kernel.png)

### 添加（Add）

这里我们指定要加载哪些 kext、按什么顺序加载，以及每个 kext 面向哪些架构。默认情况下建议保留 ProperTree 生成的内容，不过对于 32 位 CPU 请见下文：

::: details 更多深入信息

需要记住的核心要点是：

* 加载顺序
  * 记住所有插件都应在其依赖项*之后*加载
  * 这意味着 Lilu 之类的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒：[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R** 以正确顺序添加所有 kext，无需逐个手动输入。

* **Arch**
  * 此 kext 支持的架构
  * 当前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 示例：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * 实际可执行文件隐藏在 kext 内部，右键点击并选择 `Show Package Contents` 即可查看你的 kext 具有什么路径。通常为 `Contents/MacOS/Kext`，但有些 kext 隐藏在 `Plugin` 文件夹下。注意仅含 plist 的 kext 不需要填写此项。
  * 示例：`Contents/MacOS/Lilu`
* **MinKernel**
  * kext 将被注入的最低内核版本，可能的值见下表
  * 示例：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * kext 将被注入的最高内核版本，可能的值见下表
  * 示例：OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * 隐藏在 kext 内的 `info.plist` 路径
  * 示例：`Contents/Info.plist`

::: details 内核支持对照表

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

::: tip 信息

用于伪装不受支持的 CPU，并在 Haswell-E 和 Broadwell-E 上启用电源管理

* **Broadwell E:**

  * Cpuid1Data: `D4060300 00000000 00000000 00000000`
  * Cpuid1Mask: `FFFFFFFF 00000000 00000000 00000000`

:::

::: details 更多深入信息

* **Cpuid1Data**: `D4060300 00000000 00000000 00000000`
  * 伪造的 CPUID 条目
* **Cpuid1Mask**: `FFFFFFFF 00000000 00000000 00000000`
  * 伪造 CPUID 的掩码
* **DummyPowerManagement**: No
  * 禁用 AppleIntelCPUPowerManagement，仅 AMD CPU 需要
* **MinKernel**：留空
  * 上述补丁将被注入的最低内核版本，如果不指定值则应用于所有版本的 macOS。可能的值见下表
  * 示例：OS X 10.8 对应 `12.00.00`
* **MaxKernel**：留空
  * 上述补丁将被注入的最高内核版本，如果不指定值则应用于所有版本的 macOS。可能的值见下表
  * 示例：OS X 10.7 对应 `11.99.99`

::: details 内核支持对照表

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

### 强制加载（Force）

用于从系统卷加载 kext，仅对较旧的操作系统有意义，因为某些 kext 不在缓存中（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 补丁（Patch）

同时对内核和 kext 打补丁。

### Quirks

::: tip 信息

与内核相关的设置，我们需要修改以下内容：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | NO | 如果运行 10.10 或更旧版本且 BIOS 中无法关闭 `CFG-Lock`，则需要 |
| AppleXcpmCfgLock | YES | 如果 BIOS 中已关闭 `CFG-Lock`，则不需要 |
| AppleXcpmExtraMsrs | YES | |
| DisableIoMapper | YES | 如果 BIOS 中已关闭 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 如果运行 macOS 11.3 及以上版本，请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: NO
  * 仅在 BIOS 中无法关闭 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更旧版本时需要此项
* **AppleXcpmCfgLock**: YES
  * 仅在 BIOS 中无法关闭 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包括在内，因为它支持 XCPM
* **AppleXcpmExtraMsrs**: YES
  * 为 Pentium 和许多 Xeon 等不受支持的 CPU 禁用多项 MSR 访问。Broadwell-E 及更低平台需要
* **CustomSMBIOSGuid**: NO
  * 当 UpdateSMBIOSMode 设为 `Custom` 时执行 GUID 补丁。通常与 Dell 笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式时启用此 Quirk 还会禁用对“非 Apple”操作系统的 SMBIOS 注入，但我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**: YES
  * 当无法在 BIOS 中关闭 VT-D 或需要为其他操作系统保留 VT-D 时，用于绕过 VT-D；它是比 `dart=0` 更好的替代方案，因为 Catalina 中可以保持 SIP 开启
* **DisableIoMapperMapping**: NO
  * 如果你在启用 VT-D 且安装内存超过 16GB 的情况下遇到 Wi-Fi/以太网/Thunderbolt 问题，则需要此项。此 Quirk 需要一份移除了 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**: YES
  * 让 Lilu 等 kext 无需 `keepsyms=1` 也能更稳定地运行
* **DisableRtcChecksum**: NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 网卡而遇到接力（Continuity）问题的用户有帮助
* **IncreasePciBarSize**: NO
  * 将 IOPCIFamily 中的 32 位 PCI BAR 大小从 1 GB 增加到 4 GB；在 BIOS 中启用 Above4GDecoding 是更干净、更安全的做法。某些 X99 主板可能需要此项，如果你需要它通常会遇到 IOPCIFamily 相关的内核崩溃。注意 Mojave 及更新版本应该不需要此项
* **LapicKernelPanic**: NO
  * 禁用 AP 核心 LAPIC 中断引发的内核崩溃，通常 HP 系统需要。Clover 中的等价选项是 `Kernel LAPIC`
* **LegacyCommpage**: NO
  * 解决 macOS 中对 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（例如 Prescott）相关
* **PanicNoKextDump**: YES
  * 允许在内核崩溃时读取内核崩溃日志
* **PowerTimeoutKernelPanic**: YES
  * 有助于修复 macOS Catalina 中 Apple 驱动与电源状态变化相关的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**: `-1`
  * 设置 SSD 上 APFS 文件系统的 trim 超时时间（微秒），仅适用于 macOS 10.14 及更新版本中存在问题的 SSD。
* **XhciPortLimit**: YES
  * 这实际上是 15 端口限制补丁，不要依赖它，因为它并不是修复 USB 问题的可靠方案。条件允许时请制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户在升级前禁用此 Quirk 并完成 USB 映射，或者[在 Windows 下映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧版本。

原因在于 UsbInjectAll 重新实现了 macOS 内置功能，却没有进行适当的电流调校。更干净的做法是用一个仅含 plist 的 kext 来描述你的端口，这样不会浪费运行时内存等等

:::

### Scheme

与旧版系统启动（例如 10.4-10.6）相关的设置，大多数人可以跳过；如果你打算引导旧版系统，可参考下文：

::: details 更多深入信息

* **FuzzyMatch**: True
  * 用于忽略 kernelcache 的校验和，转而选用可用的最新缓存。在 10.6 上有助于提升许多机器的启动性能
* **KernelArch**: x86_64
  * 设置内核的架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要引导需要 32 位内核的旧系统（例如 10.4 和 10.5），建议设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用此项
      * `x86_64` 仍会使用 32 位内核空间，但会确保 10.4/5 中使用 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**: Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐 `Auto` 以获得最佳支持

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
  * 此选项会在启动选择器中隐藏附加条目，例如 macOS 恢复模式和工具。在多磁盘系统上，隐藏辅助条目可能会提升启动速度。你可以在选择器中按空格键显示这些条目

:::

### Debug

::: tip 信息

有助于调试 OpenCore 启动问题（除 `DisplayDelay` 外，我们会修改所有项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**: YES
  * 启用 boot.efi 日志记录，便于调试。注意仅在 10.15.4 及更新版本中支持
* **ApplePanic**: YES
  * 尝试将内核崩溃日志写入磁盘
* **DisableWatchDog**: YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**: `2147483650`
  * 显示更多调试信息，需要 DEBUG 版本的 OpenCore
* **SysReport**: NO
  * 有助于调试，例如导出 ACPI 表
  * 注意此功能仅限于 DEBUG 版本的 OpenCore
* **Target**: `67`
  * 显示更多调试信息，需要 DEBUG 版本的 OpenCore

这些值基于 [OpenCore 调试](../troubleshooting/debug.md) 中计算出的结果

:::

### Security

::: tip 信息

安全设置基本不言自明，**不要跳过**。我们会修改以下内容：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你的 SMBIOS 对应的正确值。下一页会详细介绍此设置。 |
| Vault | Optional | 这是一个单词值，“Optional”并不是说可以省略此项。如果不把它设为 Optional，你会后悔的；注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**: YES
  * 允许在选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**: 0
  * 用于生成个性化的安全启动标识符；目前由于 macOS 安装程序中的 bug，此 Quirk 并不可靠，因此强烈建议保持默认值。
* **AuthRestart**: NO
  * 为 FileVault 2 启用认证重启，重启时无需输入密码。可被视为安全风险，因此为可选项
* **BlacklistAppleUpdate**: YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 不再使用 `run-efi-updater` 变量

* **DmgLoading**: Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**: `6`
  * 显示更多调试信息，需要 DEBUG 版本的 OpenCore
* **Vault**: `Optional`
  * 我们不会涉及 Vault 加密校验，所以可以忽略；**若设为 Secure 将无法启动**
  * 这是一个单词值，并不是说可以省略此项。如果不设为 `Optional`，你会后悔的；注意它区分大小写
* **ScanPolicy**: `0`
  * 设为 `0` 可以显示所有可用驱动器，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。**若保持默认值将无法从 USB 设备启动**
* **SecureBootModel**: Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。
  * 注意：在已安装的系统上升级 OpenCore 可能会导致早期启动失败。解决方法请见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OpenCore 的调试工具（例如 shell），ProperTree 的快照功能会自动帮你添加。

### Entries

用于指定 OpenCore 无法自动发现的不规则启动路径。

此处不再赘述，更多信息请见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的 8.6 节

## NVRAM

![NVRAM](../images/config/config-HEDT/broadwell-e/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值对我们来说就够了。更多信息见深入信息部分

:::

::: details 更多深入信息

Booter Path，主要用于修改界面

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah 黑
  * `BFBFBF00`：浅灰

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户相关

:::

::: details 更多深入信息

* **rtc-blacklist**: <>
  * 与 RTCMemoryFixup 配合使用，更多信息见：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略此项

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），启动时会滚动显示所有幕后文本，而不是只显示 Apple 标志和进度条。对任何黑苹果玩家都极为宝贵，因为它能让你了解启动过程，帮助定位问题、问题 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于避免内核崩溃时自动重启。这样你*希望*能收集到一些有用的信息，顺着线索解决掉问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉系统在内核崩溃时同时打印符号。这能帮助你进一步了解引起崩溃的原因。 |
| **npci=0x2000** | 禁用与 `kIOPCIConfiguratorPFM64` 相关的一些 PCI 调试；替代值是 `npci=0x3000`，它还会额外禁用与 `gIOPCITunnelledKey` 相关的调试。当卡在 `PCI Start Configuration` 时（因为 PCI 通道存在 IRQ 冲突）需要此项。[来源](https://opensource.apple.com/source/IOPCIFamily/IOPCIFamily-370.0.2/IOPCIBridge.cpp.auto.html) |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的 codecs](https://github.com/acidanthera/applealc/wiki/supported-codecs) 以确定你的系统应使用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **agdpmod=pikera** | 用于在某些 Navi GPU（RX 5000 和 6000 系列）上禁用板卡 ID 检查，没有它会出现黑屏。**如果你没有使用 Navi 显卡请勿使用**（例如 Polaris 和 Vega 显卡不应使用此项） |
| **-radcodec** | 用于允许官方不支持的 AMD GPU（经伪装）使用硬件视频编码器 |
| **radpg=15** | 用于禁用部分 power-gating 模式，有助于正确初始化基于 AMD Cape Verde 的 GPU |
| **unfairgva=1** | 用于修复受支持的 AMD GPU 上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 上为 Maxwell 和 Pascal 显卡启用 NVIDIA Web 驱动 |

* **csr-active-config**: `00000000`
  * 'System Integrity Protection'（SIP，系统完整性保护）的设置。一般建议通过恢复分区中的 `csrutil` 来修改。
  * csr-active-config 默认值为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总体而言为了最佳安全性我们建议保持启用。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**: `No`
  * 用于阻止 Apple 的固件更新包安装并打乱启动顺序；这很重要，因为这些（面向 Mac 的）固件更新在普通 PC 上无法工作。

* **prev-lang:kbd**: <>
  * 用于非拉丁键盘，格式为 `lang-COUNTRY:keyboard`；建议留空，不过也可以指定（**示例配置中默认为俄语**）：
  * 美式：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：可以把 `prev-lang:kbd` 改成 String 类型，这样就能直接输入 `en-US:0` 而不必转换成十六进制
  * 提示 2：也可以把 `prev-lang:kbd` 设为空变量（例如 `<>`），这样首次启动时会强制显示语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

::: tip 信息

强制重写 NVRAM 变量。请注意 `Add` **不会覆盖** NVRAM 中已存在的值，所以像 `boot-args` 这样的值应留在此处处理。由于 X99 的 NVRAM 问题，我们需要修改以下内容：

| Quirk | 启用 |
| :--- | :--- |
| LegacyOverwrite | YES |
| WriteFlash | NO |

:::

::: details 更多深入信息

* **LegacyOverwrite**: YES
  * 允许从 nvram.plist 覆盖固件变量，仅对像 X99 这样没有原生 NVRAM 的系统需要

* **LegacySchema**
  * 用于分配 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅对没有原生 NVRAM 的系统需要

* **WriteFlash**: NO
  * 允许对所有添加的变量写入闪存，与模拟 NVRAM 不兼容

:::

## PlatformInfo

![PlatformInfo](../images/config/config-universal/iMacPro-smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在本 Broadwell-E 示例中，我们选择 iMacPro1,1 SMBIOS。

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选项 3 选择 SMBIOS。会得到类似下面的输出：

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

Generic -> ROM 可以设置为 Apple ROM（从真实 Mac 导出）、你的网卡 MAC 地址，或任意随机 MAC 地址（6 个随机字节即可，本指南使用 `11223300 0000`）。安装完成后请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面查找你真实的 MAC 地址

**提醒：你需要一个无效的序列号！在 [Apple 的检查保修页面](https://checkcoverage.apple.com) 输入序列号时，应该看到类似 “Unable to check coverage for this serial number.” 的消息。**

**Automatic**：YES

* 根据 Generic 小节而不是 DataHub、NVRAM 和 SMBIOS 小节来生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**: NO
  * 当 EFI 分区不在 Windows 硬盘的第一个分区时使用

* **MaxBIOSVersion**: NO
  * 将 BIOS 版本设为 Max，以避免在 Big Sur 及更新版本中被更新固件，主要适用于真正的 Mac。

* **ProcessorType**: `0`
  * 设为 `0` 表示自动检测类型，但如有需要也可以覆盖此值。可选值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**: YES
  * 将厂商字段替换为 Acidanthera，大多数情况下把厂商设为 Apple 并不安全

* **SystemMemoryStatus**: Auto
  * 在 SMBIOS 信息中设置内存是否为焊接，纯属装饰性，因此推荐 `Auto`

* **UpdateDataHub**: YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**: YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**: YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**: Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本请使用 `Custom`
  * 设为 `Custom` 并启用 `CustomSMBIOSGuid` 时，还会禁用对“非 Apple”操作系统的 SMBIOS 注入，但我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-iv-uefi.png)

**ConnectDrivers**：YES

* 强制加载 .efi 驱动；设为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都会自行连接，例如某些文件系统驱动可能不会加载。

### 驱动（Drivers）

在此处添加你的 .efi 驱动。

此处应只包含以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用传统 NVRAM 时应为 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只加载 macOS Big Sur 及更新版本的 APFS 驱动。如果你引导的是 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置此项可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果引导的是更旧的 macOS 版本，可以跳过此小节。

::: tip APFS 版本

如果要更改最低版本，MinVersion 和 MinDate 都需要设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关，对我们来说可以忽略（保持默认）。这与 macOS 中的音频支持无关。

* 如果想进一步使用 AudioDxe 和 Audio 小节，请参阅安装后页面：[添加 GUI 和启动提示音](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与 boot.efi 键盘透传相关，用于支持 FileVault 和快捷键，这里全部保持默认即可，我们用不到这些 Quirks。更多信息见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的显示输出相关，这里全部保持默认即可，我们用不到这些 Quirks。

::: details 更多深入信息

| 输出项 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、老款 Mac 和 FileVault 用户相关。更多信息见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，我们需要修改以下内容：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| UnblockFsConnect | NO | 主要 HP 主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**: YES
  * 用于 BIOS 中无法关闭 MSR_FLEX_RATIO（0x194）的情况，所有 Skylake 之前的系统都需要

* **DisableSecurityPolicy**: NO
  * 禁用固件中的平台安全策略，适用于那些即使关闭 Secure Boot 也不允许加载第三方固件驱动的有问题的固件。
  * 如果你使用的是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**: YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要，并且建议在所有系统上启用，以确保更新能正确安装、启动磁盘（Startup Disk）控制面板正常工作等。

* **UnblockFsConnect**: NO
  * 某些固件会以 By Driver 模式打开分区句柄从而阻止它们，导致文件系统协议无法安装。主要与 HP 系统相关（当没有列出任何驱动器时）

:::

### ReservedMemory

用于将某些内存区域保留起来，不让操作系统使用，主要与 Sandy Bridge 核显或有故障内存的系统相关。本指南不涉及此 Quirk 的使用

## 收尾清理

现在你可以保存它，并放到 EFI 的 EFI/OC 目录下了。

如果遇到启动问题，请务必先阅读[故障排查部分](../troubleshooting/troubleshooting.md)，如果仍有疑问，我们还有很多资源可供参考：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

## Intel BIOS 设置

* 注意：这些选项中的大多数可能在你的固件中并不存在，我们建议尽可能对应设置，但如果 BIOS 中缺少很多选项也不必过于担心

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串口/COM 端口）
* Parallel Port（并口）
* VT-d（如果将 `DisableIoMapper` 设为 YES，则可以保持启用）
* Compatibility Support Module（CSM，兼容性支持模块）（**大多数情况下必须关闭，启用此选项时常见的 GPU 错误/卡顿如 `gIO` 会出现**）
* Thunderbolt（初始安装阶段，因为 Thunderbolt 配置不正确时会导致问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**此项必须关闭，如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。启用 CFG-Lock 时黑苹果将无法启动**）
  * 对于 10.10 及更旧版本，还需要同时启用 AppleCpuPmCfgLock

### 启用

* VT-x
* Above 4G Decoding
  * 如果遇到问题，请确保 “MMIOH Base” 设置为 12 TB 或更低
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type：Windows 8.1/10 UEFI Mode（某些主板可能需要改为 “Other OS”）
* SATA Mode：AHCI

# 完成这里之后，我们还需要编辑几个额外的值。前往 [Apple Secure Boot 页面](../config.plist/security.md)
