# Bulldozer（15h）与 Jaguar（16h）

| 支持项 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | macOS 10.13, High Sierra |
| 最后支持的操作系统 | macOS 12 Monterey |
| 注意 | 关于 Ventura 的信息，请参见 [macOS 13 Ventura](../extras/ventura.md#dropped-cpu-support) |

## 起点

制作 config.plist 看起来可能很难，其实并不难。它只是需要花一些时间，而本指南会告诉你如何配置所有内容，不会让你无从下手。这也意味着，如果你遇到问题，请检查自己的配置设置，确保它们正确。使用 OpenCore 时主要需要注意：

* **所有属性都必须定义**，OpenCore 不会回退到任何默认值，因此**除非明确告知，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **不能直接按原样使用 Sample.plist**，必须根据你的系统进行配置
* **不要使用配置器（Configurator）**，它们很少会尊重 OpenCore 的配置要求，甚至像 Mackie's 这样的配置器还会添加 Clover 属性并损坏 plist！

了解这些之后，再快速回顾一下我们需要的工具：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方式见上一节：[config.plist 设置](../config.plist/README.md)
* [AMD 内核补丁](https://github.com/AMD-OSX/AMD_Vanilla)
  * 在 AMD 硬件上启动 macOS 所需（先保留这些补丁，下面我们会介绍如何使用它们）
  * 支持 AMD Family 15h、16h、17h 和 19h

::: warning

在配置 OpenCore 之前，请不止一次地阅读本指南，并确保配置正确。请注意，截图不一定总是最新的，因此请阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/AMD/acpi-fx.png)

### 添加（Add）

::: tip 信息

这里是你为系统添加 SSDT 的位置。它们对于**启动 macOS** 非常重要，还有许多用途，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等。而在我们的系统上，**它甚至是启动所必需的**。制作 SSDT 的指南见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

请注意，你**不应**在此处添加自己生成的 `DSDT.aml`，因为它已经存在于你的固件中。因此，如果存在这个条目，请从 `config.plist` 和 EFI/OC/ACPI 中移除它。

对于希望深入了解如何转储 DSDT、制作并编译这些 SSDT 的用户，请参见 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 扩展名为 **.aml**（Assembled），需要放入 `EFI/OC/ACPI` 文件夹，并且也**必须**在 config 的 `ACPI -> Add` 下进行指定。

:::

### 删除（Delete）

这会阻止某些 ACPI 表加载；对我们来说可以忽略这一项。

### 修补（Patch）

这一小节允许我们通过 OpenCore 动态修改 ACPI 的部分内容（DSDT、SSDT 等）。对我们来说，补丁由 SSDT 来处理。这是更干净的方案，因为它能让我们通过 OpenCore 启动 Windows 和其他操作系统。

### Quirks

与 ACPI 相关的设置。当我们完全用不到这些 Quirks 时，请将这里的所有选项保持默认值。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

本小节专门介绍与使用 OpenRuntime（AptioMemoryFix.efi 的替代品）修补 boot.efi 有关的 Quirks。

### MmioWhitelist

这一小节允许将通常被忽略的地址空间直通给 macOS，与 `DevirtualiseMmio` 配合使用时很有用。

### Quirks

::: tip 信息
与 boot.efi 修补和固件修复相关的设置；对我们来说，保持默认值即可。
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: YES
  * 修复日期、时间、NVRAM、电源控制等 UEFI 运行时服务
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**: YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk，取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**: YES
  * 修复针对虚拟地址的 SetVirtualAddresses 调用；Gigabyte 主板需要它来解决早期内核崩溃

:::

## DeviceProperties

![DeviceProperties](../images/config/config-universal/DP-no-igpu.png)

### 添加（Add）

从映射中设置设备属性。

默认情况下，Sample.plist 的这个小节为音频而设置；我们会通过 boot-args 中的布局 ID 来配置音频，因此也建议从 `Add` 小节中删除 `PciRoot(0x0)/Pci(0x1b,0x0)`。

简而言之（TL;DR）：删除这里的所有 PciRoot，因为我们不会使用这个小节。

### 删除（Delete）

从映射中移除设备属性；对我们来说可以忽略这一项。

## Kernel

| Kernel | 内核补丁 |
| :--- | :--- |
| ![Kernel](../images/config/AMD/kernel.png) | ![](../images/config/AMD/kernel-patch.png) |

### 添加（Add）

这里指定要加载哪些 kext、以什么顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保留 ProperTree 生成的设置，不过对于 32 位 CPU，请参阅下文：

::: details 更多深入信息

你需要记住的主要事项是：

* 加载顺序
  * 记住，任何插件都应在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以运行 **Cmd/Ctrl + Shift + R**，按正确顺序自动添加所有 kext，而无需手动逐个输入。

* **Arch**
  * 此 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 不言自明：启用或禁用该 kext
* **ExecutablePath**
  * kext 内实际可执行文件的路径。你可以右键单击 kext 并选择 `Show Package Contents` 来查看其路径。通常路径为 `Contents/MacOS/Kext`，但有些 kext 会隐藏在 `Plugin` 文件夹下。请注意，仅包含 plist 的 kext 无需填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * kext 将被注入的最低内核版本，可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * kext 将被注入的最高内核版本，可能的值见下表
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

用于伪装不受支持的 CPU（例如 Pentium 和 Celeron），以及禁用不受支持 CPU（例如 AMD CPU）的 CPU 电源管理。

| Quirk | 启用 |
| :--- | :--- |
| DummyPowerManagement | YES |

:::

::: details 更多深入信息

* **Cpuid1Mask**：留空
  * 伪造 CPUID 的掩码
* **Cpuid1Data**：留空
  * 伪造的 CPUID 条目
* **DummyPowerManagement**: YES
  * NullCPUPowerManagement 的新替代方案，所有基于 AMD CPU 的系统都需要它，因为 AMD 没有原生电源管理。
* **MinKernel**：留空
  * 上述补丁将被注入的最低内核版本；如果未指定值，则会应用于所有 macOS 版本。可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**：留空
  * 上述补丁将被注入的最高内核版本；如果未指定值，则会应用于所有 macOS 版本。可能的值见下表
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

### 强制（Force）

用于从系统卷加载 kext，仅适用于某些 kext 不存在于缓存中的较旧操作系统（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 修补（Patch）

这里就是 AMD 内核补丁发挥作用的地方。请注意，如果是从 Clover 迁移过来，Clover 中的 `KernelToPatch` 和 `MatchOS` 在 OpenCore 中对应 `Kernel` 和 `MinKernel`/ `MaxKernel`。最新的 AMD 内核补丁始终可以在 [AMD Vanilla GitHub 仓库](https://github.com/AMD-OSX/AMD_Vanilla) 中找到。

内核补丁：

* [Bulldozer/Jaguar (15h/16h)](https://github.com/AMD-OSX/AMD_Vanilla)（10.13 - 12.x）

合并方法：

* 打开两个文件，
* 删除 config.plist 中的 `Kernel -> Patch` 小节
* 从 patches.plist 中复制 `Kernel -> Patch` 小节
* 粘贴回 config.plist 中原先补丁所在的位置

![](../images/config/AMD/kernel.gif)

你还需要修改四个补丁，它们的名称都是 `algrey - Force cpuid_cores_per_package`。你只需修改 `Replace` 的值。应进行如下修改：

* `B8000000 0000` => `B8 <core count> 0000 0000`
* `BA000000 0000` => `BA <core count> 0000 0000`
* `BA000000 0090` => `BA <core count> 0000 0090`
* `BA000000 00` => `BA <core count> 0000 00`

其中 `<core count>` 要替换为你 CPU 的物理核心数的十六进制值。例如，一颗 8 核 5800X 的新 Replace 值应为：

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

与内核相关的设置，我们会修改以下选项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| ProvideCurrentCpuInfo | YES | |
| XhciPortLimit | YES | 在 macOS 11.3+ 上运行时禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: NO
  * 仅在无法于 BIOS 中禁用 CFG-Lock 时需要。AMD 用户可以忽略
* **AppleXcpmCfgLock**: NO
  * 仅在无法于 BIOS 中禁用 CFG-Lock 时需要。AMD 用户可以忽略
* **AppleXcpmExtraMsrs**: NO
  * 为 Pentium 和某些 Xeon 等不受支持的 CPU 禁用所需的多个 MSR 访问
* **CustomSMBIOSGuid**: NO
  * 为设为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常与 Dell 笔记本有关
  * 将此 Quirk 与 `PlatformInfo -> UpdateSMBIOSMode -> Custom` 同时启用，会禁用向“非 Apple”操作系统的 SMBIOS 注入；不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负。
* **DisableIoMapper**: NO
  * AMD 不支持 DMAR 或 VT-D，因此与此无关
* **DisableIoMapperMapping**: NO
  * AMD 不支持 DMAR 或 VT-D，因此与此无关
* **DisableLinkeditJettison**: YES
  * 使 Lilu 等无需 `keepsyms=1` 也能获得更可靠的性能
* **DisableRtcChecksum**: NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启或关机后出现 BIOS 重置或进入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 有助于解决非 Apple/非 Fenvi 网卡的连续互通功能问题
* **LapicKernelPanic**: NO
  * 禁用 AP 核心 lapic 中断时的内核崩溃，通常 HP 系统需要。Clover 中的等效选项是 `Kernel LAPIC`
* **LegacyCommpage**: NO
  * 解决 macOS 中 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（例如 Prescott）有关
* **PanicNoKextDump**: YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**: YES
  * 有助于修复 macOS Catalina 中 Apple 驱动在电源状态变化时相关的内核崩溃，最明显的是数字音频。
* **ProvideCurrentCpuInfo**: YES
  * 向内核提供 AMD 的 CPU 频率值。
* **SetApfsTrimTimeout**: `-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时时间（微秒），仅适用于 macOS 10.14 及更新版本中有问题的 SSD。
* **XhciPortLimit**: YES
  * 这实际上是 15 端口限制补丁，不要依赖它，因为它并不能保证解决 USB 问题。尽可能创建 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么在升级前禁用此 Quirk 并完成映射，要么 [从 Windows 进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧版本。

:::

### Scheme

与旧式启动（即 10.4-10.6）相关的设置。大多数人可以跳过，但如果你计划启动旧版操作系统，可以参阅以下内容：

::: details 更多深入信息

* **FuzzyMatch**: True
  * 用于忽略 kernelcache 的校验和，转而选择可用的最新缓存。在 10.6 中可能有助于提高许多机器的启动性能
* **KernelArch**: x86_64
  * 设置内核架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要启动需要 32 位内核的旧系统（即 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用它
      * `x86_64` 仍会使用 32 位内核空间，但会在 10.4/10.5 中确保用户空间为 64 位
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**: Auto
  * 设置内核缓存类型，主要用于调试，因此我们建议设为 `Auto` 以获得最佳支持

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
  * 此选项会隐藏启动选择器中的补充条目，例如 macOS 恢复模式和工具。在多磁盘系统上，隐藏辅助条目可能会提高启动性能。你可以在选择器界面按空格键显示这些条目

:::

### Debug

::: tip 信息

有助于调试 OpenCore 启动问题：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**: YES
  * 启用 boot.efi 日志记录，对调试很有用。注意仅支持 10.15.4 及更新版本
* **ApplePanic**: YES
  * 尝试将内核崩溃日志写入磁盘
* **DisableWatchDog**: YES
  * 禁用 UEFI 看门狗，可能有助于解决早期启动问题
* **DisplayLevel**: `2147483650`
  * 显示更多调试信息，需要 OpenCore 的 DEBUG 版本
* **SysReport**: NO
  * 用于转储 ACPI 表等调试用途
  * 注意这仅适用于 OpenCore 的 DEBUG 版本
* **Target**: `67`
  * 显示更多调试信息，需要 OpenCore 的 DEBUG 版本

这些值是根据 [OpenCore 调试](../troubleshooting/debug.md) 中计算出的值设定的

:::

### Security

::: tip 信息

安全设置不言自明，**不要跳过**。我们会修改以下选项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，让 OpenCore 根据你的 SMBIOS 自动设置正确的值。下一页会详细介绍此设置。 |
| Vault | Optional | 这是一个单词，并不是可以省略此设置的意思。如果不设为 Optional，你会后悔的；注意区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**: YES
  * 允许使用 `CTRL+Enter` 和 `CTRL+Index` 在启动选择器中设置默认启动设备
* **ApECID**: 0
  * 用于生成个性化的安全启动标识符；目前由于 macOS 安装程序中的 bug，此 Quirk 并不可靠，因此强烈建议保持默认值。
* **AuthRestart**: NO
  * 为 FileVault 2 启用认证重启，以便重启时无需输入密码。这可以被视为安全风险，因此是可选的
* **BlacklistAppleUpdate**: YES
  * 用于阻止固件更新，作为额外一层保护；因为 macOS Big Sur 不再使用 `run-efi-updater` 变量

* **DmgLoading**: Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**: `6`
  * 显示更多调试信息，需要 OpenCore 的 DEBUG 版本
* **Vault**: `Optional`
  * 我们不会涉及 Vault 功能，因此可以忽略；**如果此项设为 Secure，你将无法启动**
  * 这是一个单词，并不是可以省略此设置的意思。如果不将其设为 `Optional`，你会后悔的；注意区分大小写
* **ScanPolicy**: `0`
  * `0` 允许你看到所有可用磁盘，详情请参阅 [安全性](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 一节。**如果保持默认值，将无法从 USB 设备启动**
* **SecureBootModel**: Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅 [安全性](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 一节。
  * 注意：在已安装系统上升级 OpenCore 的用户可能会遇到早期启动失败。要解决此问题，请看这里：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认值）。

### Tools

用于运行 shell 等 OC 调试工具，ProperTree 的快照功能会自动帮你添加它们。

### Entries

用于指定 OpenCore 无法自动找到的特殊启动路径。

这里不会介绍，更多信息请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值即可满足我们的需要。更多信息见深入说明部分

:::

::: details 更多深入信息

Booter 路径，主要用于修改界面

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black
  * `BFBFBF00`：Light Gray

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户有关

:::

::: details 更多深入信息

* **rtc-blacklist**: <>
  * 与 RTCMemoryFixup 配合使用，更多信息请看这里：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式，在启动时显示滚动的后台文本，而不是 Apple 标志和进度条。对任何黑苹果玩家来说这都是无价的，因为它能让你看到启动过程的内部情况，并帮助你定位问题、有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，从而在内核崩溃时防止重启。这样你*或许*能收集到一些有用信息，顺着线索排除故障。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉操作系统在内核崩溃时同时打印符号。这能让你更清楚地了解是什么导致了崩溃。 |
| **npci=0x3000** | 禁用与 `kIOPCIConfiguratorPFM64` 和 `gIOPCITunnelledKey` 有关的一些 PCI 调试功能。这是在 BIOS 中启用 Above 4G Decoding 的替代方案。除非 BIOS 中没有该选项，否则不要使用。当因 PCI 通道的 IRQ 冲突而卡在 `[PCI configuration begin]` 时需要它。[来源](https://opensource.apple.com/source/IOPCIFamily/IOPCIFamily-370.0.2/IOPCIBridge.cpp.auto.html) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **agdpmod=pikera** | 用于在某些 Navi GPU（RX 5000 和 6000 系列）上禁用板卡 ID 检查，否则会出现黑屏。**没有 Navi 显卡时不要使用**（即 Polaris 和 Vega 显卡不应使用此项） |
| **-radcodec** | 用于允许官方不受支持的 AMD GPU（通过伪装）使用硬件视频编码器 |
| **radpg=15** | 用于禁用某些电源门控模式，有助于正确初始化基于 AMD Cape Verde 的 GPU |
| **unfairgva=1** | 用于修复受支持的 AMD GPU 上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 上为 Maxwell 和 Pascal 显卡启用 NVIDIA Web 驱动 |

* **csr-active-config**: `00000000`
  * 用于设置“系统完整性保护”（SIP）。通常建议在恢复模式中通过 `csrutil` 修改此值。
  * csr-active-config 默认值为 `00000000`，这会启用系统完整性保护。你可以选择多种不同的值，但总的来说，为了获得最佳安全性，我们建议保持启用。更多信息请参见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**: `No`
  * 用于阻止 Apple 的固件更新包安装并打乱启动顺序；这一点很重要，因为这些面向 Mac 的固件更新在非 Apple 硬件上无法工作。

* **prev-lang:kbd**: <>
  * 非拉丁键盘所需，格式为 `lang-COUNTRY:keyboard`；建议留空，不过你也可以自行指定（**Sample 配置中的默认值为俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为 String 类型，这样就能直接输入 `en-US:0`，而不必转换为十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空变量（例如 `<>`），这样在首次启动时会强制显示语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

::: tip 信息

强制重写 NVRAM 变量。请注意，`Add` **不会覆盖** NVRAM 中已存在的值，因此 `boot-args` 之类的值应保持不动。我们会修改以下选项：

| Quirk | 启用 |
| :--- | :--- |
| WriteFlash | YES |

:::

::: details 更多深入信息

* **LegacySchema**
  * 用于分配 NVRAM 变量，与 `OpenVariableRuntimeDxe.efi` 配合使用。仅无原生 NVRAM 的系统需要

* **WriteFlash**: YES
  * 允许对所有添加的变量写入闪存。

:::

## PlatformInfo

![PlatformInfo](../images/config/config-universal/iMacPro-smbios.png)

::: tip 信息

要设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在本例中，我们会选择 MacPro7,1 SMBIOS，不过某些 SMBIOS 与特定 GPU 搭配时效果会比其他型号更好：

* MacPro7,1：AMD Polaris 及更新型号
  * 注意，MacPro7,1 仅适用于 macOS 10.15，即 Catalina 及更新版本
* iMacPro1,1：NVIDIA Maxwell 和 Pascal，或 AMD Polaris 及更新型号
  * 如果你需要 High Sierra 或 Mojave，请使用这个型号；否则请使用 MacPro7,1
* iMac14,2：NVIDIA Maxwell 和 Pascal
  * 如果你在 iMacPro1,1 上配合 NVIDIA GPU 安装 Web 驱动后出现黑屏，请使用这个型号
* MacPro6,1：AMD GCN GPU（受支持的 HD 和 R5/R7/R9 系列）

运行 GenSMBIOS，选择选项 1 下载 MacSerial，再选择选项 3 选取 SMBIOS。输出的内容类似于：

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

`Type` 部分会被复制到 Generic -> SystemProductName。

`Serial` 部分会被复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分会被复制到 Generic -> MLB。

`SmUUID` 部分会被复制到 Generic -> SystemUUID。

`Apple ROM` 部分会被复制到 Generic -> ROM。

我们将 Generic -> ROM 设置为 Apple ROM（从真实 Mac 转储得到）、网卡的 MAC 地址，或者任意随机 MAC 地址（可以直接使用 6 个随机字节；本指南中我们使用 `11223300 0000`）。安装完成后，请按照 [修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面所述，查找你真实的 MAC 地址。

**请记住，你需要一个无效的序列号！在 [Apple 的保修覆盖检查页面](https://checkcoverage.apple.com) 输入序列号时，你应该会看到类似“Unable to check coverage for this serial number.”的提示。**

**Automatic**：YES

* 根据 Generic 小节而不是 DataHub、NVRAM 和 SMBIOS 小节生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**: NO
  * 用于 EFI 分区不是 Windows 磁盘上第一个分区的情况

* **MaxBIOSVersion**: NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及更新版本中的固件更新，主要适用于正版 Mac。

* **ProcessorType**: `0`
  * 设为 `0` 可自动检测类型，不过如有需要也可覆盖此值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**: YES
  * 将供应商字段替换为 Acidanthera；在大多数情况下，使用 Apple 作为供应商并不安全

* **SystemMemoryStatus**: Auto
  * 设置 SMBIOS 信息中的内存是否为焊接式，仅影响外观，因此我们建议 `Auto`

* **UpdateDataHub**: YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**: YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**: YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**: Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；对于需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本，请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 的情况下设为 `Custom`，还会禁用向“非 Apple”操作系统注入 SMBIOS；不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi.png)

**ConnectDrivers**: YES

* 强制加载 .efi 驱动，改为 NO 将自动连接所添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都会自行连接。例如某些文件系统驱动可能不会加载。

### Drivers

在此处添加你的 .efi 驱动。

这里只应保留以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在设置 NVRAM 之前提前加载驱动；使用传统 NVRAM 时，仅应为 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只会从 macOS Big Sur 及更新版本加载 APFS 驱动。如果你要启动 macOS Catalina 或更旧版本，可能需要设置新的最低版本/日期。
不进行设置可能会导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更旧版本使用 HFS 而不是 APFS。如果启动旧版 macOS，可以跳过这一节。

::: tip APFS Versions

如果更改最低版本，MinVersion 和 MinDate 两项都需要设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关；对我们来说会忽略（保持默认）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 和 Audio 小节的进一步用法，请参见安装后页面：[添加 GUI 和启动提示音](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与 boot.efi 键盘直通有关，用于 FileVault 和热键支持。因为我们用不到这些 Quirks，所以全部保持默认值。更多详情请看这里：[安全性与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的显示输出相关；因为我们用不到这些 Quirks，所以全部保持默认值。

::: details 更多深入信息

| 输出项 | 值 | 备注 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、旧式 Mac 和 FileVault 用户有关。更多详情请看这里：[安全性与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境中的 Quirks 相关；我们会修改以下选项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **DisableSecurityPolicy**: NO
  * 禁用固件中的平台安全策略，建议用于在关闭 Secure Boot 后仍不允许加载第三方固件驱动的有缺陷固件。
  * 如果运行在 Microsoft Surface 设备上，建议启用此选项

* **RequestBootVarRouting**: YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要它，并且建议在所有系统上启用，以便正确安装更新、让“启动磁盘”控制面板正常工作等。

* **UnblockFsConnect**: NO
  * 某些固件会以“按驱动（By Driver）”模式打开分区句柄，导致文件系统协议无法安装。主要与未列出磁盘的 HP 系统有关

:::

### ReservedMemory

用于保留某些内存区域，不让操作系统使用；主要适用于 Sandy Bridge iGPU 或内存有故障的系统。本指南不介绍此 Quirk 的用法。

## 清理

现在你可以保存文件，并将其放入 EFI 下的 EFI/OC 中。

如果遇到启动问题，请务必先阅读 [故障排查部分](../troubleshooting/troubleshooting.md)；如果问题仍未得到解答，我们还有许多资源可供你使用：

* [AMD OS X Discord](https://discord.gg/EfCYAJW)
* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)

## AMD BIOS 设置

* 注意：这些选项大多数可能并不存在于你的固件中；我们建议尽可能对照设置，但如果 BIOS 中没有很多选项，也不必过于担心

### 禁用

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* Compatibility Support Module (CSM)（**大多数情况下必须关闭；启用此选项时常见 `gIO` 等 GPU 错误/卡住**）
* IOMMU

### 启用

* Above 4G Decoding（**此项必须开启；如果找不到该选项，则在 boot-args 中添加 `npci=0x3000`。不要同时启用此选项和 npci。**）
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择 "Other OS"）
* SATA Mode: AHCI

# 完成这些之后，我们还需要编辑几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
