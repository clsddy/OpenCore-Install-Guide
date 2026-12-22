# 笔记本 Coffee Lake Plus 与 Comet Lake

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持（[CFL](https://en.wikipedia.org/wiki/Coffee_Lake)） | macOS 10.13, High Sierra |
| 初始 macOS 支持（[CML](https://en.wikipedia.org/wiki/Comet_Lake_(microprocessor))） | macOS 10.15, Catalina |

## 起点

制作 config.plist 看起来可能很难，其实并不难，只是需要花些时间。本指南会告诉你如何配置每一项，不会把你晾在一边。这也意味着，如果你遇到问题，请回头检查你的配置，确保它们都设置正确。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须定义**，OpenCore 没有可回退的默认值，因此**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，保持其默认值即可。
* **Sample.plist 不能原样直接使用**，你必须根据自己的硬件进行配置
* **切勿使用配置器工具（Configurator）**，它们很少尊重 OpenCore 的配置规范，甚至像 Mackie 的这类工具还会添加 Clover 的属性并损坏 plist！

说完这些，再快速提醒一下我们需要的工具：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用的 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请多读几遍本指南，并确保配置正确。请注意，截图并不总是最新的，所以请阅读图片下方的文字；如果文字中没有提到，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/coffeelake-plus/acpi.png)

### 添加（Add）

::: tip 信息

这里是为你系统添加 SSDT 的地方。它们对**引导 macOS**非常重要，用途很多，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等。而对于我们的系统来说，**它们甚至是启动所必需的**。制作指南见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来恢复 Clover 原先提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 允许在 Haswell 及更新平台上使用原生 CPU 电源管理，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl)** | 创建一个存根（stub）以便 VoodooI2C 连接；如果你的 VoodooI2C 无法正常工作，可以尝试改用 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要此项 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |
| **[SSDT-AWAC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 这就是 [300 系列 RTC 补丁](https://www.hackintosh-forum.de/forum/thread/39846-asrock-z390-taichi-ultimate/?pageNo=2)，大多数 B360、B365、H310、H370、Z390 以及部分 Z370 主板都需要它，否则系统无法引导 macOS。当主板缺少 Legacy RTC 时钟而导致 AWAC SSDT 不兼容时，替代方案是 [SSDT-RTC0](https://dortania.github.io/Getting-Started-With-ACPI/)。如需确认是否需要以及该用哪一个，请查看 [ACPI 入门](https://dortania.github.io/Getting-Started-With-ACPI/)页面。 |
| **[SSDT-PMC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 真正的 300 系列主板（非 Z370）不会在 ACPI 中将固件芯片声明为 MMIO，因此 XNU 会忽略 UEFI 内存映射所声明的这片 MMIO 区域。这个 SSDT 可以恢复 NVRAM 支持。**注意第 10 代 CPU 不需要此项**。详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

注意你**不应该**把生成的 `DSDT.aml` 添加到这里，它已经在你的固件中了。如果已经存在，请从 `config.plist` 以及 EFI/OC/ACPI 目录中删除它的条目。

想深入了解如何转储 DSDT、如何制作这些 SSDT 并编译它们，请查看 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译后的 SSDT 扩展名为 **.aml**（Assembled），需要放入 `EFI/OC/ACPI` 文件夹，并且**必须**在配置文件的 `ACPI -> Add` 中声明。

:::

### 删除（Delete）

此小节用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### 修补（Patch）

::: tip 信息

此小节允许我们通过 OpenCore 动态修改 ACPI 的某些部分（DSDT、SSDT 等）。对我们来说，需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时必须这样做，因为我们要把所有 OSI 调用重定向到这个 SSDT；**如果你使用的是 SSDT-GPIO，则不需要此项**

| Comment | String | 将 _OSI 改为 XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks

与 ACPI 相关的设置。我们不需要这些 Quirks，所以这里全部保持默认值即可。

## Booter

![Booter](../images/config/config-universal/hedt-booter.png)

本节专门介绍与使用 OpenRuntime（AptioMemoryFix.efi 的替代品）修补 boot.efi 相关的 Quirks。

### MmioWhitelist

此小节用于允许将通常被忽略的设备直通给 macOS，对我们来说可以忽略。

### Quirks

::: tip 信息
与 boot.efi 修补和固件修复相关的设置。对我们来说，需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| DevirtualiseMmio | YES |
| EnableWriteUnprotector | NO |
| ProtectMemoryRegions| YES | 仅适用于 Chromebook，其他情况保持禁用。 |
| ProtectUefiServices | YES |
| RebuildAppleMemoryMap | YES |
| SyncRuntimePermissions | YES |
:::

::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复 UEFI 运行时服务，例如日期、时间、NVRAM、电源控制等
* **DevirtualiseMmio**：YES
  * 减少被占用的运行时内存（Stolen Memory），扩大 `slide=N` 可选值的范围，对解决 Z390 上的内存分配问题非常有效。在 Ice Lake 和 Z390 Coffee Lake 上还需要同时启用 `ProtectUefiServices`
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**：NO
  * 此 Quirk 与 RebuildAppleMemoryMap 经常冲突，建议在较新的平台上启用后者并禁用此项。
  * 不过，由于部分厂商没有使用最新的 EDKII 构建版本，你可能会发现上述组合会导致早期启动失败。这是因为缺少 `MEMORY_ATTRIBUTE_TABLE`，因此我们建议禁用 RebuildAppleMemoryMap 并启用 EnableWriteUnprotector。更多信息请参见[故障排查章节](/troubleshooting/extended/kernel-issues.md#stuck-on-eb-log-exitbs-start)
* **ProtectMemoryRegions**：YES
  * 为映射错误的 CSM/MMIO 区域修补内存区域类型。所有使用 coreboot UEFI 固件的 Chromebook 都需要此项。
* **ProtectUefiServices**：YES
  * 防止 UEFI 服务被固件覆盖，主要与虚拟机、Ice Lake 和 Z390 系统相关
  * 如果使用的是 Z390，**请启用此 Quirk**
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过此 Quirk 是否必要取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **RebuildAppleMemoryMap**：YES
  * 生成与 macOS 兼容的内存映射；在某些笔记本厂商固件上可能出问题，因此如果遇到早期启动失败请禁用此项
* **SetupVirtualMap**：YES
  * 修复 SetVirtualAddresses 对虚拟地址的调用，Skylake 及更新平台应该不需要。某些固件（如技嘉）可能仍然需要它，否则会发生内核崩溃
* **SyncRuntimePermissions**：YES
  * 修复与 MAT 表的对齐问题，并且在使用 MAT 表时是启动 Windows 和 Linux 所必需的，对 macOS 也推荐启用。主要与使用 RebuildAppleMemoryMap 的用户相关

:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/coffeelake-plus/DeviceProperties.png)

### 添加（Add）

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

此小节依据 WhateverGreen 的 [Framebuffer 修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于设置重要的 iGPU 属性。

config.plist 中默认没有这一小节，因此你需要手动创建它。

设置 iGPU 时，下表可帮助你找到合适的值。下面解释其中一些值：

* **AAPL,ig-platform-id**
  * 在内部用于设置 iGPU
* **Type**
  * 该项是推荐用于笔记本（即带内置显示屏的机型），还是用于 Intel NUC（即独立小主机）

设置 iGPU 属性时一般遵循以下步骤。如果表格下方的配置说明有不同说法，请以说明为准：

1. 初次设置 config.plist 时，只设置 AAPL,ig-platform-id 即可——通常这就足够了
2. 如果启动后发现没有图形加速（显存只有 7MB，Dock 为纯色背景），那么你很可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | 类型 | 说明 |
| ------------------- | ---- | ------- |
| **`0900A53E`** | 笔记本 | UHD 630 的推荐值 |
| **`00009B3E`** | 笔记本 | UHD 620 的推荐值 |
| **`07009B3E`** | NUC | UHD 620/630 的推荐值 |
| **`0000A53E`** | NUC | UHD 655 的推荐值 |

#### 配置说明

* 对于 UHD 630，你通常不需要伪造 `device-id`，因为它本来就是 `0x3E9B`。如果显示的是其他值，可以使用 `device-id`=`9B3E0000`：
  * 你可以在 Windows 的设备管理器中找到 iGPU，打开属性，选择“详细信息”，然后点击“硬件 ID”来查看。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `9B3E0000` |

* Comet Lake CPU 中的 UHD 620 **必须**设置 `device-id`=`9B3E0000`：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| device-id | Data | `9B3E0000` |

* 在某些情况下，如果你无法在 UEFI 设置中把核显的 DVMT-prealloc 设为 64MB 或更高，可能会发生内核崩溃。它们通常默认配置为 32MB 的 DVMT-prealloc，这种情况下请把下列值添加到你的 iGPU 属性中

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于应用 AppleALC 音频注入，你需要自行研究主板使用哪种编解码器，并与 AppleALC 的 layout 相匹配。参见 [AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 目前我们并不使用此属性，你可以直接删除它

对我们来说，将改用启动参数 `alcid=xxx` 来实现这一点。`alcid` 会覆盖所有其他已存在的 layout-ID。更多信息请参见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### 删除（Delete）

从映射表中移除设备属性，对我们来说可以忽略。

## Kernel

![Kernel](../images/config/config-universal/kernel-modern-XCPM.png)

### 添加（Add）

这里用于指定要加载哪些 kext、以什么具体顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保持 ProperTree 的处理结果，不过如果你是 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要记住的主要事项：

* 加载顺序
  * 记住任何插件都应在其依赖项*之后*加载
  * 这意味着像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R** 按正确顺序添加所有 kext，而无需逐个手动输入。

* **Arch**
  * 此 kext 支持的架构
  * 当前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，用于启用或禁用该 kext
* **ExecutablePath**
  * kext 内部实际可执行文件的路径。你可以右键点击并选择 `Show Package Contents`（显示包内容）来查看 kext 的路径结构。通常为 `Contents/MacOS/Kext`，但有些 kext 藏在 `Plugin` 文件夹下。请注意，仅包含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 你的 kext 会被注入的最低内核版本，可能的取值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 你的 kext 会被注入的最高内核版本，可能的取值见下表
  * 例如：OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * kext 内部 `info.plist` 的路径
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

用于伪造不受支持的 CPU，如 Pentium 和 Celeron。使用 Coffee Lake Plus 的读者可以跳过此小节，而使用 Comet Lake CPU 的读者请见下文。

::: details Comet Lake 信息

Comet Lake U62 CPU 需要伪造成 Comet Lake U42，因为 macOS 不支持这些 CPU。你可以在 Windows 的设备管理器中查看自己是否使用 Comet Lake U62 CPU：

1. 进入“处理器”部分
2. 双击其中一个 CPU
3. 点击“详细信息”选项卡
4. 点击“硬件 ID”字段
5. 如果显示 `ACPI\GenuineIntel_-_Intel64_Family_6_Model_166`，则需要进行伪造：

* **Cpuid1Data**：`EC060800000000000000000000000000`
* **Cpuid1Mask**：`FFFFFFFF000000000000000000000000`

在 Linux 上，你可以使用 `lscpu | grep "Model:"`。如果 Model 为 `166`，则需要进行伪造。

另一种检查方式是查看 OpenCore 调试日志：

> 00:023 00:005 OCCPU: Found Intel(R) Core(TM) i5-10210U CPU @ 1.60GHz
>
> 00:028 00:005 OCCPU: Signature A0660 Stepping 0 Model **A6** Family 6 Type 0 ExtModel A ExtFamily 0 uCode C6

如果 Model 为 `A6`，则需要进行伪造。

:::

### 强制加载（Force）

用于从系统卷加载 kext，仅与较旧的操作系统相关，这些系统中某些 kext 不在缓存里（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 屏蔽（Block）

阻止某些 kext 加载。与我们无关。

### 修补（Patch）

同时修补内核和 kext。

### Quirks

::: tip 信息

与内核相关的设置。对我们来说，需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AppleXcpmCfgLock | YES | 如果在 BIOS 中已禁用 `CFG-Lock`，则不需要此项 |
| DisableIoMapper | YES | 如果在 BIOS 中已禁用 `VT-D`，则不需要此项 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更旧系统时需要此项
* **AppleXcpmCfgLock**：YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 对 UpdateSMBIOSMode 设置为 `Custom` 的情况执行 GUID 修补。通常与 Dell 笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 时启用此 Quirk，也可以禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。风险自负
* **DisableIoMapper**：YES
  * 当无法在 BIOS 中禁用 VT-D，或需要为其他操作系统保留 VT-D 时，用于绕过 VT-D。相比 `dart=0` 是更好的替代方案，因为在 Catalina 中仍可保持 SIP 开启
* **DisableIoMapperMapping**：NO
  * 当 VT-D 已启用、内存大于 16GB，并且 Wi-Fi/以太网/Thunderbolt 出现问题时需要此项。此 Quirk 需要一份移除了 Reserved Memory Regions 的[已修补的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 kext 无需 `keepsyms=1` 也能获得更可靠的性能
* **DisableRtcChecksum**：NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启或关机后出现 BIOS 重置或被送入安全模式的用户
* **ExtendBTFeatureFlags** NO
  * 对于使用非 Apple/非 Fenvi 网卡且遇到连续互通（Continuity）问题的用户有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 LAPIC 中断导致的内核崩溃，通常 HP 系统需要。Clover 中的等效选项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 中 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（如 Prescott）相关
* **PanicNoKextDump**：YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 帮助修复 macOS Catalina 中与电源状态变化相关的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**：`-1`
  * 以微秒为单位设置 SSD 上 APFS 文件系统的 trim 超时时间，仅适用于 macOS 10.14 及以上且 SSD 存在兼容问题的情况。
* **XhciPortLimit**：YES
  * 这实际上是“15 端口限制”补丁，不要依赖它，因为它并不是修复 USB 的可靠方案。请尽可能创建 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用此 Quirk 并在升级前完成端口映射，要么[在 Windows 中完成映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

原因是 UsbInjectAll 重新实现了 macOS 内置的功能，却没有针对当前系统做恰当的调优。更干净的做法是用一个仅包含 plist 的 kext 来描述你的端口，这样不会浪费运行时内存等资源。

:::

### Scheme

与旧版系统引导（即 10.4–10.6）相关的设置。大多数人可以跳过，但如果你计划引导旧版系统，可以查看下文：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于忽略 kernelcache 的校验和，转而选择可用的最新缓存。在 10.6 上可以帮助提升许多机器的启动性能
* **KernelArch**：x86_64
  * 设置内核架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要引导需要 32 位内核的旧系统（即 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 决定。支持的取值见下表：
    * 10.4–10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用它
      * `x86_64` 在 10.4/10.5 中仍然使用 32 位内核空间，但会确保 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐 `Auto` 以获得最佳支持

:::

## Misc

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键显示 macOS 恢复模式和其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和各类工具。在多磁盘系统上，隐藏辅助条目可以提升启动性能。你可以在选择器中按空格键显示这些条目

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
  * 启用 boot.efi 日志记录，对调试很有用。注意这仅支持 10.15.4 及更新版本
* **ApplePanic**：YES
  * 尝试将内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **SysReport**：NO
  * 有助于调试，例如转储 ACPI 表
  * 注意这仅限 OpenCore 的 DEBUG 版本使用
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的调试版本

这些数值基于 [OpenCore 调试](../troubleshooting/debug.md) 中计算出的结果

:::

### 安全（Security）

::: tip 信息

安全性部分顾名思义，**不要跳过**。我们会修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，让 OpenCore 自动设置与你 SMBIOS 对应的正确值。下一页会对此设置做更详细的说明。 |
| Vault | Optional | 这是一个单词值，省略此项并不算“可选”。如果不设为 Optional 你会后悔的，注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在启动选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于获取个性化的安全启动标识符。目前由于 macOS 安装程序中的一个 bug，此 Quirk 并不可靠，因此我们强烈建议保持默认值。
* **AuthRestart**：NO
  * 为 FileVault 2 启用认证重启，这样重启时无需输入密码。这可以被视为安全风险，因此是可选的
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 起不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的调试版本
* **Vault**：`Optional`
  * 我们不会涉及 Vaulting，因此可以忽略；**设为 Secure 时你将无法启动**
  * 这是一个单词值，省略此项并不算“可选”。如果不设为 `Optional` 你会后悔的，注意它区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用的驱动器，更多细节请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)章节。**设为默认值将无法从 USB 设备启动**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，更多细节请参阅[安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)章节。
  * 注意：在已安装的系统上升级 OpenCore 可能会导致早期启动失败。解决方法请参见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### 串口（Serial）

用于串口调试（全部保持默认）。

### 工具（Tools）

用于运行 OpenCore 调试工具（如 shell），ProperTree 的快照功能会自动为你添加这些工具。

### 条目（Entries）

用于指定 OpenCore 无法自动发现的不规则启动路径。

本指南不会涵盖这部分内容，更多信息请参见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 的第 8.6 节。

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值对我们来说即可。更多信息见深入小节。

:::

::: details 更多深入信息

Booter Path，主要用于修改界面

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
| **-v** | 启用啰嗦模式（verbose），启动时会滚动显示所有幕后文本，而不是 Apple 标志和进度条。对任何黑苹果玩家来说都极其重要，它能让你了解启动过程的内部细节，并帮助你定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃时自动重启。这样你*或许*能获取一些有用信息，顺着线索排查并越过问题。 |
| **keepsyms=1** | 与 debug=0x100 配套使用，告诉系统在内核崩溃时同时打印符号信息。这能让你更清楚地了解崩溃本身的原因。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs)来确定你的系统应使用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除 Intel 核显之外的所有其他 GPU，适合在较新版本 macOS 上 dGPU 不受支持的用户 |
| **-igfxnotelemetryload** | 阻止 iGPU 遥测加载。在 macOS 10.15 及更高版本上，iGPU 遥测可能导致某些笔记本（如 Chromebook）在启动期间卡死，详情请见[此处](https://github.com/acidanthera/WhateverGreen#intel-hd-graphics)。

* **csr-active-config**：`00000000`
  * “系统完整性保护”（SIP）的设置。一般建议通过恢复分区用 `csrutil` 来修改此项。
  * csr-active-config 默认为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总体而言我们建议保持启用，以获得最佳安全性。更多信息请参见我们的故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包安装并打乱启动顺序；这一点很重要，因为这些（为真 Mac 准备的）固件更新在你的机器上无法正常工作。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要此项，格式为 `lang-COUNTRY:keyboard`。建议留空，不过你也可以自行指定（**示例配置中的默认值是俄语**）：
  * 美式英语：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为 String 类型，这样你可以直接输入 `en-US:0`，而无需转换为十六进制
  * 提示 2：`prev-lang:kbd` 可以设置为空值（例如 `<>`），这样首次启动时会强制显示语言选择界面。

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

强制重写 NVRAM 变量。请注意 `Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这样的值应当另行处理。

* **LegacySchema**
  * 用于指定 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅适用于没有原生 NVRAM 的系统

* **WriteFlash**：YES
  * 为所有添加的变量启用闪存写入。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/coffeelake/smbios.png)

::: tip 信息

设置 SMBIOS 信息时，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Coffee Lake Plus 示例中，我们选择 MacBookPro16,1 的 SMBIOS——这是为了兼容性而特意选择的。具体分类如下（注意以下 SMBIOS 均需要 macOS 10.15 Catalina）：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 | Touch ID |
| :--- | :--- | :--- | :--- | :--- |
| MacBookPro16,1 | 六核/八核 45W | iGPU: UHD 630 + dGPU: 5300/5500M | 15" | 是 |
| MacBookPro16,3 | 四核 15W | iGPU: Iris 645 | 13" | 是 |
| MacBookPro16,4 | 六核/八核 45W | iGPU: UHD 630 + dGPU: 5600M | 15" | 是 |
| Macmini8,1 | NUC 系统 | HD 6000/Iris Pro 6200 |  N/A | 否 |

运行 GenSMBIOS，选择选项 1 下载 MacSerial，再选择选项 3 生成 SMBIOS。会得到类似下面的输出：

```sh
  #######################################################
 #               MacBookPro16,1 SMBIOS Info            #
#######################################################

Type:         MacBookPro16,1
Serial:       C02XG0FDH7JY
Board Serial: C02839303QXH69FJA
SmUUID:       DBB364D6-44B2-4A02-B922-AB4396F16DA8
```

* **注意**：MacSerial 目前不支持 Linux，因此你必须使用 Windows 或 macOS 机器来生成 MacBookPro16,2+ 的数值

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

Generic -> ROM 可以设置为 Apple ROM（从真 Mac 转储得到）、你的网卡 MAC 地址，或任意随机 MAC 地址（6 个随机字节即可，本指南中使用 `11223300 0000`）。安装完成后，请参考 [修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何找到你真实的 MAC 地址。

**再次提醒，你需要一个无效的序列号！在 [Apple 的保修查询页面](https://checkcoverage.apple.com) 输入序列号时，应该会看到类似 "Unable to check coverage for this serial number." 的提示。**

**Automatic**：YES

* 根据 Generic 小节生成 PlatformInfo，而不是通过 DataHub、NVRAM 和 SMBIOS 小节

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 EFI 分区不是 Windows 磁盘上第一个分区的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及更高版本中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 表示自动检测类型，如有需要也可以覆盖此值。可能的值请参见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 将厂商字段替换为 Acidanthera，在大多数情况下把厂商设为 Apple 并不安全

* **SystemMemoryStatus**：Auto
  * 设置 SMBIOS 信息中内存是否为焊接的，纯粹用于展示，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换原有表；对于需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本，请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 的情况下设为 `Custom`，也可以禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi-laptop.png)

**ConnectDrivers**：YES

* 强制连接 .efi 驱动；改为 NO 后会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都能自行连接。例如某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在此处添加你的 .efi 驱动。

此处应该只包含以下驱动：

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

默认情况下，OpenCore 只加载 macOS Big Sur 及更新版本的 APFS 驱动。如果你要引导 macOS Catalina 或更早版本，可能需要设置更低的最低版本/日期。
不设置此项可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果要引导这些较旧的 macOS 版本，可以跳过此小节。

::: tip APFS 版本

如需更改最低版本，MinVersion 和 MinDate 都必须设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 不限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置相关，对我们来说可以忽略（保持默认）。这与 macOS 中的音频支持无关。

* 如需进一步使用 AudioDxe 和音频（Audio）小节，请参阅安装后页面：[添加图形界面与开机提示音](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

与 boot.efi 键盘直通相关，用于 FileVault 和热键支持。这里全部保持默认即可，我们不需要这些 Quirks。详情请见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### 输出（Output）

与 OpenCore 的显示输出相关，这里全部保持默认即可，我们不需要这些 Quirks。

::: details 更多深入信息

| 输出项 | 值 | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 将根据分辨率自动设置<br/>`-1` 保持不修改<br/>`1` 为 1x 缩放，适用于普通显示器<br/>`2` 为 2x 缩放，适用于 HiDPI 显示器 |

:::

### 协议覆盖（ProtocolOverrides）

主要与虚拟机、旧款 Mac 和 FileVault 用户相关。详情请见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，对我们来说需要修改以下内容：

| Quirk | 启用 | 说明 |
| :--- | :--- | :--- |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **ReleaseUsbOwnership**：YES
  * 从固件驱动手中释放 USB 控制器，当固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，所以我们同样需要此项
* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，适用于那些关闭安全启动（Secure Boot）后仍无法加载第三方固件驱动的有 bug 的固件。
  * 如果你使用的是 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要此项，并且建议在所有系统上启用，以确保更新安装、启动磁盘控制面板等功能正常。

* **UnblockFsConnect**：NO
  * 某些固件以 By Driver 模式打开并阻止分区句柄，导致文件系统协议无法安装。主要与未列出任何驱动器的 HP 系统相关

:::

### 保留内存（ReservedMemory）

用于保留某些内存区域不让操作系统使用，主要与 Sandy Bridge 核显或内存有问题的系统相关。本指南不涉及此 Quirk 的使用。

## 收尾清理

现在你可以保存它，并放到 EFI 分区的 EFI/OC 下。

如果你遇到启动问题，请务必先阅读[故障排查章节](../troubleshooting/troubleshooting.md)，如果问题仍未解答，我们还有很多资源可以使用：

* [r/Hackintosh 子版块](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会在 LAPIC 上发生内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

**Dell 用户**：

 对于 Skylake 及更新平台：

* Kernel -> Quirk -> CustomSMBIOSGuid -> True
* PlatformInfo -> UpdateSMBIOSMode -> Custom

## Intel BIOS 设置

* 注意：这些选项中大部分可能并不存在于你的固件中。我们建议尽可能对照设置，但如果 BIOS 中确实没有很多选项，也不必过于担心

### 禁用（Disable）

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果将 `DisableIoMapper` 设为 YES，则可以启用）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭，启用此选项时常见 `gIO` 之类的 GPU 错误/卡顿**）
* Thunderbolt（首次安装时关闭，因为 Thunderbolt 如果设置不正确可能导致问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock (MSR 0xE2 write protection)（**必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。CFG-Lock 开启时你的黑苹果将无法启动**）

### 启用（Enable）

* VT-x
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated(iGPU Memory): 64MB or higher
* SATA Mode: AHCI

# 完成这里之后，我们还需要编辑几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
