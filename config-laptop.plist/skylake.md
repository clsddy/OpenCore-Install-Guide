# 笔记本 Skylake

| 支持情况 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.11, El Capitan |
| 注意 | Skylake 的 iGPU（核显）仅官方支持到 macOS 12 |

## 起点

制作一个 config.plist 看起来可能很难，其实并不难。它只是需要花一些时间，而本指南会告诉你如何配置每一项，不会让你一头雾水。这也意味着，如果你遇到问题，请回头检查你的配置是否正确。使用 OpenCore 时需要注意的主要几点：

* **所有属性都必须定义**，OpenCore 不会回退到任何默认值，所以**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，保持默认值即可。
* **Sample.plist 不能直接照搬使用**，你必须针对自己的系统进行配置
* **不要使用配置器（Configurator）**，这些工具很少会正确遵循 OpenCore 的配置，甚至有些（比如 Mackie's）还会添加 Clover 的属性并损坏 plist！

说了这么多，先快速回顾一下我们需要的工具：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请至少通读两遍本指南，并确保你配置正确。请注意，截图并不总是最新的，所以请阅读图片下方的文字；如果没有任何说明，则保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/skylake/acpi.png)

### 添加（Add）

::: tip 信息

你将在这里为系统添加 SSDT，这些文件对于**引导 macOS** 非常重要，并且有许多用途，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[屏蔽不支持的显卡](../extras/spoof.md)等等。而在我们的系统中，**它们甚至是启动所必需的**。制作方法见指南：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来找回 Clover 原本提供的功能：

| 需要的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 在 Haswell 及更新的平台上启用原生的 CPU 电源管理，更多细节请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，更多细节请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl)** | 创建一个桩（stub）以便 VoodooI2C 可以连接；如果 VoodooI2C 无法正常工作，可以改用 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要这个。 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度调节，更多细节请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要这个。 |

注意，你**不应该**把你生成的 `DSDT.aml` 加到这里，它已经存在于你的固件中。因此如果列表里有它，请从 `config.plist` 的 `ACPI -> Add` 中删除对应条目，并删除 EFI/OC/ACPI 下的该文件。

如果你想深入了解如何导出 DSDT、如何制作这些 SSDT 以及如何编译它们，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 扩展名为 **.aml**（Assembled），需要放入 `EFI/OC/ACPI` 文件夹，并且**必须**同时在 config 的 `ACPI -> Add` 中指定。

:::

### 删除（Delete）

此小节用于阻止某些 ACPI 表（ACPI tables）加载，对我们来说可以忽略。

### 补丁（Patch）

::: tip 信息

此小节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的部分内容。对我们来说，需要以下补丁：

* OSI 重命名
  * 使用 SSDT-XOSI 时必须启用，因为我们把所有 OSI 调用重定向到该 SSDT；**如果你使用的是 SSDT-GPIO，则不需要此项**

| 注释（Comment） | 类型（String） | 将 _OSI 改为 XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks（兼容性设置）

与 ACPI 相关的设置。由于我们不需要这些 Quirks，这里全部保持默认即可。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

此小节专门用于设置与 OpenRuntime（AptioMemoryFix.efi 的替代品）对 boot.efi 打补丁相关的 Quirks。

### MmioWhitelist

此小节用于把通常会被忽略的地址空间放行给 macOS，配合 `DevirtualiseMmio` 使用时很有用。

### Quirks（兼容性设置）

::: tip 信息

与 boot.efi 补丁及固件修复相关的设置。对大多数用户来说保持默认即可。

* **ProtectMemoryRegions**：YES
  * 修复某些 Chromebook 上的关机/重启问题，否则会出现 `AppleEFINVRAM` 内核崩溃（kernel panic）。

:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：YES
  * 用于移除 CR0 寄存器的写保护。
