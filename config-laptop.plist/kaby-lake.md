# 笔记本 Kaby Lake 与 Amber Lake Y

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | macOS 10.12, Sierra |

## 起点

制作 config.plist 看起来可能很难，其实不然。只是需要花点时间，而本指南会告诉你如何配置每一项，不会让你无从下手。这也意味着，如果你遇到问题，请回头检查你的配置，确认它们是正确的。使用 OpenCore 时需要注意的主要事项：

* **所有属性都必须明确定义**，OpenCore 不会回退到任何默认值，所以**除非明确要求，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认值。
* **Sample.plist 不能直接使用**，你必须根据自己的系统进行配置
* **不要使用配置器（Configurator）**，这些工具很少能正确遵循 OpenCore 的配置规范，甚至像 Mackie's 这样的工具还会添加 Clover 属性并损坏 plist！

说了这些，再快速提醒一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请把本指南多读几遍，并确保设置正确。请注意，截图并不总是最新的，所以请阅读图片下方的文字；如果没有特别说明，就保持默认值。

:::

## ACPI

![ACPI](../images/config/config-laptop.plist/kaby-lake/acpi.png)

### Add

::: tip 信息

这里是你为系统添加 SSDT 的地方。这些 SSDT 对**引导 macOS** 非常重要，用途很多，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[禁用不受支持的 GPU](../extras/spoof.md) 等等。而对于我们的系统来说，**甚至必须有它才能启动**。制作方法见：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

