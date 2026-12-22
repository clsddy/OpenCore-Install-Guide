# 笔记本 Broadwell

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.10, Yosemite |
| 最后支持的系统 | macOS 12 Monterey |
| 注意 | 有关 Ventura 的信息，请参阅 [macOS 13 Ventura](../extras/ventura.md#dropped-cpu-support) |

## 起点

制作一个 config.plist 看起来可能很难，其实并不难。它只是需要花点时间，而本指南会告诉你如何配置每一项，不会让你无从下手。这也就意味着，如果你遇到问题，请回头检查你的配置是否正确。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须定义**，OpenCore 不会回退到任何默认值，所以**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **Sample.plist 不能直接拿来用**，你必须根据自己的系统进行配置
* **不要使用配置工具（CONFIGURATORS）**，这些工具很少尊重 OpenCore 的配置，甚至有些（比如 Mackie's 的）还会添加 Clover 的属性并破坏 plist！

说了这么多，再快速提醒一下我们需要的工具：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用的 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在配置 OpenCore 之前请多读几遍本指南，确保配置正确。请注意，截图不一定是最新的，所以请务必阅读截图下方的文字；如果文字里没有提到，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/broadwell/acpi.png)

### Add

::: tip 信息

这里是为你系统添加 SSDT 的地方。它们对**引导 macOS** 非常重要，并且有很多用途，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的系统，**它甚至是启动所必需的**。制作 SSDT 的指南见这里：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 在 Haswell 及更新平台上启用原生 CPU 电源管理，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl)** | 创建一个桩（stub）以便 VoodooI2C 连接；如果 VoodooI2C 无法正常工作，可以改用 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要此项 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |

注意，你**不应**把你生成的 `DSDT.aml` 添加到这里，它已经在你的固件里了。所以如果存在该条目，请在 `config.plist` 中以及 EFI/OC/ACPI 目录下将其移除。

如果你想深入了解如何转储（dump）DSDT、如何制作这些 SSDT 以及如何编译它们，请查看 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 扩展名为 **.aml**（Assembled，即汇编后的成品），需要放入 `EFI/OC/ACPI` 文件夹，并且同样**必须**在配置文件的 `ACPI -> Add` 中指定。

:::

### Delete

用于阻止某些 ACPI 表加载，对我们来说可以忽略此项。

### Patch

::: tip 信息

这一节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的某些部分。对我们来说，需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时这是必需的，因为我们要把所有 OSI 调用重定向到该 SSDT；**如果你使用的是 SSDT-GPIO，则不需要此项**

| Comment | String | 将 _OSI 改为 XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks

与 ACPI 相关的设置，我们用不到这些 Quirks，全部保持默认即可。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

这一节专门介绍与使用 OpenRuntime（AptioMemoryFix.efi 的替代品）对 boot.efi 打补丁相关的 Quirks。

### MmioWhitelist

这一节用于允许将通常被忽略的内存空间直通给 macOS，与 `DevirtualiseMmio` 配合使用时很有用。

### Quirks

::: tip 信息
与 boot.efi 打补丁和固件修复相关的设置，对我们来说保持默认即可。
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: YES
  * 修复 UEFI 运行时服务，例如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**: YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 信息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**: YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用，Gigabyte 主板需要它来解决早期的内核崩溃（kernel panic）

:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/broadwell/DeviceProperties.png)

### Add

从映射（map）中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