* **ProtectMemoryRegions**：YES
  * 修正被错误映射的 CSM/MMIO 区域的内存类型。所有使用 coreboot UEFI 固件的 Chromebook 都需要启用。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk 取决于调试日志中是否出现 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复对虚拟地址的 SetVirtualAddresses 调用，Gigabyte 主板需要它来解决早期内核崩溃问题
  
:::

## DeviceProperties（设备属性）

![DeviceProperties](../images/config/config-laptop.plist/skylake/DeviceProperties.png)

### 添加（Add）

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

此小节根据 WhateverGreen 的 [帧缓冲补丁指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于设定重要的 iGPU 属性。

config.plist 中默认并没有这一小节，所以你需要手动创建它。

在设置 iGPU 时，下面的表格可以帮助你找到合适的取值。这里解释其中一些取值：

* **AAPL,ig-platform-id**
  * 内部用于配置 iGPU
* **类型（Type）**
  * 表示该条目是推荐用于笔记本（即带内置显示屏的设备），还是用于 Intel NUC（即独立准系统）

一般来说，请按照以下步骤设置你的 iGPU 属性。如果表格下方的配置说明有不同的说法，以说明为准：

1. 初次设置 config.plist 时，只设置 AAPL,ig-platform-id 即可——通常这就足够了
2. 如果启动后没有图形加速（显存显示 7MB，程序坞是纯色背景），那你很可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | 类型 | 说明 |
| ------------------- | ---- | ------- |
| **`00001619`** | 笔记本 | HD 515、HD 520、HD 530、HD 540、HD 550 和 P530 的推荐值 |
| **`00001E19`** | 笔记本 | 如果你使用上面的条目有问题，HD 515 可改用此值 |
| **`00001B19`** | 笔记本 | HD 510 的推荐值 |
| **`00001E19`** | NUC | HD 515 的推荐值 |
| **`02001619`** | NUC | HD 520/530 的推荐值 |
| **`02002619`** | NUC | HD 540/550 的推荐值 |
| **`05003B19`** | NUC | HD 580 的推荐值 |

**注意**：如果引导的是 macOS Ventura，你需要把 [iGPU 伪造](../extras/ventura.md#supported-hardware) 为最接近的 Kaby Lake 型号。

#### 配置说明

* 对于 HD 510，你需要使用 device-id 伪造：

| 键（Key） | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `02190000` |

* 对于 HD 550 和 P530（可能还包括所有 HD P 系列 iGPU），你可能需要使用 `device-id`=`16190000`：

| 键（Key） | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `16190000` |

* 在某些情况下，如果你无法在 UEFI Setup 中把这些显卡的 DVMT-prealloc 设为 64MB 或更高，可能会遇到内核崩溃（kernel panic）。通常它们默认配置为 32MB 的 DVMT-prealloc，这种情况下需要把下列值添加到你的 iGPU 属性中：

| 键（Key） | 类型 | 值 |
| :--- | :--- | :--- |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 应用 AppleALC 音频注入。你需要自行研究主板使用的是哪款声卡芯片（codec），并与 AppleALC 的 layout 对应。[AppleALC 支持的 Codecs](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)
* 目前我们暂时用不到它，你可以直接删除这个属性

对我们来说，我们将改用启动参数 `alcid=xxx` 来实现这一功能。`alcid` 会覆盖所有其他 layout-ID。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### 删除（Delete）

从映射表中移除设备属性，对我们来说可以忽略。

## Kernel（内核）

![Kernel](../images/config/config-universal/kernel-modern-XCPM.png)

### 添加（Add）

在这里我们指定要加载哪些 kext、加载的具体顺序，以及每个 kext 面向的架构。默认情况下我们建议保持 ProperTree 自动生成的内容；不过对于 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要记住的最重要的一点：

* 加载顺序
  * 记住，任何插件（plugin）都应当在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R** 来按正确的顺序添加所有 kext，无需手动逐个输入。

* **Arch**
  * 此 kext 支持的架构
  * 当前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * 隐藏在 kext 内部的实际可执行文件路径，右键点击并选择 `Show Package Contents` 即可查看你的 kext 里是什么路径。通常它们是 `Contents/MacOS/Kext`，但有些 kext 隐藏在 `Plugin` 文件夹下。请注意，仅含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 该 kext 会被注入的最低内核版本，可选值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 该 kext 会被注入的最高内核版本，可选值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * kext 内部隐藏的 `info.plist` 路径
  * 例如：`Contents/Info.plist`
  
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

用于伪造不受支持的 CPU，例如 Pentium 和 Celeron。

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### 强制加载（Force）

用于从系统宗卷加载 kext，仅对较旧的操作系统有意义（这些系统中某些 kext 不在缓存里，例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 补丁（Patch）

同时对内核和 kext 打补丁。

### Quirks（兼容性设置）

::: tip 信息

与内核相关的设置，我们需要修改以下几项：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleXcpmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock`，则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D`，则不需要 |
| LapicKernelPanic | NO | HP 机器需要启用此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 运行 macOS 11.3 及以上版本时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法关闭 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早的平台
    * 注意：Broadwell 及更早的平台在运行 10.10 或更旧系统时需要此项
* **AppleXcpmCfgLock**：YES
  * 仅在 BIOS 中无法关闭 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新的平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 对 UpdateSMBIOSMode 设置为 `Custom` 的情况执行 GUID 补丁。通常与 Dell 笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式时启用此 Quirk 还会阻止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种做法，因为它会破坏 Boot Camp 兼容性。使用风险自负
* **DisableIoMapper**：YES
  * 用于在无法于 BIOS 中关闭 VT-D、或需要保留 VT-D 给其他操作系统时绕过 VT-D。它是比 `dart=0` 好得多的替代方案，因为在 Catalina 中 SIP 可以保持开启
* **DisableIoMapperMapping**：NO
  * 如果你在启用 VT-D 且安装了超过 16GB 内存时遇到 Wi-Fi/以太网/Thunderbolt 问题，则需要此项。此 Quirk 需要移除了 Reserved Memory Regions 的[已修补 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 及其他 kext 在不加 `keepsyms=1` 的情况下也能获得更稳定的性能
* **DisableRtcChecksum**：NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或被送入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对那些使用非 Apple/非 Fenvi 网卡时出现连续互通（Continuity）问题的用户有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 lapic 中断导致的内核崩溃，通常 HP 系统需要启用。Clover 中的等效项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 对 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（如 Prescott）相关
* **PanicNoKextDump**：YES
  * 允许在内核崩溃时读取崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中 Apple 驱动在电源状态切换时导致的内核崩溃，尤其是数字音频相关的问题。
* **SetApfsTrimTimeout**：`-1`
  * 以微秒为单位设置 SSD 上 APFS 文件系统的 trim 超时，仅对存在问题的 SSD 且运行 macOS 10.14 及更新版本时适用。
* **XhciPortLimit**：YES
  * 这实际上是 15 个端口限制的补丁，不要依赖它，因为它并不能保证解决 USB 问题。请尽可能制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成端口映射，要么[在 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧的版本。

原因在于 UsbInjectAll 重新实现了 macOS 的内置功能，却没有针对当前系统进行调优。用一个仅含 plist 的 kext 来直接描述你的端口要干净得多，这样做不会浪费运行时内存等等。

:::

### 方案（Scheme）

与旧版启动（如 10.4-10.6）相关的设置，大多数人可以跳过；如果你打算引导旧版系统，可以看下面：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于忽略 kernelcache 的校验和，转而使用可用的最新缓存。在 10.6 下可以改善许多机器的启动速度
* **KernelArch**：x86_64
  * 设置内核的架构类型，可在 `Auto`、`i386`（32 位）和 `x86_64`（64 位）之间选择。
  * 如果你要引导需要 32 位内核的较旧系统（如 10.4 和 10.5），建议设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的取值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用此项
      * `x86_64` 仍然是 32 位内核空间，但会确保在 10.4/5 中使用 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此为了获得最佳支持我们推荐 `Auto`

:::

## Misc（杂项）

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复分区及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复分区和各类工具。在多磁盘系统中，隐藏辅助条目可以提升启动速度。你可以在选择器界面按空格键显示这些条目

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
  * 启用 boot.efi 日志记录，便于调试。注意此功能仅支持 10.15.4 及更新版本
* **ApplePanic**：YES
  * 尝试将内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **SysReport**：NO
  * 有助于调试，例如导出 ACPI 表
  * 注意此功能仅限于 OpenCore 的 DEBUG 版本
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本

这些数值是根据 [OpenCore 调试](../troubleshooting/debug.md) 中计算出的结果得出的

:::

### 安全（Security）

::: tip 信息

安全设置非常直观，**不要跳过**。我们将修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持 `Default`，OpenCore 会自动设置与你 SMBIOS 对应的正确值。下一页会详细介绍此设置。 |
| Vault | Optional | 这是一个单词，省略这个设置并非可选。如果不设为 Optional 你会后悔的，注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在启动选择器中用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于生成个性化的安全启动标识符，目前由于 macOS 安装器中的一个 bug，此功能并不可靠，所以我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用经过认证的重启，重启时无需输入密码。这可以被视为安全隐患，因此是可选的
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **Vault**：`Optional`
  * 我们不会用到 Vault 功能，可以忽略；**如果设为 Secure 你将无法启动**
  * 这是一个单词，省略这个设置并非可选。如果不把它设为 `Optional` 你会后悔的，注意它区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用磁盘，更多细节请参阅 [Security](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 小节。**保持默认值时将无法从 USB 设备启动**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，更多细节请参阅 [Security](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 小节。
  * 注意：在已安装好的系统上升级 OpenCore 可能会导致早期启动失败。解决方法见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### 串口调试（Serial）

用于串口调试（全部保持默认即可）。

### 工具（Tools）

用于运行 OpenCore 的调试工具，比如 shell。ProperTree 的快照功能会自动为你添加这些条目。

### 条目（Entries）

用于指定 OpenCore 无法自然找到的特殊启动路径。

这里不作介绍，详见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 第 8.6 节。

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值对我们就够用。更多信息见深入信息部分

:::

::: details 更多深入信息

Booter 路径，主要用于界面修改

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black
  * `BFBFBF00`：Light Gray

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

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），引导时不再只显示 Apple 标志和进度条，而是滚动显示所有后台文本。对任何黑苹果玩家都极其宝贵，因为它能让你看到启动过程的内幕，帮助你定位问题、有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，这有助于防止内核崩溃后立即重启。这样你*或许*能收集到一些有用信息，顺着线索找到问题所在。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，让系统在内核崩溃时同时打印符号信息。这能让你更清楚地了解崩溃本身的原因。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的 codecs](https://github.com/acidanthera/applealc/wiki/supported-codecs) 来确认你的具体系统该用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。 |

* **显卡专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除集成 Intel 核显之外的所有其他 GPU，适用于想运行较新版本 macOS 但独立显卡（dGPU）不受支持的用户 |
| **-igfxnotelemetryload** | 阻止 iGPU 遥测（telemetry）加载。在 macOS 10.15 及更高版本上，iGPU 遥测可能导致某些笔记本（如 Chromebook）启动时卡死，更多信息见[这里](https://github.com/acidanthera/WhateverGreen#intel-hd-graphics)。 |

* **csr-active-config**：`00000000`
  * “系统完整性保护”（SIP）的设置。一般建议通过恢复分区中的 `csrutil` 来更改它。
  * csr-active-config 默认为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总的来说为了最好的安全性，我们建议保持启用。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包被安装并打乱启动顺序；这很重要，因为这些（面向真 Mac 的）固件更新在你的机器上无法工作。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要此项，格式为 `lang-COUNTRY:keyboard`；建议留空，不过你也可以自行指定（**Sample 配置中默认是俄语**）：
  * 美式：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改成 String 类型，这样就能直接输入 `en-US:0`，而无需转换成十六进制
  * 提示 2：`prev-lang:kbd` 可以设置为空变量（例如 `<>`），这样首次启动时会强制显示语言选择界面。

| 键（Key） | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

强制重写 NVRAM 变量。请注意，`Add` **不会覆盖** NVRAM 中已存在的值，所以像 `boot-args` 这样的值应留给此处处理。

* **LegacySchema**
  * 用于分配 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅在没有原生 NVRAM 的系统上需要

* **WriteFlash**：YES
  * 为所有添加的变量启用写入闪存。

## PlatformInfo（平台信息）

![PlatformInfo](../images/config/config-laptop.plist/skylake/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Skylake 示例中，我们选择 MacBookPro13,1 这一 SMBIOS。典型的对应关系如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 | Touch ID |
| :--- | :--- | :--- | :--- | :--- |
| MacBook9,1 | 双核 7W（低端） | iGPU: HD 515 | 12" | 否 |
| MacBookPro13,1 | 双核 15W（低端） | iGPU: Iris 540 | 13" | 否 |
| MacBookPro13,2 | 双核 15W（高端） | iGPU: Iris 550 | 13" | 是 |
| MacBookPro13,3 | 四核 45W | iGPU: HD 530 + dGPU: Radeon Pro 450/455 | 15" | 是 |
| iMac17,1 | NUC 系统 | iGPU: HD 530 + R9 290 |  N/A | 否 |

**注意 2**：这些 SMBIOS 在 macOS Ventura 中均已被移除。如果要运行 macOS Ventura，请[使用 Kaby Lake 的 SMBIOS](../extras/ventura.md#supported-smbios)。

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 以选择 SMBIOS。输出大致如下：

```sh
  #######################################################
 #               MacBookPro13,1 SMBIOS Info            #
#######################################################

Type:         MacBookPro13,1
Serial:       C02S3HYWGG7L
Board Serial: C02629102GUGPF7AD
SmUUID:       3508AD44-B67D-4AD7-A109-7955130A1033
```

其中 `Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

Generic -> ROM 可以设置为 Apple 的 ROM（从真 Mac 导出）、你网卡的 MAC 地址，或者任意随机 MAC 地址（6 个随机字节即可，本指南使用 `11223300 0000`）。安装完成后请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面查找你的真实 MAC 地址。

**提醒：你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入你的序列号时，应当得到类似 “Unable to check coverage for this serial number.” 的提示。**

**Automatic**：YES

* 基于 Generic 小节而非 DataHub、NVRAM 和 SMBIOS 小节来生成 PlatformInfo

:::

### Generic（通用）

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 当 EFI 分区不在 Windows 硬盘的最前面时使用

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及以上版本中的固件更新，主要适用于正版 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 表示自动检测类型，不过如有需要可以覆盖此值。可选值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 将厂商字段替换为 Acidanthera，因为大多数情况下以 Apple 作为厂商并不安全

* **SystemMemoryStatus**：Auto
  * 在 SMBIOS 信息中设置内存是否为焊接的，纯属装饰性信息，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换原有表；对于需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本，请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 时将此项设为 `Custom`，还会阻止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种做法，因为它会破坏 Boot Camp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi-laptop.png)

**ConnectDrivers**：YES

* 强制连接 .efi 驱动；改为 NO 时会自动连接已添加的 UEFI 驱动。这能让启动稍微快一点，但并非所有驱动都会自行连接，例如某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在这里添加你的 .efi 驱动。

这里只需要保留以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键（Key） | 类型 | 说明 |
| :--- | :--- | :--- |
| Path | String | 相对于 `OC/Drivers` 目录的文件路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅在使用传统 NVRAM 时对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此处指定。 |

:::

### APFS

默认情况下，OpenCore 只加载 macOS Big Sur 及更新版本中的 APFS 驱动。如果你要引导 macOS Catalina 或更旧的版本，可能需要设置新的最低版本/日期。
不设置此项可能会导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果要引导这些旧版 macOS，可以跳过此小节。

::: tip APFS 版本

如果修改最低版本，MinVersion 和 MinDate 都必须设置。

| macOS 版本 | 最低版本（Min Version） | 最低日期（Min Date） |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置有关，我们这里忽略（保持默认）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 及 Audio 小节的进一步用法，请参见安装后页面：[添加 GUI 与启动音效](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

与用于 FileVault 和快捷键支持的 boot.efi 键盘透传有关，这里全部保持默认，我们不需要这些 Quirks。更多细节见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### 输出（Output）

与 OpenCore 的视觉输出有关，这里全部保持默认，我们不需要这些 Quirks。

::: details 更多深入信息

| 输出（Output） | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 表示 1 倍缩放，适用于普通显示器<br/>`2` 表示 2 倍缩放，适用于 HiDPI 显示器 |

:::

### 协议覆盖（ProtocolOverrides）

主要与虚拟机、旧款 Mac 和 FileVault 用户相关。更多细节见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks（兼容性设置）

::: tip 信息
与 UEFI 环境相关的 Quirks，我们需要修改以下几项：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要供 HP 主板使用 |

:::

::: details 更多深入信息

* **ReleaseUsbOwnership**：YES
  * 从固件驱动中释放 USB 控制器的所有权，当固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，所以我们同样需要此项
* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，适用于某些有缺陷的固件：在这些固件中即使关闭 Secure Boot 也不允许加载第三方固件驱动。
  * 如果运行在 Microsoft Surface 设备上，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要它，并且建议在所有系统上启用以确保更新安装、启动磁盘控制面板等功能正常工作。

* **UnblockFsConnect**：NO
  * 某些固件会以 By Driver 模式打开分区句柄，从而阻止文件系统协议安装。主要与 HP 系统在未列出任何驱动器时相关

:::

### 保留内存（ReservedMemory）

用于把某些内存区域保留起来不供操作系统使用，主要与 Sandy Bridge 的 iGPU 或有内存故障的系统相关。本指南不涉及此 Quirk 的使用。

## 收尾清理

现在你已经可以保存，并把它放到 EFI 分区的 EFI/OC 目录下了。

如果你遇到启动问题，请务必先阅读[故障排查部分](../troubleshooting/troubleshooting.md)；如果仍未能解答你的问题，我们还有大量资源可供使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会在 LAPIC 上出现内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

**Dell 用户**：

 对于 Skylake 及更新的平台：

* Kernel -> Quirk -> CustomSMBIOSGuid -> True
* PlatformInfo -> UpdateSMBIOSMode -> Custom

## Intel BIOS 设置

* 注意：其中大部分选项可能并不存在于你的固件中，我们建议尽可能对照设置，但如果你的 BIOS 中缺少许多选项也不必过于担心

### 禁用（Disable）

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果已将 `DisableIoMapper` 设为 YES，则保持开启即可）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭，开启此选项时经常出现 `gIO` 之类的显卡错误/卡死**）
* Thunderbolt（首次安装时禁用，因为 Thunderbolt 配置不正确时会导致问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭此项；如果找不到该选项，请启用 Kernel -> Quirks 下的 `AppleXcpmCfgLock`。开启 CFG-Lock 时你的黑苹果将无法启动**）

### 启用（Enable）

* VT-x
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type：Windows 8.1/10 UEFI Mode（部分主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated（iGPU 显存）：64MB 或更高
* SATA Mode：AHCI

# 完成上述设置后，我们还需要编辑几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