我们需要几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 在 Haswell 及更新平台上启用原生 CPU 电源管理，详见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/)** | 同时修复嵌入式控制器和 USB 供电，详见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-GPIO](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/decompiled/SSDT-GPI0.dsl)** | 创建一个占位（stub）供 VoodooI2C 连接；如果 VoodooI2C 无法正常工作，可以改用 [SSDT-XOSI](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-XOSI.aml)。注意 Intel NUC 不需要此项 |
| **[SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复亮度控制，详见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。注意 Intel NUC 不需要此项 |

注意你**不应该**把你生成的 `DSDT.aml` 添加到这里，它已经在你的固件里了。因此如果存在该条目，请在 `config.plist` 中以及 EFI/OC/ACPI 目录下将其移除。

如果你想深入了解如何转储 DSDT、如何制作这些 SSDT 以及如何编译它们，请参阅[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)**页面**。编译后的 SSDT 扩展名为 **.aml**（Assembled，已汇编），需要放入 `EFI/OC/ACPI` 文件夹，并且**必须**同时在配置文件的 `ACPI -> Add` 下声明。

:::

### Delete

用于阻止某些 ACPI 表加载，我们这里可以忽略。

### Patch

::: tip 信息

本节让我们可以通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的某些部分。我们需要以下内容：

* OSI 重命名
  * 使用 SSDT-XOSI 时必须这样做，因为我们会把所有 OSI 调用重定向到该 SSDT；**如果你使用的是 SSDT-GPIO，则不需要此操作**

| Comment | String | 将 _OSI 改为 XOSI |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `5f4f5349` |
| Replace | Data | `584f5349` |

:::

### Quirks

与 ACPI 相关的设置。我们用不到这些 Quirks，全部保持默认即可。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

本节专门介绍与使用 OpenRuntime（AptioMemoryFix.efi 的替代品）修补 boot.efi 相关的 Quirks。

### MmioWhitelist

本节允许把通常被忽略的内存空间透传给 macOS，与 `DevirtualiseMmio` 配合使用时很有用。

### Quirks

::: tip 信息

与 boot.efi 修补和固件修复相关的设置。对大多数用户而言，保持默认即可。

* **ProtectMemoryRegions**: YES
  * 修复某些 Chromebook 上的关机/重启问题，否则会导致 `AppleEFINVRAM` 内核崩溃。

:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**: YES
  * 修复 UEFI 运行时服务，如日期、时间、NVRAM、电源控制等
* **EnableSafeModeSlide**: YES
  * 允许在安全模式下使用 slide 变量。
* **EnableWriteUnprotector**: YES
  * 用于移除 CR0 寄存器的写保护。
* **ProtectMemoryRegions**: YES
  * 修补被错误映射的 CSM/MMIO 区域的内存类型。所有使用 coreboot UEFI 固件的 Chromebook 都需要此项。
* **ProvideCustomSlide**: YES
  * 用于计算 slide 变量。不过是否需要此 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果你的日志中出现 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，则可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**: YES
  * 修复 SetVirtualAddresses 对虚拟地址的调用，技嘉（Gigabyte）主板需要此项来解决早期内核崩溃

:::

## DeviceProperties

![DeviceProperties](../images/config/config-laptop.plist/kaby-lake/DeviceProperties.png)

### Add

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

本节按照 WhateverGreen 的[帧缓冲修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 进行设置，用于设定重要的 iGPU 属性。

config.plist 中默认没有这一节，因此你需要手动创建。

设置 iGPU 时，下面的表格可以帮助你找到合适的取值。以下是对部分值的说明：

* **AAPL,ig-platform-id**
  * 在内部用于设置 iGPU
* **Type**
  * 该条目是推荐用于笔记本（即带内置显示屏的设备）还是 Intel NUC（即独立小主机）

设置 iGPU 属性时通常按以下步骤进行。如果表格下方的配置说明有不同要求，请以说明为准：

1. 初次设置 config.plist 时，只设置 AAPL,ig-platform-id 即可——通常这就足够了
2. 如果启动后没有图形加速（显存显示 7MB、程序坞背景纯色），那么你可能需要尝试不同的 `AAPL,ig-platform-id` 值、添加 stolenmem 补丁，甚至添加 `device-id` 属性。

| AAPL,ig-platform-id | Type | 说明 |
| ------------------- | ---- | ------- |
| **`00001B59`** | 笔记本 | 推荐用于 HD 615、HD 620、HD 630、HD 640 和 HD 650 |
| **`00001659`** | 笔记本 | 如果遇到加速问题，可用它替代 `00001B59`；推荐用于所有 HD 和 UHD 620 的 NUC |
| **`0000C087`** | 笔记本 | 推荐用于 Amber Lake 的 UHD 617 和 Kaby Lake-R 的 UHD 620 |
| **`00001E59`** | NUC | 推荐用于 HD 615 |
| **`00001B59`** | NUC | 推荐用于 HD 630 |
| **`02002659`** | NUC | 推荐用于 HD 640/650 |

#### 配置说明

* 在某些情况下，如果无法在 UEFI 设置中把这些显卡的 DVMT-prealloc 设为 64MB 或更高，可能会出现内核崩溃。它们通常被配置为 32MB 的 DVMT-prealloc，此时请把以下值添加到 iGPU 属性中：

| Key | Type | Value |
| :--- | :--- | :--- |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |

* 所有 UHD 620 用户（Kaby Lake-R）都需要伪造 device-id：

| Key | Type | Value |
| :--- | :--- | :--- |
| device-id | Data | `16590000` |

* HD 6xx 用户（不涉及 UHD 6xx 用户）可能会遇到输出问题：插入显示器时会导致死机（内核崩溃）。以下是一些缓解该问题的补丁（致谢 RehabMan）。如果你遇到这种死机，请尝试以下补丁组（两组都可以试，但一次只能用一组）：
  * con1 设为 105，con2 设为 204，均为 HDMI

    | Key | Type | Value |
    | :--- | :--- | :--- |
    | framebuffer-con1-enable | Data | `01000000` |
    | framebuffer-con1-alldata | Data | `01050A00 00080000 87010000` |
    | framebuffer-con2-enable | Data | `01000000` |
    | framebuffer-con2-alldata | Data | `02040A00 00080000 87010000` |

  * con1 设为 105，con2 设为 306，HDMI 与 DP

    | Key | Type | Value |
    | :--- | :--- | :--- |
    | framebuffer-con1-enable | Data | `01000000` |
    | framebuffer-con1-alldata | Data | `01050A00 00080000 87010000` |
    | framebuffer-con2-enable | Data | `01000000` |
    | framebuffer-con2-alldata | Data | `03060A00 00040000 87010000` |

::: details 说明

让我们以这两个常见的帧缓冲为例：

* `00001B59`，其 BusID 信息如下：

  ```
  [0] busId: 0x00, pipe: 8, type: 0x00000002, flags: 0x00000098 - ConnectorLVDS
  [2] busId: 0x04, pipe: 10, type: 0x00000800, flags: 0x00000187 - ConnectorHDMI
  [3] busId: 0x06, pipe: 10, type: 0x00000400, flags: 0x00000187 - ConnectorDP
  00000800 02000000 98000000
  02040A00 00080000 87010000
  03060A00 00040000 87010000
  ```

* 以及 `00001659`，其 BusID 信息如下：

  ```
  [0] busId: 0x00, pipe: 8, type: 0x00000002, flags: 0x00000098 - ConnectorLVDS
  [1] busId: 0x05, pipe: 9, type: 0x00000400, flags: 0x00000187 - ConnectorDP
  [2] busId: 0x04, pipe: 10, type: 0x00000800, flags: 0x00000187 - ConnectorHDMI
  00000800 02000000 98000000
  01050900 00040000 87010000
  02040A00 00080000 87010000
  ```

它们乍看之下很相似，直到你注意到诸如端口 ID（每行十六进制数的前两位）这样的细节。这两个帧缓冲都是有效的，但并非所有 OEM 都会在所有笔记本上提供相同的端口配置（有些内部显示屏使用 eDP，有些用 HDMI 代替 DP 端口，有些还有 VGA 等等……）。

对这两个帧缓冲来说，第一个端口（端口 00）都是 ConnectorLVDS（即内置显示屏），两种配置相同，这正是 macOS 能输出画面的原因。区别在于另外两个端口：

* `00001B59`

```
02040A00 00080000 87010000 -->
[2] busId: 0x04, pipe: 10, type: 0x00000800, flags: 0x00000187 - ConnectorHDMI

03060A00 00040000 87010000 -->
[3] busId: 0x06, pipe: 10, type: 0x00000400, flags: 0x00000187 - ConnectorDP
```

* `00001659`

```
01050900 00040000 87010000 -->
[1] busId: 0x05, pipe: 9, type: 0x00000400, flags: 0x00000187 - ConnectorDP

02040A00 00080000 87010000 -->
[2] busId: 0x04, pipe: 10, type: 0x00000800, flags: 0x00000187 - ConnectorHDMI
```

上述补丁的效果如下：

* 补丁组 1：
  * 将第二个连接器转换为 0105，连接器类型为 HDMI
  * 将第三个连接器转换为 0204，连接器类型为 HDMI
* 补丁组 2：
  * 将第二个连接器转换为 0105，连接器类型为 HDMI
  * 将第三个连接器转换为 0306，连接器类型为 DP

根据你实际的硬件配置，你可能需要做些调整；但通常对大多数笔记本而言，这两个补丁中的某一个**可能**是必需的。如果你的输出开箱即用、没有异常或崩溃，那就不需要这些补丁。

::: details 如何解读 BusID

十六进制字符串中的各位含义如下：

（以 `01050900 00040000 87010000` 为例）

| 位 | 名称 | 值 |
| :--- | :--- | :--- |
| 第 1 位 | 端口（Port） | `01` |
| 第 2 位 | Bus ID | `05` |
| 第 3-4 位 | 管道编号（Pipe Number） | `0900` |
| 第 5-8 位 | 连接器类型（Connector Type） | `00040000` |
| 第 9-12 位 | 标志（Flags） | `87010000` |

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 用于 AppleALC 音频注入。你需要自行查明主板使用的是哪种编解码器（codec），并与 AppleALC 的 layout 相匹配。参见 [AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 你完全可以删除这个属性，因为我们目前用不到它

我们会改用启动参数 `alcid=xxx` 来实现这一功能。`alcid` 会覆盖所有其他已有的 layout-ID。更多内容请见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)

:::

### Delete

从映射表中移除设备属性，我们这里可以忽略。

## Kernel

![Kernel](../images/config/config-universal/kernel-modern-XCPM.png)

### Add

这里用于指定要加载哪些 kext、按什么顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保留 ProperTree 的配置即可；不过对于 32 位 CPU，请参见下文：

::: details 更多深入信息

你需要记住的核心要点是：

* 加载顺序
  * 记住，任何插件都应在其依赖项*之后*加载
  * 这意味着 Lilu 这类 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下：[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以运行 **Cmd/Ctrl + Shift + R**，按正确顺序自动添加全部 kext，无需逐个手动输入。

* **Arch**
  * 该 kext 支持的架构
  * 目前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 顾名思义，启用或禁用该 kext
* **ExecutablePath**
  * 实际可执行文件在 kext 内部的路径。右键点击并选择 `Show Package Contents`（显示包内容）即可查看你 kext 的路径。通常为 `Contents/MacOS/Kext`，但有些 kext 隐藏在 `Plugin` 文件夹下。请注意，仅含 plist 的 kext 无需填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 你的 kext 会被注入的最低内核版本，可能的值见下表
  * 例如：OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 你的 kext 会被注入的最高内核版本，可能的值见下表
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

用于伪装不受支持的 CPU，例如 Pentium 和 Celeron 系列

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### Force

用于从系统卷加载 kext，仅对较旧的操作系统有意义，因为这些系统的缓存中缺少某些 kext（例如 10.6 中的 IONetworkingFamily）。

我们这里可以忽略。

### Block

阻止某些 kext 加载。与我们无关。

### Patch

同时修补内核和 kext。

### Quirks

::: tip 信息

与内核相关的设置，我们需要修改以下各项：

| Quirk | 启用值 | 说明 |
| :--- | :--- | :--- |
| AppleXcpmCfgLock | YES | 如果已在 BIOS 中禁用 `CFG-Lock` 则不需要 |
| DisableIoMapper | YES | 如果已在 BIOS 中禁用 `VT-D` 则不需要 |
| LapicKernelPanic | NO | HP 机器需要启用此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 若运行 macOS 11.3 及以上版本请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**: NO
  * 仅当无法在 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更早版本时需要此项
* **AppleXcpmCfgLock**: YES
  * 仅当无法在 BIOS 中禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**: NO
  * 当 UpdateSMBIOSMode 设为 `Custom` 时执行 GUID 修补。通常与戴尔（Dell）笔记本相关
  * 在 UpdateSMBIOSMode 为 Custom 模式时启用此 Quirk，也会禁用向“非 Apple”操作系统注入 SMBIOS，但我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。风险自负
* **DisableIoMapper**: YES
  * 在无法于 BIOS 中禁用 VT-D、或需要为其他操作系统保留 VT-D 时使用。它是 `dart=0` 的更好替代方案，因为在 Catalina 中 SIP 仍可保持开启
* **DisableIoMapperMapping**: NO
  * 如果在启用 VT-D 且安装超过 16GB 内存时遇到 Wi-Fi/以太网/Thunderbolt 相关问题，则需要此项。此 Quirk 需要一个移除了 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们建议禁用 VT-D，因此不需要启用此项
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**: YES
  * 让 Lilu 等 kext 在不需要 `keepsyms=1` 的情况下也能获得更可靠的表现
* **DisableRtcChecksum**: NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59）。如果用户重启/关机后遇到 BIOS 被重置或被送入安全模式，则需要此项
* **ExtendBTFeatureFlags** NO
  * 有助于解决使用非 Apple/非 Fenvi 网卡时的接力（Continuity）功能问题
* **LapicKernelPanic**: NO
  * 禁用 AP 核心 lapic 中断引起的 kernel panic，通常 HP 系统需要。Clover 中的等效选项是 `Kernel LAPIC`
* **LegacyCommpage**: NO
  * 解决 macOS 中 64 位 CPU 对 SSSE3 的要求，主要与 64 位 Pentium 4 CPU（如 Prescott）相关
* **PanicNoKextDump**: YES
  * 允许在内核崩溃发生时读取内核崩溃日志
* **PowerTimeoutKernelPanic**: YES
  * 帮助修复 macOS Catalina 中 Apple 驱动因电源状态变化而导致的内核崩溃，尤其是数字音频方面。
* **SetApfsTrimTimeout**: `-1`
  * 设置 SSD 上 APFS 文件系统的 TRIM 超时（单位：微秒），仅适用于 macOS 10.14 及更新版本中遇到问题的 SSD。
* **XhciPortLimit**: YES
  * 这实际上是 15 端口限制补丁，不要依赖它，因为它并不能保证解决 USB 问题。请尽可能制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3 及以上版本中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户要么禁用它并在升级前完成映射，要么[在 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

原因在于 UsbInjectAll 重新实现了 macOS 的内置功能，却没有针对当前系统进行适当调校。更干净的做法是用一个仅含 plist 的 kext 来描述你的端口，这样不会浪费运行时内存等资源。

:::

### Scheme

与旧系统引导相关的设置（即 10.4-10.6）。大多数人可以跳过；如果你打算引导旧版系统，请参见下文：

::: details 更多深入信息

* **FuzzyMatch**: True
  * 用于忽略 kernelcache 的校验和，转而使用可用的最新缓存。在 10.6 上可帮助提升许多机器的启动性能
* **KernelArch**: x86_64
  * 设置内核的架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你引导的是需要 32 位内核的旧系统（如 10.4 和 10.5），我们建议将其设为 `Auto`，让 macOS 根据你的 SMBIOS 自行决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用它
      * `x86_64` 仍然使用 32 位内核空间，但会确保 10.4/10.5 使用 64 位用户空间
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

| Quirk | 启用值 | 说明 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键可显示 macOS 恢复模式及其他辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**: YES
  * 该选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和工具。隐藏辅助条目可以提高多磁盘系统的启动性能。在启动选择器中按空格键即可显示这些条目

:::

### Debug

::: tip 信息

有助于调试 OpenCore 启动问题（除 `DisplayDelay` 外，我们会修改所有项）：

| Quirk | 启用值 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**: YES
  * 启用 boot.efi 日志，便于调试。注意仅支持 10.15.4 及更新版本
* **ApplePanic**: YES
  * 尝试将内核崩溃日志记录到磁盘
* **DisableWatchDog**: YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**: `2147483650`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **SysReport**: NO
  * 有助于调试，例如转储 ACPI 表
  * 注意此项仅限 OpenCore 的 DEBUG 版本
* **Target**: `67`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本

这些数值基于 [OpenCore 调试](../troubleshooting/debug.md) 中计算得出的结果

:::

### Security

::: tip 信息

安全设置顾名思义，**切勿跳过**。我们需要修改以下各项：

| Quirk | 启用值 | 说明 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你 SMBIOS 对应的正确值。下一页会详细介绍此设置。 |
| Vault | Optional | 这是一个单词值，“可选”并不意味着可以省略此项。如果不设为 Optional 你会后悔的，注意区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**: YES
  * 允许在启动选择器中使用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**: 0
  * 用于获取个性化的安全启动标识符，目前由于 macOS 安装程序中的一个 bug，此 Quirk 并不可靠，因此强烈建议保持默认。
* **AuthRestart**: NO
  * 为 FileVault 2 启用经过认证的重启，这样重启时无需输入密码。这可能被认为存在安全风险，因此为可选项
* **BlacklistAppleUpdate**: YES
  * 用于阻止固件更新。由于 macOS Big Sur 不再使用 `run-efi-updater` 变量，它作为额外一层保护

* **DmgLoading**: Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**: `6`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **Vault**: `Optional`
  * 我们不会涉及 Vault 功能，所以可以忽略；**若设为 Secure 将无法启动**
  * 这是一个单词值，省略此项并非“可选”。如果不设为 `Optional` 你会后悔的，注意区分大小写
* **ScanPolicy**: `0`
  * `0` 可以让你看到所有可用的驱动器，详情请参阅 [安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 一节。**若保持默认值将无法从 USB 设备启动**
* **SecureBootModel**: Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅 [安全](https://dortania.github.io/OpenCore-Post-Install/universal/security.html) 一节。
  * 注意：用户可能会发现在已安装的系统上升级 OpenCore 会导致启动早期失败。解决方法见：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### Serial

用于串口调试（全部保持默认）。

### Tools

用于运行 OC 调试工具，例如 shell。ProperTree 的快照功能会自动为你添加这些工具。

### Entries

用于指定 OpenCore 无法自动发现的不规则启动路径。

此处不展开，详情请参见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### Add

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值即可满足需求。详情见深入信息部分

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
  * 与 RTCMemoryFixup 配合使用，详情见：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），启动时会滚动显示所有幕后文本，而不是 Apple 标志和进度条。对任何黑苹果玩家都极其有用，因为它能让你看到启动过程的内部细节，帮助定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于防止内核崩溃时自动重启。这样你*也许*能从中获取一些有用信息，顺着线索排查并解决问题。 |
| **keepsyms=1** | 这是 debug=0x100 的配套设置，告诉系统在内核崩溃时同时打印符号。这能让你更清楚地了解崩溃本身的成因。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs) 以确定你的系统应使用哪个 layout。更多信息请见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/) |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-wegnoegpu** | 用于禁用除集成 Intel iGPU 之外的所有 GPU，适合想在较新 macOS 版本上运行但 dGPU 不受支持的用户 |
| **-igfxnotelemetryload** | 阻止 iGPU 遥测加载。在某些笔记本（例如 Chromebook）上运行 macOS 10.15 及更高版本时，iGPU 遥测可能导致启动过程中卡死，详情见[此处](https://github.com/acidanthera/WhateverGreen#intel-hd-graphics)。

* **csr-active-config**: `00000000`
  * 'System Integrity Protection'（SIP，系统完整性保护）的设置。通常建议通过恢复分区中的 `csrutil` 来修改。
  * csr-active-config 默认为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总的说来，为了最佳安全性，我们建议保持启用。更多信息见故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**: `No`
  * 用于阻止 Apple 的固件更新包安装并破坏启动顺序；这一点很重要，因为这些固件更新是为 Mac 设计的，在这里无法生效。

* **prev-lang:kbd**: <>
  * 非拉丁语系键盘需要此项，格式为 `lang-COUNTRY:keyboard`。建议留空，也可以自行指定（**Sample 配置中的默认值为俄语**）：
  * 美式：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改为 String 类型，这样可以直接输入 `en-US:0`，无需转换成 HEX
  * 提示 2：`prev-lang:kbd` 可以设为空值变量（例如 `<>`），这会强制在首次启动时显示语言选择器。

| Key | Type | Value |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### Delete

强制重写 NVRAM 变量。请注意，`Add` **不会覆盖** NVRAM 中已存在的值，因此像 `boot-args` 这样的值最好不要动。

* **LegacySchema**
  * 用于分配 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅适用于没有原生 NVRAM 的系统

* **WriteFlash**: YES
  * 为所有添加的变量启用写入闪存。

## PlatformInfo

![PlatformInfo](../images/config/config-laptop.plist/kaby-lake/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们将使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Kaby Lake 示例中，我们选择 MacBookPro14,1 这个 SMBIOS——这是出于兼容性考虑有意为之。常见的对应关系如下：

| SMBIOS | CPU 类型 | GPU 类型 | 屏幕尺寸 | Touch ID |
| :--- | :--- | :--- | :--- | :--- |
| MacBookPro14,1 | 双核 15W（低端） | iGPU: Iris Plus 640 | 13" | 否 |
| MacBookPro14,2 | 双核 15W（高端） | iGPU: Iris Plus 650 | 13" | 是 |
| MacBookPro14,3 | 四核 45W | iGPU: HD 630 + dGPU: Radeon Pro 555X/560X | 15" | 是 |
| iMac18,1 | NUC 系统 | iGPU: Iris Plus 640 |  N/A | 否 |

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选项 3 选择并输出 SMBIOS。它会给出类似下面的输出：

```sh
  #######################################################
 #               MacBookPro14,1 SMBIOS Info            #
#######################################################

Type:         MacBookPro14,1
Serial:       C02Z2CZ5H7JY
Board Serial: C02928701GUH69FFB
SmUUID:       AA043F8D-33B6-4A1A-94F7-46972AAD0607
```

`Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

Generic -> ROM 设为 Apple ROM（从真 Mac 提取）、你的网卡 MAC 地址，或任意随机 MAC 地址（6 个随机字节即可，本指南使用 `11223300 0000`）。安装完成后，请按照[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何查找你真实的 MAC 地址。

**提醒：你需要一个无效的序列号！在[Apple 的保修查询页面](https://checkcoverage.apple.com) 输入序列号时，你应当看到类似“Unable to check coverage for this serial number.”的提示。**

**Automatic**: YES

* 根据 Generic 部分而不是 DataHub、NVRAM 和 SMBIOS 部分生成 PlatformInfo

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**: NO
  * 用于 EFI 分区不在 Windows 驱动器首位的情况

* **MaxBIOSVersion**: NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur 及更高版本中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**: `0`
  * 设为 `0` 表示自动检测类型，不过如有需要也可以覆盖该值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**: YES
  * 将厂商字段替换为 Acidanthera；大多数情况下使用 Apple 作为厂商并不安全

* **SystemMemoryStatus**: Auto
  * 在 SMBIOS 信息中设置内存是否为板载焊接，纯属外观显示，因此我们推荐 `Auto`

* **UpdateDataHub**: YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**: YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**: YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**: Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；需要 `CustomSMBIOSGuid` Quirk 的戴尔笔记本请使用 `Custom`
  * 在启用 `CustomSMBIOSGuid` Quirk 的情况下设为 `Custom`，也会禁用向“非 Apple”操作系统注入 SMBIOS，但我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。风险自负。

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-v-uefi-laptop.png)

**ConnectDrivers**: YES

* 强制加载 .efi 驱动；改为 NO 会自动连接已添加的 UEFI 驱动。这可以让启动稍快一些，但并非所有驱动都能自行连接。例如，某些文件系统驱动可能无法加载。

### Drivers

在此添加你的 .efi 驱动。

这里只应当包含以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| Key | Type | 说明 |
| :--- | :--- | :--- |
| Path | String | 相对于 `OC/Drivers` 目录的文件路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动；仅在使用传统 NVRAM 时，对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 某些驱动接受额外参数，在此指定。 |

:::

### APFS

默认情况下，OpenCore 只加载 macOS Big Sur 及更新版本的 APFS 驱动。如果你引导的是 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置此项可能导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而非 APFS。如果你引导的是这些旧版本，可以跳过本节。

::: tip APFS Versions

如果要修改最低版本，MinVersion 和 MinDate 两项都需要设置。

| macOS 版本 | 最低版本 | 最低日期 |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 无限制 | `-1` | `-1` |

:::

### Audio

与 AudioDxe 设置相关，我们这里忽略（保持默认）。这与 macOS 中的音频支持无关。

* 如需进一步使用 AudioDxe 和 Audio 部分，请参见安装后页面：[添加图形界面和启动提示音](https://dortania.github.io/OpenCore-Post-Install/)

### Input

与用于 FileVault 和热键支持的 boot.efi 键盘直通相关。我们用不到这些 Quirks，全部保持默认即可。详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Output

与 OpenCore 的视觉输出相关。我们用不到这些 Quirks，全部保持默认即可。

::: details 更多深入信息

| Output | Value | 说明 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 会根据分辨率自动设置<br/>`-1` 保持不变<br/>`1` 为 1 倍缩放，适用于普通显示器<br/>`2` 为 2 倍缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、旧款 Mac 以及 FileVault 用户相关。详情见：[安全与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，我们需要修改以下各项：

| Quirk | 启用值 | 说明 |
| :--- | :--- | :--- |
| ReleaseUsbOwnership | YES | |
| UnblockFsConnect | NO | 主要由 HP 主板需要 |

:::

::: details 更多深入信息

* **ReleaseUsbOwnership**: YES
  * 从固件驱动手中释放 USB 控制器，用于固件不支持 EHCI/XHCI Handoff 的情况。大多数笔记本的固件都很糟糕，所以我们同样需要它
* **DisableSecurityPolicy**: NO
  * 禁用固件中的平台安全策略。对于即便关闭 Secure Boot 仍无法加载第三方固件驱动的有缺陷固件，建议启用。
  * 如果使用 Microsoft Surface 设备，建议启用此选项

* **RequestBootVarRouting**: YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。用于固件试图删除启动项的情况，并建议在所有系统上启用，以保证更新安装正常、启动磁盘控制面板正常工作等。

* **UnblockFsConnect**: NO
  * 某些固件会以 By Driver 模式打开分区句柄从而将其阻止，导致文件系统协议无法安装。主要与 HP 系统相关，表现为不显示任何驱动器

:::

### ReservedMemory

用于保留某些内存区域不给操作系统使用，主要与 Sandy Bridge iGPU 或内存有故障的系统相关。本指南不涉及此 Quirk 的使用。

## 收尾清理

现在你可以保存配置，并把它放到 EFI 的 EFI/OC 目录下了。

如果你遇到启动问题，请务必先阅读[故障排查部分](../troubleshooting/troubleshooting.md)；如果仍有疑问，我们还有很多资源可供使用：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

### 配置提醒

**HP 用户**：

* Kernel -> Quirks -> LapicKernelPanic -> True
  * 否则会在 LAPIC 上发生内核崩溃
* UEFI -> Quirks -> UnblockFsConnect -> True

**戴尔用户**：

 对于 Skylake 及更新平台：

* Kernel -> Quirk -> CustomSMBIOSGuid -> True
* PlatformInfo -> UpdateSMBIOSMode -> Custom

## Intel BIOS 设置

* 注意：其中大部分选项在你的固件中可能并不存在。我们建议尽可能对照设置，但如果 BIOS 中没有这些选项，也不必过于担心

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串口/COM 端口）
* Parallel Port（并口）
* VT-d（如果已将 `DisableIoMapper` 设为 YES，则可以启用）
* Compatibility Support Module (CSM)（兼容性支持模块）（**大多数情况下必须关闭，启用此项时常见的 GPU 错误/卡顿表现为 `gIO`**）
* Thunderbolt（首次安装时禁用，因为 Thunderbolt 如果配置不当可能引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭；如果找不到此选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。CFG-Lock 启用时你的黑苹果将无法启动**）

### 启用

* VT-x
* Above 4G Decoding（大于 4G 地址空间解码）
* Hyper-Threading（超线程）
* Execute Disable Bit（执行禁用位）
* EHCI/XHCI Hand-off
* OS type: Windows 8.1/10 UEFI Mode（某些主板可能需要选择“Other OS”）
* DVMT Pre-Allocated（iGPU 显存）：64MB 或更高
* SATA Mode: AHCI

# 到这里就完成了，我们还需要修改几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