这一节依据 WhateverGreen 的 [帧缓冲补丁指南（Framebuffer Patching Guide）](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于设定重要的 iGPU 属性。

config.plist 中默认并没有这一节，因此你需要手动创建它。

配置 iGPU 时，下面的表格应该能帮你找到合适的值。以下是对部分值的说明：

* **AAPL,ig-platform-id**
  * 在内部用于设置 iGPU
* **Type**
  * 该条目是推荐用于笔记本（即带内置显示屏），还是用于 Intel NUC（即独立的小主机）

设置 iGPU 属性时一般遵循以下步骤。如果表格下方的配置说明有不同说法，请以说明为准：

1. 初次配置 config.plist 时，只需设置 AAPL,ig-platform-id —— 通常这就足够了
2. 如果启动后没有得到图形加速（显存显示为 7MB，Dock 背景为纯色），那么你很可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | Type | Comment |
| ------------------- | ---- | ------- |
| **`06002616`** | 笔记本 | Broadwell 笔记本推荐值 |
| **`02001616`** | NUC | Broadwell NUC 推荐值|

#### 配置说明

* 对于 HD 5600，需要将 `device-id` 伪造为 `26160000`：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | data | 26160000

* 在某些情况下，如果你无法在 UEFI Setup 中把这些显卡的 DVMT-prealloc 设置为 96MB 或更高，可能会遇到内核崩溃。通常它们被配置为 32MB 的 DVMT-prealloc，这种情况下请将以下值添加到你的 iGPU 属性中：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于应用 AppleALC 的音频注入，你需要自行查清主板使用的是哪个声卡编解码器（codec），并与 AppleALC 的 layout 相匹配。[AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 目前我们用不到此属性，你可以直接删除它

对我们来说，我们改用启动参数 `alcid=xxx` 来实现这一点。`alcid` 会覆盖所有其他已有的 layout-id。更多信息请参阅[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### Delete

从映射中移除设备属性，对我们来说可以忽略此项。

## Kernel

![Kernel](../images/config/config-universal/kernel-legacy-XCPM.png)

### Add

在这里我们指定要加载哪些 kext、以何种顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保留 ProperTree 已经做好的设置，不过对于 32 位 CPU 请参见下文：

::: details 更多深入信息

你需要记住的最重要的一点是：

* 加载顺序
  * 记住，任何插件都应在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 的用户可以按 **Cmd/Ctrl + Shift + R** 以正确的顺序添加全部 kext，无需手动逐个输入。

* **Arch**
  * 该 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 不言自明，启用或禁用该 kext
* **ExecutablePath**
  * 实际可执行文件的路径隐藏在 kext 内部，你可以通过右键点击并选择 `Show Package Contents` 来查看你的 kext 使用的是什么路径。通常它们是 `Contents/MacOS/Kext`，但有些 kext 的子 kext 隐藏在 `Plugin` 文件夹下。请注意，仅含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 你的 kext 将被注入的最低内核版本，可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 你的 kext 将被注入的最高内核版本，可能的值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * kext 内部隐藏的 `info.plist` 的路径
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

用于伪造不受支持的 CPU，例如 Pentium 和 Celeron

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### Force

用于从系统卷加载 kext，仅适用于较旧的操作系统（其中某些 kext 不在缓存中，例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### Block

阻止某些 kext 加载。与我们无关。

### Patch

同时对内核和 kext 打补丁。

### Quirks

::: tip 信息

与内核相关的设置，我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | NO | 如果运行 10.10 或更旧系统且无法在 BIOS 中禁用 `CFG-Lock`，则需要此项 |
| AppleXcpmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 如果运行 macOS 11.3+，请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: NO
  * 仅在无法在 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早的平台在运行 10.10 或更旧系统时需要此项
* **AppleXcpmCfgLock**: YES
  * 仅在无法在 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**: NO
  * 在 UpdateSMBIOSMode 设为 `Custom` 时执行 GUID 补丁。通常与 Dell 笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式下启用此 Quirk，还会禁用向“非 Apple”操作系统的 SMBIOS 注入；不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**: YES
  * 用于在无法于 BIOS 中禁用 VT-D，或需要为其他操作系统保留 VT-D 时绕过它；这是比 `dart=0` 好得多的替代方案，因为在 Catalina 中 SIP 可以保持开启
* **DisableIoMapperMapping**: NO
  * 如果在启用 VT-D 且安装内存超过 16GB 时遇到 Wi-Fi/以太网/Thunderbolt 问题，则需要此项。此 Quirk 需要一个移除了 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**: YES
  * 让 Lilu 等 kext 在不需要 `keepsyms=1` 的情况下也能获得更稳定的表现
* **DisableRtcChecksum**: NO
  * 防止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后出现 BIOS 重置或被送入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对使用非 Apple/非 Fenvi 网卡时遇到接力（Continuity）问题的用户有帮助
* **LapicKernelPanic**: NO
  * 禁用 AP 核心 lapic 中断引发的内核崩溃，通常 HP 系统需要它。Clover 中的等效选项是 `Kernel LAPIC`
* **LegacyCommpage**: NO
  * 解决 macOS 中 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（如 Prescott）相关
* **PanicNoKextDump**: YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**: YES
  * 有助于修复 macOS Catalina 中 Apple 驱动程序在电源状态变化时导致的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**: `-1`
  * 以微秒为单位设置 SSD 上 APFS 文件系统的 TRIM 超时时间，仅适用于 macOS 10.14 及更新版本且使用有问题的 SSD 的情况。
* **XhciPortLimit**: YES
  * 实际上这是“15 个端口限制”补丁，不要依赖它，因为它并不是解决 USB 问题的可靠方案。请尽可能制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么先禁用此 Quirk 并做好映射再升级，要么[在 Windows 中制作映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧的版本。

这样建议的原因是 UsbInjectAll 重新实现了 macOS 的内置功能，却没有经过恰当的电流调节（current tuning）。更干净的做法是用一个仅含 plist 的 kext 来描述你的端口，这样不会浪费运行时内存等等。

:::

### Scheme

与旧式引导（如 10.4-10.6）相关的设置。大多数人可以跳过；不过如果你打算引导旧版 OS，可以看下面：

::: details 更多深入信息

* **FuzzyMatch**: True
  * 用于忽略 kernelcache 的校验和，转而选用可用的最新缓存。在 10.6 上可帮助提高许多机器的启动性能
* **KernelArch**: x86_64
  * 设置内核的架构类型，可在 `Auto`、`i386`（32 位）和 `x86_64`（64 位）之间选择。
  * 如果你引导的是需要 32 位内核的旧版 OS（如 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用它
      * 在 10.4/5 中，`x86_64` 仍然使用 32 位内核空间，但会确保 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**: Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐使用 `Auto` 以获得最佳支持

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

* **HideAuxiliary**: YES
  * 此选项会在启动选择器中隐藏补充条目，例如 macOS 恢复模式和工具。在多磁盘系统中，隐藏辅助条目可能提升启动速度。你可以在启动选择器中按空格键显示这些条目

:::

### Debug

::: tip 信息

有助于调试 OpenCore 的启动问题（除 `DisplayDelay` 之外，我们将修改所有项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**: YES
  * 启用 boot.efi 日志记录，便于调试。注意仅支持 10.15.4 及更新版本
* **ApplePanic**: YES
  * 尝试将内核崩溃记录到磁盘
* **DisableWatchDog**: YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**: `2147483650`
  * 显示更多调试信息，需要 DEBUG 版本的 OpenCore
* **SysReport**: NO
  * 有助于调试，例如转储 ACPI 表
  * 注意此项仅限 DEBUG 版本的 OpenCore
* **Target**: `67`
  * 显示更多调试信息，需要 DEBUG 版本的 OpenCore

这些值是基于 [OpenCore 调试](../troubleshooting/debug.md) 中计算出的结果

:::

### Security

::: tip 信息

安全设置不言自明，**不要跳过**。我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，让 OpenCore 自动设置与你 SMBIOS 对应的正确值。下一节会更详细地介绍此设置。 |
| Vault | Optional | 这是一个单词值，“Optional”并不是说可以省略此项。如果不设为 Optional，你会后悔的，注意此项区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**: YES
  * 允许在启动选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**: 0
  * 用于获取个性化安全启动标识符；目前由于 macOS 安装程序中的 bug，此 Quirk 并不可靠，因此我们强烈建议保持默认。
* **AuthRestart**: NO
  * 为 FileVault 2 启用经过认证的重启，这样重启时无需输入密码。这可能被视为安全风险，因此是可选项
* **BlacklistAppleUpdate**: YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 不再使用 `run-efi-updater` 变量

* **DmgLoading**: Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**: `6`
  * 显示更多调试信息，需要 DEBUG 版本的 OpenCore
* **Vault**: `Optional`
  * 我们不会涉及 Vault 功能，可以忽略，**如果设为 Secure，你将无法启动**
  * 这是一个单词值，“Optional”并不是说可以省略此项。如果不设为 `Optional`，你会后悔的，注意此项区分大小写
* **ScanPolicy**: `0`
  * `0` 允许你看到所有可用的驱动器，详情请参阅 [Security](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 小节。**如果保持默认值，将无法从 USB 设备启动**
* **SecureBootModel**: Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅 [Security](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 小节。
  * 注意：用户可能会发现，在已安装的系统上升级 OpenCore 会导致早期启动失败。解决办法请见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OC 调试工具（例如 shell），ProperTree 的快照（snapshot）功能会帮你添加这些内容。

### Entries

用于指定 OpenCore 无法自然找到的非常规启动路径。

此处不展开介绍，更多信息请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### Add

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的 UI 缩放，默认值对我们来说即可。更多信息见深入说明部分

:::

::: details 更多深入信息

Booter 路径，主要用于修改 UI

* **DefaultBackgroundColor**: boot.efi 使用的背景颜色
  * `00000000`: Syrah Black（黑色）
  * `BFBFBF00`: Light Gray（浅灰色）

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户相关

:::

::: details 更多深入信息

* **rtc-blacklist**: <>
  * 与 RTCMemoryFixup 配合使用，更多信息请见：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），启动时不再显示 Apple 标志和进度条，而是滚动显示幕后的所有文本。它对任何黑苹果用户都极其宝贵，因为它让你得以一窥启动过程，并帮助你定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止在内核崩溃时自动重启。这样一来你就可以*有望*从中收集一些有用的信息，沿着线索排查并跨过这些问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉系统在内核崩溃时同时打印符号。这能为查清导致崩溃的根本原因提供更多有用的线索。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs) 以确定你的系统应使用哪个 layout。更多信息请参阅[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **与 GPU 相关的 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除 Intel 核显之外的所有其他 GPU，适合那些想运行较新版本 macOS 但自己的 dGPU 不受支持的用户 |

* **csr-active-config**: `00000000`
  * “系统完整性保护”（SIP）的设置。一般建议通过恢复分区中的 `csrutil` 来修改它。
  * csr-active-config 默认值为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总体而言，为了最佳安全性，我们建议保持启用。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**: `No`
  * 用于防止 Apple 的固件更新包被安装并打乱启动顺序；这很重要，因为这些固件更新（是为 Mac 准备的）在非 Mac 上并不起作用。

* **prev-lang:kbd**: <>
  * 非拉丁键盘需要此项，格式为 `lang-COUNTRY:keyboard`；虽然可以指定，但建议保持留空（**Sample 配置中的默认值为俄语**）：
  * 美式：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为 String 类型，这样你就可以直接输入 `en-US:0`，而不必转换成十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空白变量（例如 `<>`），这样首次启动时会强制显示语言选择器。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### Delete

强制重写 NVRAM 变量。请注意，`Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这样的值应保持不动。

* **LegacySchema**
  * 用于分配 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅适用于没有原生 NVRAM 的系统

* **WriteFlash**: YES
  * 允许将所有添加的变量写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/broadwell/smbios.png)

::: tip 信息

为了配置 SMBIOS 信息，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Broadwell 示例中，我们选择的是 MacBookPro12,1 的 SMBIOS。典型的对应关系如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 |
| :--- | :--- | :--- | :--- |
| MacBook8,1 | 双核 7W（低端） | iGPU: HD 5300 | 12" |
| MacBookAir7,1 | 双核 15W | iGPU: HD 6000 | 11" |
| MacBookAir7,2 | 双核 15W | iGPU: HD 6000 | 13" |
| MacBookPro12,1 | 双核 28W（高端） | iGPU: Iris 6100 | 13" |
| MacBookPro11,2 | 四核 45W | iGPU: Iris Pro 5200 | 15" |
| MacBookPro11,3 | 四核 45W | iGPU: Iris Pro 5200 + dGPU: GT 750M | 15" |
| MacBookPro11,4 | 四核 45W | iGPU: Iris Pro 5200 | 15" |
| MacBookPro11,5 | 四核 45W | iGPU: Iris Pro 5200 + dGPU: R9 M370X | 15" |
| iMac16,1 | NUC 系统 | HD 6000/Iris Pro 6200 |  N/A |

**注意**：MacBook8,1 已在 macOS Monterey 中被舍弃。如果你运行的是 macOS Monterey，请选择其他机型。

运行 GenSMBIOS，选择选项 1 下载 MacSerial，再选择选项 3 选择 SMBIOS。这会给我们类似下面的输出：

```sh
  #######################################################
 #               MacBookPro12,1 SMBIOS Info            #
#######################################################

Type:         MacBookPro12,1
Serial:       C02M9SYJFY10
Board Serial: C02408101J9G2Y7A8
SmUUID:       7B227BEC-660D-405F-8E60-411B3E4EF055
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

我们将 Generic -> ROM 设置为 Apple ROM（从真 Mac 中转储得到）、你网卡的 MAC 地址，或任意随机 MAC 地址（可以就是 6 个随机字节，本指南使用 `11223300 0000`）。安装完成后，请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何找到你真实的 MAC 地址。

**提醒：你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入你的序列号时，你应该会看到类似“Unable to check coverage for this serial number.”这样的提示。**

**Automatic**：YES

* 基于 Generic 小节而非 DataHub、NVRAM 和 SMBIOS 小节来生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**: NO
  * 适用于 EFI 分区不是 Windows 磁盘上第一个分区的情况

* **MaxBIOSVersion**: NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及更新版本中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**: `0`
  * 设为 `0` 自动检测类型，但你也可以按需覆盖此值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**: YES
  * 将厂商字段替换为 Acidanthera，大多数情况下把厂商设为 Apple 并不安全

* **SystemMemoryStatus**: Auto
  * 在 SMBIOS 信息中设置内存是否焊接，纯粹是外观显示，因此我们推荐 `Auto`

* **UpdateDataHub**: YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**: YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**: YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**: Create
  * 用新分配的 EfiReservedMemoryType 替换原有表；对于需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本，请使用 `Custom`
  * 设为 `Custom` 并启用 `CustomSMBIOSGuid` Quirk 时，也会禁用向“非 Apple”操作系统的 SMBIOS 注入；不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-iv-uefi-laptop.png)

**ConnectDrivers**: YES

* 强制连接 .efi 驱动，改为 NO 时会自动连接已添加的 UEFI 驱动。这可以使启动稍微快一点，但并非所有驱动都能自行连接。例如，某些文件系统驱动可能无法加载。

### Drivers

在此添加你的 .efi 驱动。

这里应当只包含以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键 | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动；如果使用传统 NVRAM，仅应为 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只加载 macOS Big Sur 及更新版本的 APFS 驱动。如果你引导的是 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置此项可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而不是 APFS。如果你引导的是较旧版本的 macOS，可以跳过这一节。

::: tip APFS Versions

如果要修改最低版本，MinVersion 和 MinDate 都需要设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关，对我们来说可以忽略（保持默认）。这与 macOS 中的音频支持无关。

* 若要进一步使用 AudioDxe 和 Audio 小节，请参阅安装后页面：[添加图形界面与开机提示音](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与用于 FileVault 和快捷键支持的 boot.efi 键盘直通相关，我们用不到这些 Quirks，全部保持默认即可。更多详情请见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的视觉输出相关，我们用不到这些 Quirks，全部保持默认即可。

::: details 更多深入信息

| 输出项 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示屏<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示屏 |

:::

### ProtocolOverrides

主要与虚拟机、旧款 Mac 和 FileVault 用户相关。更多详情请见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**: YES
  * 用于修复无法在 BIOS 中禁用 MSR_FLEX_RATIO (0x194) 的情况，所有 Skylake 之前的系统都需要此项
* **ReleaseUsbOwnership**: YES
  * 从固件驱动手中释放 USB 控制器的所有权，当固件不支持 EHCI/XHCI Handoff 时需要它。大多数笔记本的固件都很糟糕，所以我们同样需要此项
* **DisableSecurityPolicy**: NO
  * 禁用固件中的平台安全策略，适用于那些即使关闭 Secure Boot 也不允许加载第三方固件驱动的有问题的固件。
  * 如果你使用的是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**: YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要它；为保证系统更新正确安装、“启动磁盘”控制面板正常工作等，建议在所有系统上启用。

* **UnblockFsConnect**: NO
  * 某些固件以 By Driver 模式打开分区句柄从而阻止了它们，导致文件系统协议无法安装。主要与未列出任何驱动器的 HP 系统相关

:::

### ReservedMemory

用于让操作系统避开某些内存区域，主要与 Sandy Bridge 核显或内存有故障的系统相关。本指南不涉及此 Quirk 的使用。

## 收尾

现在你可以保存文件，并将其放入 EFI 分区下的 EFI/OC 目录。

如果你遇到启动问题，请务必先阅读[故障排查部分](../troubleshooting/troubleshooting.md)；如果仍有疑问未得到解答，我们还有很多资源可供你使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会因 LAPIC 导致内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

## Intel BIOS 设置

* 注意：这些选项中的大多数可能并不存在于你的固件中，我们建议尽可能对应设置，但如果很多选项在你的 BIOS 中找不到，也不必过于担心

### 禁用

* 快速启动（Fast Boot）
* 安全启动（Secure Boot）
* 串口/COM 口（Serial/COM Port）
* 并口（Parallel Port）
* VT-d（如果已将 `DisableIoMapper` 设为 YES，则可以启用）
* 兼容性支持模块（CSM）（**大多数情况下必须关闭，启用此项时常见的 GPU 错误/卡顿如 `gIO` 都会出现**）
* Thunderbolt（首次安装时禁用，因为 Thunderbolt 配置不当会引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**此项必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。启用 CFG-Lock 时你的黑苹果将无法启动**）
  * 对于 10.10 及更早版本，还需要启用 AppleCpuPmCfgLock

### 启用

* VT-x
* Above 4G Decoding
* 超线程（Hyper-Threading）
* Execute Disable Bit
* EHCI/XHCI Hand-off
* 操作系统类型：Windows 8.1/10 UEFI Mode（某些主板可能需要改选 "Other OS"）
* DVMT Pre-Allocated（核显显存）：64MB 或更高
* SATA 模式：AHCI

# 到这里完成后，我们还需要修改几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
