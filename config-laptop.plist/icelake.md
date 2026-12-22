# 笔记本 Ice Lake

| 支持项 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | macOS 10.15, Catalina |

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

::: warning

在配置 OpenCore 之前，请不止一次地阅读本指南，并确保配置正确。请注意，截图不一定总是最新的，因此请阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/icelake/acpi.png)

### 添加（Add）

::: tip 信息

这里是你为系统添加 SSDT 的位置。它们对于**启动 macOS** 非常重要，还有许多用途，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等。而在我们的系统上，**它甚至是启动所必需的**。制作 SSDT 的指南见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要几个 SSDT 来恢复 Clover 原先提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 为 Haswell 及更新平台启用原生 CPU 电源管理，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl)** | 创建一个占位桩，以便 VoodooI2C 连接；如果无法让 VoodooI2C 正常工作，可以改用 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要此项 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详情请参阅 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |
| **[SSDT-AWAC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 这就是 [300 系列 RTC 补丁](https://www.hackintosh-forum.de/forum/thread/39846-asrock-z390-taichi-ultimate/?pageNo=2)，大多数 B360、B365、H310、H370、Z390 以及部分 Z370 主板需要它，否则系统无法启动 macOS。当因缺少 Legacy RTC 时钟而导致 AWAC SSDT 不兼容时，替代方案是 [SSDT-RTC0](https://dortania.github.io/Getting-Started-With-ACPI/)。要检查自己是否需要以及该用哪一个，请参见 [ACPI 入门](https://dortania.github.io/Getting-Started-With-ACPI/) 页面。 |
| **[SSDT-RHUB](https://dortania.github.io/Getting-Started-With-ACPI/)** | 用于修复许多 Ice Lake 笔记本上的根设备错误 |

请注意，你**不应**在此处添加自己生成的 `DSDT.aml`，因为它已经存在于你的固件中。因此，如果存在这个条目，请从 `config.plist` 和 EFI/OC/ACPI 中移除它。

对于希望深入了解如何转储 DSDT、制作并编译这些 SSDT 的用户，请参见 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面。** 编译后的 SSDT 扩展名为 **.aml**（Assembled），需要放入 `EFI/OC/ACPI` 文件夹，并且也**必须**在 config 的 `ACPI -> Add` 下进行指定。

:::

### 删除（Delete）

这会阻止某些 ACPI 表加载；对我们来说可以忽略这一项。

### 修补（Patch）

::: tip 信息

这一小节允许我们通过 OpenCore 动态修改 ACPI 的部分内容（DSDT、SSDT 等）。对我们来说，需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时需要此项，因为我们把所有 OSI 调用重定向到这个 SSDT；**如果你使用的是 SSDT-GPIO，则不需要**

| Comment | String | 将 _OSI 改为 XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks

与 ACPI 相关的设置。当我们完全用不到这些 Quirks 时，请将这里的所有选项保持默认值。

## Booter

![Booter](../images/config/config-laptop.plist/icelake/booter.png)

本小节专门介绍与使用 OpenRuntime（AptioMemoryFix.efi 的替代品）修补 boot.efi 有关的 Quirks。

### MmioWhitelist

这一小节允许将通常被忽略的设备直通给 macOS；对我们来说可以忽略这一小节。

### Quirks

::: tip 信息

与 boot.efi 修补和固件修复相关的设置；我们需要修改以下选项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| DevirtualiseMmio | YES |
| EnableWriteUnprotector | NO |
| ProtectMemoryRegions | YES | 仅适用于 Chromebook，用于修复关机/重启触发的内核崩溃。 |
| ProtectUefiServices | YES |
| RebuildAppleMemoryMap | YES |
| SetupVirtualMap | NO |
| SyncRuntimePermissions | YES |
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: YES
  * 修复日期、时间、NVRAM、电源控制等 UEFI 运行时服务
* **DevirtualiseMmio**: YES
  * 减少被占用的内存（Stolen Memory）占用，扩大可用的 `slide=N` 值范围，对修复 Z390 上的内存分配问题很有帮助。在 IceLake 和 Z390 Coffee Lake 上还需要同时启用 `ProtectUefiServices`
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: NO
  * 此 Quirk 和 RebuildAppleMemoryMap 通常会冲突，建议在较新平台上启用后者并禁用此项。
  * 不过，由于某些 OEM 没有使用最新的 EDKII 构建，你可能会发现上述组合会导致早期启动失败。这是因为缺少 `MEMORY_ATTRIBUTE_TABLE`，因此我们建议禁用 RebuildAppleMemoryMap 并启用 EnableWriteUnprotector。更多信息见 [故障排查部分](/troubleshooting/extended/kernel-issues.md#stuck-on-eb-log-exitbs-start)
* **ProtectMemoryRegions**: YES
  * 修复错误映射的 CSM/MMIO 区域的内存类型。所有使用 coreboot UEFI 固件的 Chromebook 都需要。
* **ProtectUefiServices**: YES
  * 保护 UEFI 服务不被固件覆盖，主要与虚拟机、IceLake 和 Z390 系统有关
  * 如果你使用 Z390，**请启用此 Quirk**
* **ProvideCustomSlide**: YES
  * 用于计算 Slide 变量。不过是否需要此 Quirk，取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **RebuildAppleMemoryMap**: YES
  * 生成与 macOS 兼容的内存映射；在某些笔记本 OEM 固件上可能出问题，因此如果遇到早期启动失败，请禁用此项
* **SetupVirtualMap**: NO
  * 修复针对虚拟地址的 SetVirtualAddresses 调用；在 Ice Lake 机器上可能导致早期内核崩溃
* **SyncRuntimePermissions**: YES
  * 修复与 MAT 表的对齐问题，也是在存在 MAT 表时启动 Windows 和 Linux 所必需的，同时也推荐 macOS 启用。主要与 RebuildAppleMemoryMap 用户有关

:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/icelake/DeviceProperties.png)

### 添加（Add）

从映射中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

这一小节通过 WhateverGreen 的 [帧缓冲修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于配置重要的 iGPU 属性。

config.plist 中默认没有这一节的设置，因此你需要手动创建。

配置 iGPU 时，下表可以帮助你找到合适的值。这里解释其中一些值：

* **AAPL,ig-platform-id**
  * 在内部用于设置 iGPU
* **Port Count**
  * 支持的显示器数量

一般来说，设置 iGPU 属性时请遵循以下步骤。如果表格下方的配置说明另有不同要求，则以说明为准：

1. 初次设置 config.plist 时，只需设置 AAPL,ig-platform-id，通常这就足够了
2. 如果启动后没有图形加速（显存只有 7MB，访达和 Dock 背景为纯色），则很可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | Port Count | 备注 |
| ------------------- | ---------- | ------- |
| **`0000528A`** | 6 | 推荐的 G4/G7 值 |

#### 配置说明

* 在某些情况下，如果无法在 UEFI 设置中将这些显卡的 DVMT-prealloc 调高到 256MB，就可能发生内核崩溃。通常它们被配置为 32MB 的 DVMT-prealloc，此时需要将这些值添加到 iGPU 属性中：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| `framebuffer-patch-enable` | Number | `1` |
| `framebuffer-stolenmem` | Data | `00003001` |
| `framebuffer-fbmem` | Data | `00009000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于 AppleALC 音频注入；你需要自行研究主板使用的是哪种编解码器，并对照 AppleALC 的 layout。参见 [AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 由于我们目前不会用到此属性，你可以直接删除它

对我们来说，将改用启动参数 `alcid=xxx` 来完成这一设置。`alcid` 会覆盖所有其他已有的 layout-ID。更多信息见 [安装后阶段页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### 删除（Delete）

从映射中移除设备属性；对我们来说可以忽略这一项。

## Kernel

![Kernel](../images/config/config-universal/kernel-modern-XCPM.png)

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

用于伪装不受支持的 CPU（例如 Pentium 和 Celeron）

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### 强制（Force）

用于从系统卷加载 kext，仅适用于某些 kext 不存在于缓存中的较旧操作系统（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 修补（Patch）

用于同时修补内核和 kext。

### Quirks

::: tip 信息

与内核相关的设置，我们会修改以下选项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AppleXcpmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock` 则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D` 则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 在 macOS 11.3+ 上运行时禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: NO
  * 仅在无法于 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更旧版本时需要此项
* **AppleXcpmCfgLock**: YES
  * 仅在无法于 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**: NO
  * 为设为 `Custom` 的 UpdateSMBIOSMode 执行 GUID 修补。通常与 Dell 笔记本有关
  * 将此项与 UpdateSMBIOSMode 的 Custom 模式同时启用，也会禁用向“非 Apple”操作系统的 SMBIOS 注入；不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**: YES
  * 在 BIOS 中无法禁用 VT-D，或其他操作系统需要 VT-D 时，用它绕过 VT-D；它比 `dart=0` 好得多，因为 Catalina 中可以保持 SIP 开启
* **DisableIoMapperMapping**: NO
  * 如果在启用 VT-D 且安装超过 16GB 内存时遇到 Wi-Fi/以太网/Thunderbolt 问题，则需要此项。此 Quirk 需要一个已移除 Reserved Memory Regions 的 [修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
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
* **SetApfsTrimTimeout**: `-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时时间（微秒），仅适用于 macOS 10.14 及更新版本中有问题的 SSD。
* **XhciPortLimit**: YES
  * 这实际上是 15 端口限制补丁，不要依赖它，因为它并不能保证解决 USB 问题。尽可能创建 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么在升级前禁用此 Quirk 并完成映射，要么 [从 Windows 进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更旧版本。

原因在于 UsbInjectAll 重新实现了 macOS 的内置功能，却没有进行适当的当前调优。只需在一个仅包含 plist 的 kext 中描述你的端口，就干净得多，也不会浪费运行时内存等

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

有助于调试 OpenCore 启动问题（除了 `DisplayDelay` 之外，我们会修改所有项目）：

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
| **alcid=1** | 用于为 AppleALC 设置 layout-id，参见 [受支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs) 来确定你的系统应使用哪个 layout。更多信息见 [安装后阶段页面](https://dortania.github.io/OpenCore-Post-Install/) |
| **-igfxcdc** | 解决 Ice Lake CPU 上基于 Clock ID 的内核崩溃，建议所有用户使用 |
| **-igfxdvmt** | 与上一项类似，用于解决某些固件为 iGPU 内存预留 60MB 而导致内核崩溃的问题 |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除 Intel 集成 iGPU 之外的所有 GPU，适用于那些想运行更新版本 macOS、但 dGPU 不受支持的用户 |
| **-igfxnotelemetryload** | 阻止 iGPU 遥测数据加载。在 Chromebook 等某些笔记本上，iGPU 遥测数据可能导致 macOS 10.15 及更新版本在启动期间冻结，更多信息见 [这里](https://github.com/acidanthera/WhateverGreen#intel-hd-graphics)。 |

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

强制重写 NVRAM 变量。请注意，`Add` **不会覆盖** NVRAM 中已存在的值，因此 `boot-args` 之类的值应保持不动。

* **LegacySchema**
  * 用于分配 NVRAM 变量，与 `OpenVariableRuntimeDxe.efi` 配合使用。仅无原生 NVRAM 的系统需要

* **WriteFlash**: YES
  * 允许对所有添加的变量写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/icelake/smbios.png)

::: tip 信息

要设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 IceLake 示例中，我们选择的是 MacBookAir9,1 SMBIOS；这是为了兼容性而有意这样选的。具体分析如下：

| SMBIOS | CPU 类型 | GPU 类型 | 显示屏尺寸 | Touch ID |
| :--- | :--- | :--- | :--- | :--- |
| MacBookAir9,1 | 双核/四核 12W | iGPU: G4/G7 | 13" | 是 |
| MacBookPro16,2 | 四核 28W | iGPU: G4/G7 | 13" | 是 |

运行 GenSMBIOS，选择选项 1 下载 MacSerial，再选择选项 3 选取 SMBIOS。输出的内容类似于：

```sh
  #######################################################
 #               MacBookAir9,1 SMBIOS Info             #
#######################################################

Type:         MacBookAir9,1
Serial:       C02XG0FDH7JY
Board Serial: C02839303QXH69FJA
SmUUID:       DBB364D6-44B2-4A02-B922-AB4396F16DA8
```

* **注意**：MacSerial 目前不支持 Linux，因此你必须找一台 Windows 或 macOS 机器来生成 MacBookPro16,2 的值

`Type` 部分会被复制到 Generic -> SystemProductName。

`Serial` 部分会被复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分会被复制到 Generic -> MLB。

`SmUUID` 部分会被复制到 Generic -> SystemUUID。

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

![UEFI](../images/config/config-universal/aptio-v-uefi-laptop.png)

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
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **ReleaseUsbOwnership**: YES
  * 从固件驱动手中释放 USB 控制器；当固件不支持 EHCI/XHCI Handoff 时需要。大多数笔记本的固件都很糟糕，因此我们也需要此项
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

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会在 LAPIC 上发生内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

**Dell 用户**：

* Kernel -> Quirk -> CustomSMBIOSGuid -> True
* PlatformInfo -> UpdateSMBIOSMode -> Custom

## Intel BIOS 设置

* 注意：这些选项大多数可能并不存在于你的固件中；我们建议尽可能对照设置，但如果 BIOS 中没有很多选项，也不必过于担心

### 禁用

* Fast Boot
* Secure Boot
* Serial/COM Port
* Parallel Port
* VT-d（如果将 `DisableIoMapper` 设为 YES，则可以启用）
* Compatibility Support Module (CSM)（**大多数情况下必须关闭；启用此选项时常见 `gIO` 等 GPU 错误/卡住**）
* Thunderbolt（初次安装时禁用，因为配置不正确时 Thunderbolt 可能导致问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock (MSR 0xE2 write protection)（**此项必须关闭；如果找不到该选项，则在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。启用 CFG-Lock 时你的黑苹果将无法启动**）

### 启用

* VT-x
* Above 4G Decoding
* Hyper-Threading
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择 "Other OS"）
* DVMT Pre-Allocated(iGPU Memory): 256MB
* SATA Mode: AHCI

# 完成这些之后，我们还需要编辑几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
