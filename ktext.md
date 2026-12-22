# 收集文件

本节用于收集引导 macOS 所需的各种杂项文件。我们希望你开始之前已经充分了解自己的硬件，最好之前已经装过黑苹果（Hackintosh），因为这里不会深入讲解底层细节。

> 判断我的硬件是否受支持，最好的方法是什么？

请参阅 [**硬件限制页面（Hardware Limitations page）**](macos-limits.md)，里面有关于 macOS 启动要求的更详细说明。Clover 与 OpenCore 之间的硬件支持情况相当接近。

> 有哪些方法可以查明我手上是什么硬件？

请看前一页：[识别你的硬件（Finding your hardware）](./find-hardware.md)

[[toc]]

## 固件驱动

固件驱动是 OpenCore 在 UEFI 环境中使用的驱动。它们主要是启动机器所必需的，要么用于扩展 OpenCore 的补丁能力，要么用于在 OpenCore 启动选择器中显示不同类型的驱动器（例如 HFS 驱动器）。

* **位置说明**：这些文件**必须**放在 `EFI/OC/Drivers/` 下

### 通用驱动

::: tip 必需的驱动

对大多数系统来说，只需要 2 个 `.efi` 驱动即可正常运行：

* [HfsPlus.efi](https://github.com/acidanthera/OcBinaryData/blob/master/Drivers/HfsPlus.efi)(<span style="color:red">必需</span>)
  * 用于识别 HFS 卷（例如 macOS 安装镜像和恢复分区/映像）。**不要混用其他 HFS 驱动**
  * Sandy Bridge 及更早平台（以及低端 Ivy Bridge，即 i3 和 Celeron）请参阅下面的旧平台部分
* [OpenRuntime.efi](https://github.com/acidanthera/OpenCorePkg/releases)(<span style="color:red">必需</span>)
  * [AptioMemoryFix.efi](https://github.com/acidanthera/AptioFixPkg) 的替代品，作为 OpenCore 的扩展，帮助修补 boot.efi 以实现 NVRAM 修复和更好的内存管理。
  * 提醒：它已经包含在我们之前下载的 OpenCorePkg 中

:::

### 旧平台用户

除了上面的内容，如果你的硬件不支持 UEFI（2011 年及更早的平台），还需要以下驱动。请仔细看每一项，因为你可能并不需要全部 4 个：

* [OpenUsbKbDxe.efi](https://github.com/acidanthera/OpenCorePkg/releases)
  * 用于**运行 DuetPkg 的旧系统**上的 OpenCore 启动选择器，[在 UEFI（Ivy Bridge 及更新平台）上不推荐使用，甚至有害](https://applelife.ru/threads/opencore-obsuzhdenie-i-ustanovka.2944066/page-176#post-856653)
* [HfsPlusLegacy.efi](https://github.com/acidanthera/OcBinaryData/blob/master/Drivers/HfsPlusLegacy.efi)
  * HfsPlus 的旧平台版本，用于缺少 RDRAND 指令支持的设备。常见于 Sandy Bridge 及更早平台（以及低端 Ivy Bridge，即 i3 和 Celeron）
  * 不要与 HfsPlus.efi 混用，根据你的硬件二选一
* [OpenPartitionDxe](https://github.com/acidanthera/OpenCorePkg/releases)
  * 在 OS X 10.7 到 10.9 上引导恢复模式所必需
    * 该文件已包含在 OpenCorePkg 的 EFI/OC/Drivers 下
    * 注意：OpenDuet 用户（即没有 UEFI 的平台）已内置此驱动，无需另外添加
  * OS X 10.10 Yosemite 及更新版本不需要

这些文件将放入你 EFI 分区中的 Drivers 文件夹

::: details 32 位系统专用

如果你使用的是 32 位 CPU，还需要额外获取这些驱动

* [HfsPlus32](https://github.com/acidanthera/OcBinaryData/blob/master/Drivers/HfsPlus32.efi)
  * HfsPlusLegacy 的替代品，但面向 32 位 CPU，不要与其他 HFS .efi 驱动混用

:::

## Kext

kext 即**内**核**扩**展（**k**ernel **ext**ension），你可以把它理解为 macOS 的驱动程序；这些文件将放入你 EFI 分区中的 Kexts 文件夹。

* **Windows 和 Linux 注意事项**：在你用的系统里 kext 看起来就是普通文件夹，**请务必确认**你要安装的文件夹带有可见的 .kext 扩展名（如果原本没有，不要手动添加）。
  * 如果某个 kext 还附带 `.dSYM` 文件，直接删除即可，它只用于调试。
* **位置说明**：这些文件**必须**放在 `EFI/OC/Kexts/` 下。

下面列出的大多数 kext 都可以在 [构建仓库（build repo）](http://dortania.github.io/builds/) 中找到**预编译版本**。每次有新提交时，这里的 kext 都会重新编译。

### 必备 kext

::: tip 必需的 kext

没有下面这 2 个 kext，任何系统都无法启动：

* [Lilu](https://github.com/acidanthera/Lilu/releases)(<span style="color:red">必需</span>)
  * 一个用于修补许多进程的 kext，是 AppleALC、WhateverGreen、VirtualSMC 及许多其他 kext 的前置依赖。没有 Lilu，它们将无法工作。
  * 注意：虽然 Lilu 支持到 Mac OS X 10.4，但很多插件只能在较新的版本上工作。
* [VirtualSMC](https://github.com/acidanthera/VirtualSMC/releases)(<span style="color:red">必需</span>)
  * 模拟真机 Mac 上的 SMC 芯片，没有它 macOS 将无法启动
  * 需要 Mac OS X 10.4 或更新版本

:::

### VirtualSMC 插件

以下插件不是启动所必需的，只是为系统增加硬件监控等额外功能。除非另有说明，这些插件都随 VirtualSMC 一起提供。

::: tip

虽然 VirtualSMC 支持 10.4，但插件可能需要更新的系统版本。

:::

* SMCProcessor.kext
  * 用于监控 Intel CPU 温度
  * 不适用于基于 AMD CPU 的系统
  * 需要 Mac OS X 10.7 或更新版本
* [SMCAMDProcessor](https://github.com/trulyspinach/SMCAMDProcessor)
  * 用于在基于 AMD Zen 的系统上监控 CPU 温度
  * **正在积极开发中，可能不稳定**
  * 需要 AMDRyzenCPUPowerManagement（见 [AMD CPU 专用 kext](ktext.md#amd-cpu-specific-kexts)）
  * 需要 macOS 10.13 或更新版本
* [SMCRadeonSensors](https://github.com/ChefKissInc/SMCRadeonSensors)
  * 用于在 AMD GPU 系统上监控 GPU 温度
  * 需要 macOS 10.14 或更新版本
* SMCSuperIO.kext
  * 用于监控风扇转速
  * 不适用于基于 AMD CPU 的系统
  * 需要 Mac OS X 10.6 或更新版本
* SMCLightSensor.kext
  * 用于笔记本上的环境光传感器
  * **如果没有环境光传感器（例如台式机）请不要使用，否则可能引发问题**
  * 需要 Mac OS X 10.6 或更新版本
* SMCBatteryManager.kext
  * 用于读取笔记本的电池信息
  * **不要在台式机上使用**
  * 需要 Mac OS X 10.4 或更新版本
* SMCDellSensors.kext
  * 允许对支持系统管理模式（SMM）的戴尔机器上的风扇进行更精细的监控和控制
  * **如果你没有受支持的戴尔机器，请不要使用**，主要是戴尔笔记本能从中受益
  * 需要 Mac OS X 10.7 或更新版本

### 显卡

* [WhateverGreen](https://github.com/acidanthera/WhateverGreen/releases)(<span style="color:red">必需</span>)
  * 用于显卡修补、DRM 修复、板卡 ID 检查、帧缓冲（Framebuffer）修复等；所有 GPU 都能从该 kext 中受益。
  * 注意附带的 SSDT-PNLF.dsl 文件仅笔记本和一体机（AIO）需要，更多信息见 [ACPI 入门（Getting started with ACPI）](https://dortania.github.io/Getting-Started-With-ACPI/)
  * 需要 Mac OS X 10.6 或更新版本

### 音频

* [AppleALC](https://github.com/acidanthera/AppleALC/releases)
  * 用于修补 AppleHDA，支持绝大多数板载声卡控制器
  * AppleALCU.kext 是 AppleALC 的精简版本，仅支持数字音频——但在只有数字音频的系统上依然可以使用 AppleALC.kext
  * AMD 15h/16h 使用 AppleALC 可能有问题，Ryzen/Threadripper 系统则很少能支持麦克风
  * 需要 OS X 10.4 或更新版本

::: details 旧版音频 kext

如果你打算引导 10.7 及更旧版本，可以考虑改用这些 kext：

* [VoodooHDA](https://sourceforge.net/projects/voodoohda/)
  * 需要 OS X 10.6 或更新版本

* [VoodooHDA-FAT](https://github.com/khronokernel/Legacy-Kexts/blob/master/FAT/Zip/VoodooHDA.kext.zip)
  * 与上面类似，但支持 32 位和 64 位内核，非常适合引导 OS X 10.4-5 以及 32 位 CPU

:::

<a id="ethernet"></a>

### 有线网卡（Ethernet）

这里我们假设你知道自己的系统用的是什么有线网卡；提醒一下，产品规格页面通常都会列出网卡型号。

* [IntelMausi](https://github.com/acidanthera/IntelMausi/releases)
  * 大多数 Intel 网卡需要此驱动，基于 I211 的网卡则需要 SmallTreeIntel82576 kext
  * 官方支持 Intel 的 82578、82579、I217、I218 和 I219 网卡
  * 需要 OS X 10.9 或更新版本，10.6-10.8 的用户在旧系统上可以改用 IntelSnowMausi
  * 启用 VT-d 的用户以及搭载 I219 网卡的 Rocket Lake 及更新主板，可以使用 [Mieze 的 fork](https://github.com/Mieze/IntelMausiEthernet/releases)
* [AppleIGB](https://github.com/donatengit/AppleIGB/releases)
  * 在 macOS Monterey 及更高版本上运行 I211 网卡时需要
  * 在某些网卡上可能不稳定，建议停留在 Big Sur 并继续使用 SmallTree
  * 大多数使用 Intel 网卡的 AMD 主板都需要
  * 需要 macOS 12 及更高版本
* [SmallTreeIntel82576](https://github.com/khronokernel/SmallTree-I211-AT-patch/releases)
  * 在最高到 Big Sur 的 macOS 版本上运行 I211 网卡时需要，基于 SmallTree kext 修改以支持 I211（在 macOS 12 [Monterey](./extras/monterey.md#ethernet) 及更高版本上无法工作）
  * 大多数使用 Intel 网卡的 AMD 主板都需要
  * 需要 OS X 10.9-12（v1.0.6）、macOS 10.13-14（v1.2.5）、macOS 10.15+（v1.3.0）
* [AtherosE2200Ethernet](https://github.com/Mieze/AtherosE2200Ethernet/releases)
  * Atheros 和 Killer 网卡需要
  * 需要 OS X 10.8 或更新版本
  * 注意：Atheros Killer E2500 型号实际上是基于 Realtek 的，这类系统请改用 [RealtekRTL8111](https://github.com/Mieze/RTL8111_driver_for_OS_X/releases)
* [RealtekRTL8111](https://github.com/Mieze/RTL8111_driver_for_OS_X/releases)
  * 适用于 Realtek 的千兆以太网
  * v2.2.0 及以下版本需要 OS X 10.8 及以上，v2.2.2 版本需要 macOS 10.12 及以上，v2.3.0 及以上版本需要 macOS 10.14 及以上
  * **注意：** 有时最新版本的 kext 可能与你的有线网卡配合不好。如果遇到这种情况，请尝试旧版本。
* [RTL812xLucy](https://github.com/Mieze/RTL812xLucy/releases)
  * 适用于 Realtek 的 2.5Gb 和 5Gb 以太网网卡
  * 需要 macOS 10.15 或更新版本
  * **注意：** 如果该 kext 工作不正常，请尝试改用 [LucyRTL8125Ethernet](https://github.com/Mieze/LucyRTL8125Ethernet/releases)（仅限 RTL8125B）。
* 对于 Intel 的 I225-V 网卡，相关补丁见台式机 [Comet Lake DeviceProperties](config.plist/comet-lake.md#deviceproperties) 小节。
  * 在 macOS 13 及更高版本中，支持 I225-V 网卡的 kext 已被移除，改为使用 DriverKit DEXT。该 DEXT 需要可用的 VT-d，因此我们建议改用旧的 kext：[AppleIntelI210Ethernet](extra-files/AppleIntelI210Ethernet.kext.zip)
    * Monterey 及更旧版本无需理会
    * I226-V 或不使用 VT-d 的用户也可以改用 [AppleIGC](https://github.com/SongXiaoXi/AppleIGC/releases)
  * 需要 macOS 10.15 或更新版本
* 对于 Intel 的 I350 网卡，相关补丁见 HEDT [Sandy 和 Ivy Bridge-E 的 DeviceProperties](config-HEDT/ivy-bridge-e.md#deviceproperties) 小节。无需额外 kext。
  * 需要 OS X 10.10 或更新版本

::: details 旧版有线网卡 kext

适用于旧版 macOS 安装或较老的 PC 硬件。

* [AppleIntele1000e](https://github.com/chris1111/AppleIntelE1000e/releases)
  * 主要适用于基于 10/100MBe 的 Intel 以太网控制器
  * 需要 10.6 或更新版本
* [RealtekRTL8100](https://www.insanelymac.com/forum/files/file/259-realtekrtl8100-binary/)
  * 主要适用于基于 10/100MBe 的 Realtek 以太网控制器
  * v2.0.0 及以上版本需要 macOS 10.12 或更新版本
* [BCM5722D](https://github.com/chris1111/BCM5722D/releases)
  * 主要适用于基于 BCM5722 的 Broadcom 以太网控制器
  * 需要 OS X 10.6 或更新版本

:::

另外请记住，某些网卡其实是 macOS 原生支持的：

::: details 原生支持的以太网控制器

#### Aquantia 系列

```md
# AppleEthernetAquantiaAqtion.kext
pci1d6a,1    = Aquantia AQC107
pci1d6a,d107 = Aquantia AQC107
pci1d6a,7b1  = Aquantia AQC107
pci1d6a,80b1 = Aquantia AQC107
pci1d6a,87b1 = Aquantia AQC107
pci1d6a,88b1 = Aquantia AQC107
pci1d6a,89b1 = Aquantia AQC107
pci1d6a,91b1 = Aquantia AQC107
pci1d6a,92b1 = Aquantia AQC107
pci1d6a,c0   = Aquantia AQC113
pci1d6a,4c0  = Aquantia AQC113
```

**注意**：由于许多 Aquantia 网卡出厂固件较旧，你可能需要在 Linux/Windows 下更新固件，以确保与其 macOS 兼容。

#### Intel 系列

```md
# AppleIntel8254XEthernet.kext
pci8086,1096 = Intel 80003ES2LAN
pci8086,100f = Intel 82545EM
pci8086,105e = Intel 82571EB/82571GB

# AppleIntelI210Ethernet.kext
pci8086,1533 = Intel I210
pci8086,15f2 = Intel I225LM (Added in macOS 10.15)

# Intel82574L.kext
pci8086,104b = Intel 82566DC
pci8086,10f6 = Intel 82574L

```

<a id="broadcom"></a>

#### Broadcom 系列

```md
# AppleBCM5701Ethernet.kext
pci14e4,1684 = Broadcom BCM5764M
pci14e4,16b0 = Broadcom BCM57761
pci14e4,16b4 = Broadcom BCM57765
pci14e4,1682 = Broadcom BCM57762
pci14e4,1686 = Broadcom BCM57766
```

:::

### USB

* USBToolBox（[工具（tool）](https://github.com/USBToolBox/tool) 与 [kext](https://github.com/USBToolBox/kext)）
  * 适用于 Windows 和 macOS 的 USB 映射工具。
  * 强烈建议在安装 macOS 之前就做好 USB 端口映射，以避免端口数量限制带来的问题
  * 功能特性
    * 支持在 Windows 和 macOS 下进行映射（Linux 支持正在开发中）
    * 可以构建使用 USBToolBox kext 或原生 Apple kext（AppleUSBHostMergeProperties）的映射
    * 支持多种匹配方式
    * 支持伴随端口（companion ports，仅 Windows）

* [XHCI-unsupported](https://github.com/RehabMan/OS-X-USB-Inject-All)
  * 用于非原生 USB 控制器
  * 基于 AMD CPU 的系统不需要
  * 常见需要它的芯片组：
    * H370
    * B360
    * H310
    * Z390（Mojave 及更新版本不需要）
    * X79
    * X99
    * 华擎（ASRock）Intel 主板（但 B460/Z490 及更新的主板不需要）

### Wi-Fi 与蓝牙

#### 非原生蓝牙卡

* [BlueToolFixup](https://github.com/acidanthera/BrcmPatchRAM/releases)
  * 修补 macOS 12+ 的蓝牙协议栈，以支持第三方蓝牙卡
  * 所有非原生蓝牙卡（非 Apple 的 Broadcom、Intel 等）都需要
  * 包含在 [BrcmPatchRAM](#broadcom) 压缩包中
  * **不要在 macOS 11 及更早版本上使用**

#### Intel

* [AirportItlwm](https://github.com/OpenIntelWireless/itlwm/releases)
  * 为大量 Intel 无线网卡添加支持，并借助 IO80211Family 集成在恢复模式下也能原生工作
  * 需要 macOS 10.13 或更新版本，并且需要 Apple 的安全启动（Secure Boot）才能正常工作
* [Itlwm](https://github.com/OpenIntelWireless/itlwm/releases)
  * AirportItlwm 的替代品，适用于无法启用 Apple 安全启动的系统
  * 需要 [Heliport](https://github.com/OpenIntelWireless/HeliPort/releases)
  * 它会被当作有线网卡处理，你需要通过 Heliport 连接 Wi-Fi
  * **在 macOS 恢复模式下无法工作**
* [IntelBluetoothFirmware](https://github.com/OpenIntelWireless/IntelBluetoothFirmware/releases)
  * 与 Intel 无线网卡配合时为 macOS 添加蓝牙支持
  * 另外使用（附带的）IntelBTPatcher 来修补 macOS 中的 bug
  * 需要 macOS 10.13 或更新版本
  * 在 macOS 10.13 到 11 上，还需要（附带的）IntelBluetoothInjector

::: details 启用 AirportItlwm 的更多信息

要在 OpenCore 中启用 AirportItlwm 支持，你需要执行以下任一操作：

* 启用 `Misc -> Security -> SecureBootModel`，将其设为 `Default` 或其他有效值
  * 本指南后面以及安装后指南中都有讨论：[Apple Secure Boot](https://dortania.github.io/OpenCore-Post-Install/universal/security/applesecureboot.html)
* 如果无法启用 SecureBootModel，你仍然可以强制注入 IO80211Family（**非常不推荐**）
  * 在 config.plist 的 `Kernel -> Force` 下设置以下内容（本指南后面会讨论）：

![](./images/ktext-md/force-io80211.png)

:::

#### Broadcom

* [AirportBrcmFixup](https://github.com/acidanthera/AirportBrcmFixup/releases)
  * 用于修补非 Apple/非 Fenvi 的 Broadcom 无线网卡，**不适用于 Intel、Killer、Realtek 等**
  * 需要 OS X 10.10 或更新版本
  * Big Sur 用户请参阅 [Big Sur 已知问题（Big Sur Known Issues）](./extras/big-sur#known-issues)，了解有关 AirPortBrcm4360 驱动的额外步骤。
* [BrcmPatchRAM](https://github.com/acidanthera/BrcmPatchRAM/releases)
  * 用于在 Broadcom 蓝牙芯片组上上传固件，所有非 Apple/非 Fenvi 的 Airport 无线网卡都需要。
  * 需要与 BrcmFirmwareData.kext 搭配使用
    * BrcmPatchRAM3 适用于 10.15+（必须与 BrcmBluetoothInjector 搭配使用）
    * BrcmPatchRAM2 适用于 10.11-10.14
    * BrcmPatchRAM 适用于 10.8-10.10
  * 在 macOS 10.11 到 macOS 11 上，还需要（附带的）BrcmBluetoothInjector

::: details BrcmPatchRAM 加载顺序

`Kernel -> Add` 中的顺序应为：

1. BrcmBluetoothInjector（如果需要）
2. BrcmFirmwareData
3. BrcmPatchRAM3（或 BrcmPatchRAM2/BrcmPatchRAM）

BlueToolFixup 可以放在 Lilu 之后的任意位置。

不过 ProperTree 会自动帮你处理，你无需担心

:::

<a id="amd-cpu-specific-kexts"></a>

### AMD CPU 专用 kext

* [XLNCUSBFIX](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/XLNCUSBFix.kext.zip)
  * 用于 AMD FX 系统的 USB 修复，不推荐用于 Ryzen
  * 需要 macOS 10.13 或更新版本
* [VoodooHDA](https://sourceforge.net/projects/voodoohda/)
  * 为 FX 系统提供音频，并为 Ryzen 系统提供前置面板麦克风+音频支持，不要与 AppleALC 混用。在 Zen CPU 上音质明显不如 AppleALC
  * 需要 OS X 10.6 或更新版本
  * 不推荐在 macOS 11.3 及更高版本上使用此 kext，因为你需要修改 macOS 文件系统并禁用 SIP
* [AMDRyzenCPUPowerManagement](https://github.com/trulyspinach/SMCAMDProcessor)
  * Ryzen 系统的 CPU 电源管理
  * **正在积极开发中，可能不稳定**
  * 需要 macOS 10.13 或更新版本

### 其他 kext（Extras）

* [AppleMCEReporterDisabler](https://github.com/acidanthera/bugtracker/files/3703498/AppleMCEReporterDisabler.kext.zip)
  * 在 AMD 系统上运行 macOS 12.3 及更高版本时需要，在双路 Intel 系统上运行 macOS 10.15 及更高版本时也需要。
  * 受影响的 SMBIOS：
    * MacPro6,1
    * MacPro7,1
    * iMacPro1,1
* [CpuTscSync](https://github.com/lvs1974/CpuTscSync/releases)
  * 用于在某些 Intel HEDT 和服务器主板上同步 TSC，没有它 macOS 可能极其缓慢甚至无法启动。
  * **不适用于 AMD CPU**
  * 需要 OS X 10.8 或更新版本
* [NVMeFix](https://github.com/acidanthera/NVMeFix/releases)
  * 用于修复非 Apple NVMe 固态硬盘的电源管理和初始化
  * 需要 macOS 10.14 或更新版本
* [SATA-Unsupported](https://github.com/khronokernel/Legacy-Kexts/blob/master/Injectors/Zip/SATA-unsupported.kext.zip)
  * 为大量 SATA 控制器添加支持，主要适用于在 macOS 中无法识别 SATA 硬盘的笔记本。我们建议先测试不带此 kext 的情况。
  * Big Sur 及更高版本注意：由于二进制文件本身移除了大量控制器支持，需要改用 [CtlnaAHCIPort](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/CtlnaAHCIPort.kext.zip)
    * Catalina 及更旧版本无需理会
* [CPUTopologyRebuild](https://github.com/b00t0x/CpuTopologyRebuild)
  * 一个实验性的 Lilu 插件，用于优化 Alder Lake 的异构核心配置。**仅适用于 Alder Lake CPU**
* [RestrictEvents](https://github.com/acidanthera/RestrictEvents)
  * 修补 macOS 的多种功能，更多信息见 [README](https://github.com/acidanthera/RestrictEvents#boot-arguments)
* [EmeraldSDHC](https://github.com/acidanthera/EmeraldSDHC)
  * 用于支持 eMMC 的 macOS 内核扩展。目前只支持最高 HS200 速率的 eMMC/MMC 卡。该驱动仍在开发中，在部分设备上性能可能很差或无法工作。目前尚不支持 SD 卡。

::: details 旧版 SATA kext

* [AppleIntelPIIXATA.kext](https://github.com/dortania/OpenCore-Legacy-Patcher/blob/d20d9975c144728da7ae2543d65422f53dabaa2d/payloads/Kexts/Misc/AppleIntelPIIXATA-v1.0.0.zip)
  * 适用于较旧的 Core 2 Duo/Quad 和 Pentium 4 系统的旧版 IDE 和 ATA kext。由于此 kext 在 macOS 10.15（Catalina）中已被移除，在 macOS 11（Big Sur）及更高版本上需要它
* [AHCIPortInjector](https://github.com/khronokernel/Legacy-Kexts/blob/master/Injectors/Zip/AHCIPortInjector.kext.zip)
  * 旧版 SATA/AHCI 注入器，主要适用于 Penryn 时代的较老机器
* [ATAPortInjector](https://github.com/khronokernel/Legacy-Kexts/blob/master/Injectors/Zip/ATAPortInjector.kext.zip)
  * 旧版 ATA 注入器，主要适用于 IDE 和 ATA 设备（即在 BIOS 中没有 AHCI 选项的情况）
  * 它依赖 AppleIntelPIIXATA.kext，在使用 macOS 11（Big Sur）及更高版本时需要一并添加

:::

### 笔记本输入设备

要确定你的键盘和触控板类型，可以在 Windows 中查看设备管理器，或在 Linux 中运行 `dmesg | grep -i input`

::: warning

大多数笔记本键盘都是 PS2 的！即使你的触控板是 I2C、USB 或 SMBus 的，也仍然需要 VoodooPS2。

:::

#### PS2 键盘/触控板

* [VoodooPS2](https://github.com/acidanthera/VoodooPS2/releases)
  * 支持多种 PS2 键盘、鼠标和触控板
  * MT2（Magic Trackpad 2）功能需要 macOS 10.11 或更新版本
* [RehabMan 的 VoodooPS2](https://bitbucket.org/RehabMan/os-x-voodoo-ps2-controller/downloads/)
  * 适用于使用 PS2 键盘、鼠标和触控板的旧系统，或者你不想使用 VoodooInput 时
  * 支持 macOS 10.6+

#### SMBus 触控板

* [VoodooRMI](https://github.com/VoodooSMBus/VoodooRMI/releases)
  * 适用于使用 Synaptics SMBus 触控板的系统
  * MT2 功能需要 macOS 10.11 或更新版本
  * 依赖 Acidanthera 的 VoodooPS2
* [VoodooSMBus](https://github.com/VoodooSMBus/VoodooSMBus/releases)
  * 适用于使用 ELAN SMBus 触控板的系统
  * 目前支持 macOS 10.14 或更新版本

#### I2C/USB HID 设备

* [VoodooI2C](https://github.com/VoodooI2C/VoodooI2C/releases)
  * 支持 macOS 10.11+
  * 挂接到 I2C 控制器上，使插件能够与 I2C 触控板通信
  * 使用下列插件的 USB 设备仍然需要 VoodooI2C
  * 必须搭配以下一个或多个插件使用：

::: tip VoodooI2C 插件

| 连接类型 | 插件 | 备注 |
| :--- | :--- | :--- |
| Multitouch HID | VoodooI2CHID | 可用于 I2C/USB 触摸屏和触控板 |
| ELAN Proprietary | VoodooI2CElan | ELAN1200+ 需要改用 VoodooI2CHID |
| FTE1001 touchpad | VoodooI2CFTE | |
| Atmel Multitouch Protocol | VoodooI2CAtmelMXT | |
| Synaptics HID | [VoodooRMI](https://github.com/VoodooSMBus/VoodooRMI/releases) | I2C Synaptics 触控板（仅在 I2C 模式下需要 VoodooI2C） |
| Alps HID | [AlpsHID](https://github.com/blankmac/AlpsHID/releases) | 可用于 USB 或 I2C 的 Alps 触控板。多见于戴尔笔记本及部分 HP EliteBook 型号 |

:::

#### 杂项

* [ECEnabler](https://github.com/1Revenger1/ECEnabler/releases)
  * 修复许多设备上读取电池状态的问题（允许读取超过 8 位的 EC 字段）
  * 支持 OS X 10.7 及以上（10.4 - 10.6 不需要）
* [BrightnessKeys](https://github.com/acidanthera/BrightnessKeys/releases)
  * 自动修复亮度调节按键

受支持 kext 的完整列表请参阅 [Kexts.md](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Kexts.md)

## SSDT

你可能看到 AcpiSamples 文件夹里有一大堆 SSDT，却不知道到底需不需要它们。我们会在**你 config.plist 中具体的 ACPI 小节**里说明你需要哪些 SSDT，因为所需的 SSDT 与平台密切相关，有些甚至与具体机型相关、需要额外配置；如果现在就丢给你一长串 SSDT 让你挑，很容易让人迷路。

[ACPI 入门（Getting started with ACPI）](https://dortania.github.io/Getting-Started-With-ACPI/) 中有一大节关于 SSDT 的内容，包括如何在不同平台上编译它们。

所需 SSDT 的简要总结（这里是源代码，你需要把它们编译成 .aml 文件）：

### 台式机

| 平台 | **CPU** | **EC** | **AWAC** | **NVRAM** | **USB** |
| :-------: | :-----: | :----: | :------: | :-------: | :-----: |
| Penryn | N/A | [SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/ec-fix.html) | N/A | N/A | N/A |
| Lynnfield 与 Clarkdale | ^^ | ^^ | ^^ | ^^ | ^^ |
| Sandy Bridge | [CPU-PM](https://dortania.github.io/OpenCore-Post-Install/universal/pm.html#sandy-and-ivy-bridge-power-management)（在安装后阶段运行） | ^^ | ^^ | ^^ | ^^ |
| Ivy Bridge | ^^ | ^^ | ^^ | ^^ | ^^ |
| Haswell | [SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/Universal/plug.html) | ^^ | ^^ | ^^ | ^^ |
| Broadwell | ^^ | ^^ | ^^ | ^^ | ^^ |
| Skylake | ^^ | [SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/Universal/ec-fix.html) | ^^ | ^^ | ^^ |
| Kaby Lake | ^^ | ^^ | ^^ | ^^ | ^^ |
| Coffee Lake | ^^ | ^^ | [SSDT-AWAC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/awac.html) | [SSDT-PMC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/nvram.html) | ^^ |
| Comet Lake | ^^ | ^^ | ^^ | N/A | [SSDT-RHUB](https://dortania.github.io/Getting-Started-With-ACPI/Universal/rhub.html) |
| AMD (15/16h) | N/A | ^^ | N/A | ^^ | N/A |
| AMD (17/19h) | [用于 B550 和 A520 的 SSDT-CPUR](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-CPUR.aml) | ^^ | ^^ | ^^ | ^^ |

### 高端桌面平台（HEDT）

| 平台 | **CPU** | **EC** | **RTC** | **PCI** |
| :-------: | :-----: | :----: | :-----: | :-----: |
| Nehalem 与 Westmere | N/A | [SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/ec-fix.html) | N/A | N/A |
| Sandy Bridge-E | ^^ | ^^ | ^^ | [SSDT-UNC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/unc0) |
| Ivy Bridge-E | ^^ | ^^ | ^^ | ^^ |
| Haswell-E | [SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/Universal/plug.html) | [SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/Universal/ec-fix.html) | [SSDT-RTC0-RANGE](https://dortania.github.io/Getting-Started-With-ACPI/Universal/awac.html) | ^^ |
| Broadwell-E | ^^ | ^^ | ^^ | ^^ |
| Skylake-X | ^^ | ^^ | ^^ | N/A |

### 笔记本

| 平台 | **CPU** | **EC** | **背光** | **I2C 触控板** | **AWAC** | **USB** | **IRQ** |
| :-------: | :-----: | :----: | :-----------: | :--------------: | :------: | :-----: | :-----: |
| Clarksfield 与 Arrandale | N/A | [SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/ec-fix.html) | [SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/Laptops/backlight.html) | N/A | N/A | N/A | [IRQ SSDT](https://dortania.github.io/Getting-Started-With-ACPI/Universal/irq.html) |
| Sandy Bridge | [CPU-PM](https://dortania.github.io/OpenCore-Post-Install/universal/pm.html#sandy-and-ivy-bridge-power-management)（在安装后阶段运行） | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ |
| Ivy Bridge | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ |
| Haswell | [SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/Universal/plug.html) | ^^ | ^^ | [SSDT-GPI0](https://dortania.github.io/Getting-Started-With-ACPI/Laptops/trackpad.html) | ^^ | ^^ | ^^ |
| Broadwell | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ |
| Skylake | ^^ | [SSDT-EC-USBX](https://dortania.github.io/Getting-Started-With-ACPI/Universal/ec-fix.html) | ^^ | ^^ | ^^ | ^^ | N/A |
| Kaby Lake | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ |
| Coffee Lake（第 8 代）与 Whiskey Lake | ^^ | ^^ | [SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/Laptops/backlight.html) | ^^ | [SSDT-AWAC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/awac.html) | ^^ | ^^ |
| Coffee Lake（第 9 代） | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ |
| Comet Lake | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ | ^^ |
| Ice Lake | ^^ | ^^ | ^^ | ^^ | ^^ | [SSDT-RHUB](https://dortania.github.io/Getting-Started-With-ACPI/Universal/rhub.html) | ^^ |

续表：

| 平台 | **NVRAM** | **IMEI** |
| :-------: | :-------: | :------: |
| Clarksfield 与 Arrandale | N/A | N/A |
| Sandy Bridge | ^^| [SSDT-IMEI](https://dortania.github.io/Getting-Started-With-ACPI/Universal/imei.html) |
| Ivy Bridge | ^^ | ^^ |
| Haswell | ^^ | N/A |
| Broadwell | ^^ | ^^ |
| Skylake | ^^ | ^^ |
| Kaby Lake | ^^ | ^^ |
| Coffee Lake（第 8 代）与 Whiskey Lake | ^^ | ^^ |
| Coffee Lake（第 9 代） | [SSDT-PMC](https://dortania.github.io/Getting-Started-With-ACPI/Universal/nvram.html) | ^^ |
| Comet Lake | N/A | ^^ |
| Ice Lake | ^^ | ^^ |

# 完成这些之后，请前往 [ACPI 入门（Getting Started With ACPI）](https://dortania.github.io/Getting-Started-With-ACPI/)
