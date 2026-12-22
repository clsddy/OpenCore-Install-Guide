---
search: false
---

# OpenCore 与 macOS 11：Big Sur

又到了一年中的这个时候，新的 macOS 测试版也随之发布。下面是你入门所需的所有信息。

::: tip 提醒

**本页将简要讨论为 Big Sur 做准备时具体需要做些什么；关于 Big Sur 变更的深入介绍见：**

* [macOS 11，即 Big Sur 有哪些新变化！](https://dortania.github.io/hackintosh/updates/2020/11/12/bigsur-new.html)

:::

## 目录

[[toc]]

## 前提条件

在正式开始安装 Big Sur 之前，我们需要先讲清楚几件事：

### 受支持的 SMBIOS

Big Sur 从 macOS 中移除了一批基于 Ivy Bridge 和 Haswell 的 SMBIOS，请确认下面没有你的型号：

* iMac14,3 及更早型号
  * 注意，iMac14,4 仍然受支持
* MacPro5,1 及更早型号
* Macmini6,x 及更早型号
* MacBook7,1 及更早型号
* MacBookAir5,x 及更早型号
* MacBookPro10,x 及更早型号

如果你的 SMBIOS 在 Catalina 中受支持，且不在上面列出的移除范围内，那你就可以开始了！

::: details 受支持的 SMBIOS

macOS Big Sur 仍然支持的 SMBIOS：

* iMac14,4 及更新型号
* MacPro6,1 及更新型号
* iMacPro1,1 及更新型号
* Macmini7,1 及更新型号
* MacBook8,1 及更新型号
* MacBookAir6,x 及更新型号
* MacBookPro11,x 及更新型号

包括操作系统支持情况在内的受支持 SMBIOS 完整列表请看这里：[选择合适的 SMBIOS](../smbios-support.md)

:::

如果你想为自己的机器找一个简单的对应方案：

* iMac13,1 应改用 iMac14,4
* iMac13,2 应改用 iMac15,1
* iMac14,2 和 iMac14,3 应改用 iMac15,1
  * 注意：使用 NVIDIA GPU 的 AMD CPU 用户可能更适合 MacPro7,1
* iMac14,1 应改用 iMac14,4

### 受支持的硬件

被移除支持的硬件并不多，主要有以下几项：

* 官方 Ivy Bridge U、H 和 S 系列 CPU。
  * 这些 CPU 仍然可以正常启动，但请注意，Big Sur 不再支持搭载消费级 Ivy Bridge 的 Mac。
  * Ivy Bridge-E CPU 因用于 MacPro6,1，仍然受支持
* Ivy Bridge iGPU 被列入移除计划
  * HD 4000 和 HD 2500；不过目前这些驱动仍存在于 11.0.1 中
* 基于 BCM4331 和 BCM43224 的 WiFi 网卡。
  * 可升级的网卡型号请见 [无线网卡选购指南](https://dortania.github.io/Wireless-Buyers-Guide/)。
  * 一种可能的变通方法是注入经过修补的 IO80211Family，详情请看这里：[IO80211 补丁](https://github.com/khronokernel/IO80211-Patches)
* 部分 SATA 控制器被移除支持
  * 不知出于什么原因，Apple 从 AppleAHCIPort.kext 中移除了 AppleIntelPchSeriesAHCI 类。由于该类被彻底移除，尝试伪装成其他 ID（通常通过 SATA-unsupported.kext 实现）对许多人来说可能会失败，对另一些人则会造成不稳定。
  * 一个部分修复方法是注入 Catalina 的版本，并对冲突符号进行修补。示例 kext 可在此处找到：[修补后的 Catalina AppleAHCIPort.kext](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/CtlnaAHCIPort.kext.zip)
  * 我们建议将 `CtlnaAHCIPort.kext` 的 MinKernel 值设为 20.0.0，以避免潜在冲突。这样它就能同时在 Catalina 和 Big Sur 中工作，如果你愿意，可以移除 SATA-unsupported。

其他值得注意的变更：

* MSI Navi 用户不再需要 `ATY,rom`/`-wegnoegpu` 补丁来启动安装程序
* 第 2 阶段安装需要可正常工作的 NVRAM
  * 华硕 9 系列主板：更多信息请看这里：[Haswell ASUS Z97 Big Sur 更新帖](https://www.reddit.com/r/hackintosh/comments/jw7qf1/haswell_asus_z97_big_sur_update_and_installation/)
  * NVRAM 损坏的 X99 和 X299 用户需要先在另一台机器上安装，完成后再迁移 SSD

### 及时更新的 kext、引导加载程序和 config.plist

请确保使用的是最新版本的 OpenCore、kext 和 config.plist，以免出现奇怪的兼容性问题。你可以按这里所述的方法直接下载并更新 OpenCore 和 kext：

* [更新 OpenCore 和 macOS](https://dortania.github.io/OpenCore-Post-Install/universal/update.html)

如果不确定自己正在使用哪个版本的 OpenCore，可以在终端中运行以下命令：

```sh
nvram 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102:opencore-version
```

* 注意：上述命令需要你在 `Misc -> Security -> ExposeSensitiveData` 中包含位 `0x2`；ExposeSensitiveData 的推荐值为 `0x6`，它包含位 `0x2` 和 `0x4`。

#### AMD 注意事项

**AMD 用户提醒**：别忘了用 AMD OS X 提供的补丁更新你的内核补丁，否则将无法启动 Big Sur：

* [AMD OSX 补丁](https://github.com/AMD-OSX/AMD_Vanilla/)

#### Intel HEDT 注意事项

X79、X99 和 X299 用户请特别留意以下内容。Big Sur 为 ACPI 增加了新的要求，因此你需要获取一些新的 SSDT：

* X79
  * [SSDT-UNC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-UNC.dsl)
* X99
  * [SSDT-UNC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-UNC.dsl)
  * [SSDT-RTC0-RANGE](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-RTC0-RANGE.dsl)
* X299
  * [SSDT-RTC0-RANGE](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-RTC0-RANGE.dsl)

需要预编译文件的用户请看这里：

* [ACPI 入门：预编译的 SSDT](https://dortania.github.io/Getting-Started-With-ACPI/ssdt-methods/ssdt-prebuilt.html)

<a id="known-issues"></a>

### 已知问题

在 Big Sur 中，很多东西都出了问题，主要有以下几项：

* Lilu
  * 主要是用户态修补功能严重受损，这意味着某些功能可能已经失效
  * 包括：
    * DiskArbitrationFixup
    * MacProMemoryNotificationDisabler
    * SidecarEnabler
    * SystemProfilerMemoryFixup
    * NoTouchID
    * WhateverGreen 的 DRM 和 -cdfon 补丁
* AirportBrcmFixup
  * 用 `brcmfx-driver=` 强制加载特定驱动可能有所帮助
    * 例如，BCM94352Z 用户可能需要在 boot-args 中设置 `brcmfx-driver=2` 来解决此问题，其他芯片组则需要不同的变量。
  * 将 AirPortBrcm4360_Injector.kext 的 MaxKernel 设为 19.9.9 可能有所帮助。更多信息见 [仓库说明](https://github.com/acidanthera/AirportBrcmFixup/blob/master/README.md#please-pay-attention)
* SATA 支持损坏
  * 因为 Apple 从 AppleAHCIPort.kext 中移除了 AppleIntelPchSeriesAHCI 类
  * 要解决此问题，请添加 [修补后的 Catalina AppleAHCIPort.kext](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/CtlnaAHCIPort.kext.zip)，并将 MinKernel 设为 20.0.0
* XhciPortLimit 在 macOS 11.3 Beta 2 及更新版本中失效
  * 在 macOS 11.3 及更新版本中，[XhciPortLimit 失效并导致启动循环](https://github.com/dortania/bugtracker/issues/162)。我们建议用户要么安装较旧的操作系统（例如 macOS 10.15，Catalina），要么寻找 11.2.3 或更早版本的 Big Sur 安装程序
    * 出于学习目的，我们在此提供一份副本：[macOS 11.2.3 InstallAssistant(macOS)](https://archive.org/details/install-mac-os-11.2.3-20-d-91)
    * 如果你已经 [映射了 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/) 并禁用了 `XhciPortLimit`，就可以正常启动 macOS 11.3+

另外，虽然不算问题，但 SIP 新增了一个位，因此要正确禁用 SIP，你需要将 `csr-active-config` 设为 `FF0F0000`。更多信息请看这里：[禁用 SIP](../../troubleshooting/extended/post-issues.md#disabling-sip)

## 安装

指南已经针对 Big Sur 进行了更新，请选择适用于你的操作系统环境：

* [macOS 用户](../../installer-guide/mac-install.md)
* [Windows 用户](../../installer-guide/windows-install.md)
* [Linux 用户](../../installer-guide/linux-install.md)

## 故障排查

### 卡在 `Forcing CS_RUNTIME for entitlement`

![图片由 Stompy 提供](../../images/extras/big-sur/readme/cs-stuck.jpg)

实际上，这是 macOS 封存系统卷的阶段；此时看起来像是 macOS 卡住了。**不要重启**，不要以为它已经卡死；这个过程需要相当长的时间才能完成，否则你会破坏安装。

### Intel X99 和 X299 主板卡在 `PCI Configuration Begins`

![](../../images/extras/big-sur/readme/rtc-error.jpg)

如前所述，Intel HEDT 主板可能会在 ACPI 中的 RTC 设备方面出现问题。要解决此问题，你需要检查 RTC 设备，看看缺少哪些区域。更多信息请看这里：[SSDT-RTC0-RANGE.dsl](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-RTC0-RANGE.dsl)

### 卡在 `ramrod`（^^^^^^^^^^^^^）

![图片由 Notiflux 提供](../../images/extras/big-sur/readme/ramrod.jpg)

如果你卡在 `ramrod` 部分附近（具体来说，启动后遇到该错误，再次重启又回到这里，形成循环），这说明你的 SMC 模拟器坏了。要解决此问题，你有 2 种选择：

* 确保使用经过最新构建的 VirtualSMC 和 Lilu，并设置 `vsmcgen=1` 启动参数
* 改用 [Rehabman 的 FakeSMC](https://bitbucket.org/RehabMan/os-x-fakesmc-kozlek/downloads/)（你可以使用前面提到的 `MinKernel`/`MaxKernel` 技巧，将 FakeSMC 限制为仅在 Big Sur 及更高版本中生效）

切换 kext 时，请确保 config.plist 中没有同时启用 FakeSMC 和 VirtualSMC，否则会造成冲突。

### X79 和 X99 在 IOPCIFamily 上发生内核崩溃

这是因为 ACPI 中启用了未使用的 uncore PCI 桥，导致 IOPCIFamily 在探测未知设备时发生内核崩溃。要解决此问题，你需要将 [SSDT-UNC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-UNC.dsl) 添加到系统中

### DeviceProperties 注入失败

在 Big Sur 中，macOS 对设备是否存在于 ACPI 中的要求变得严格得多。尤其是当你为 WhateverGreen 或 AppleALC 注入重要属性时，可能会发现它们不再生效。要确认你的 ACPI 是否定义了该硬件，请在 [IORegistryExplorer](https://github.com/khronokernel/IORegistryClone/blob/master/ioreg-210.zip) 中检查 `acpi-path` 属性：

![](../../images/extras/big-sur/readme/acpi-path.png)

如果没有找到该属性，你需要创建一个提供完整路径的 SSDT，因为你的 ACPI 表中很可能有一个未记录的 PCI 桥。示例请看这里：[SSDT-BRG0](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-BRG0.dsl)

* **注意**：这个问题也可能出现在较旧版本的 macOS 中，不过 Big Sur 最有可能遇到。

### 键盘和鼠标失效

在某些旧式系统上，你可能会发现 USB 端口虽然工作正常，但键盘、鼠标这类基于 HID 的设备却失效了。要解决此问题，请添加以下补丁：

::: details IOHIDFamily 补丁

config.plist -> Kernel -> Patch:

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| Base | String | _isSingleUser |
| Count | Integer | 1 |
| Enabled | Boolean | True |
| Find | Data | |
| Identifier | String | com.apple.iokit.IOHIDFamily |
| Limit | Integer | 0 |
| Mask | Data | |
| MaxKernel | String | |
| MinKernel | String | 20.0.0 |
| Replace | Data | `B801000000C3` |
| ReplaceMask | Data | |
| Skip | Integer | 0 |

[来源](https://applelife.ru/threads/ustanovka-macos-big-sur-11-0-beta-na-intel-pc-old.2944999/page-81#post-884400)

:::

### 在 `max_cpus_from_firmware not yet initialized` 处发生早期内核崩溃

如果在 `max_cpus_from_firmware not yet initialized` 处发生早期内核崩溃，这是由于 macOS Big Sur 内核中新增的 `acpi_count_enabled_logical_processors` 方法导致的。要解决此问题，请确保使用 OpenCore 0.6.0 或更新版本，并启用 `AvoidRuntimeDefrag` Quirk。

* **注意**：由于该内核崩溃发生得很早，你可能只能通过串口日志，或者重启进入一个已知可正常工作的 macOS 安装后查看 NVRAM 中的崩溃日志来获取信息。
  * 大多数用户看到的崩溃信息只有 `[EB|#LOG:EXITBS:START]`

::: details 内核崩溃示例

屏幕显示：

![](../../images/extras/big-sur/readme/onscreen-panic.png)

通过串口日志或 NVRAM：

![](../../images/extras/big-sur/readme/apic-panic.png)

:::

::: details 旧平台边缘情况

在某些硬件上（主要是 HP DC7900），内核仍然无法准确判断硬件支持的线程数。这会导致上述内核崩溃，因此我们需要硬编码 CPU 核心数。

为此，请添加以下补丁（将 B8 **04** 00 00 00 C3 中的 04 替换为你的硬件支持的 CPU 线程数）：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| Base | String | _acpi_count_enabled_logical_processors |
| Count | Integer | 1 |
| Enabled | Boolean | True |
| Find | Data | |
| Identifier | String | Kernel |
| Limit | Integer | 0 |
| Mask | Data | |
| MaxKernel | String | |
| MinKernel | String | 20.0.0 |
| Replace | Data | `B804000000C3` |
| ReplaceMask | Data | |
| Skip | Integer | 0 |

:::

### 无法更新到较新版本的 Big Sur

通常有 2 个主要原因：

* [更新工具损坏](#broken-update-utility)
  * 如果你正在运行测试版，这是最常见的错误，请先尝试此项
* [封存损坏](#broken-seal)

<a id="broken-update-utility"></a>

#### 更新工具损坏

这通常会在每个测试版周期中出现，只需退出测试计划再重新加入：

```sh
# Unenroll from beta catalog
sudo /System/Library/PrivateFrameworks/Seeding.framework/Resources/seedutil unenroll
# Enroll back in
sudo /System/Library/PrivateFrameworks/Seeding.framework/Resources/seedutil enroll DeveloperSeed
```

然后回到设置中检查，更新应该就会出现了。如果没有，请运行以下命令：

```sh
# List software updates via terminal
softwareupdate -l
```

这应该能让更新工具重新正常工作。如果仍有问题，请查看 [封存损坏](#broken-seal) 一节。

<a id="broken-seal"></a>

#### 封存损坏

由于 Apple 为系统盘引入了新的快照机制，现在操作系统更新能否正确应用在很大程度上取决于它。因此，当磁盘的封存被破坏后，macOS 会拒绝更新该磁盘。

要自行验证，请检查 `Snapshot Sealed` 是否返回 YES：

```bash
# List all APFS volumes
diskutil apfs list

# Look for your system volume
Volume disk1s8 A604D636-3C54-4CAA-9A31-5E1A460DC5C0
        ---------------------------------------------------
        APFS Volume Disk (Role):   disk1s8 (System)
        Name:                      Big Sur HD (Case-insensitive)
        Mount Point:               Not Mounted
        Capacity Consumed:         15113809920 B (15.1 GB)
        Sealed:                    Broken
        FileVault:                 No
        |
        Snapshot:                  4202EBE5-288B-4701-BA1E-B6EC8AD6397D
        Snapshot Disk:             disk1s8s1
        Snapshot Mount Point:      /
        Snapshot Sealed:           Yes
```

如果返回 `Snapshot Sealed: Broken`，则你需要按以下步骤处理：

* 更新到 OpenCore 0.6.4 或更新版本
  * 具体来说，需要提交 [`ba10b5d`](https://github.com/acidanthera/OpenCorePkg/commit/1b0041493d4693f9505aa6415d93079ea59f7ab0) 或之后的版本
* 回退到较旧的快照
  * 主要适用于改动过系统卷的用户
  * 回退方法请看这里：[回滚 APFS 快照](../../troubleshooting/extended/post-issues.md#rolling-back-apfs-snapshot)

### 在 `Rooting from the live fs` 处发生内核崩溃

完整错误：

```
Rooting from the live fs of a sealed volume is not allowed on a RELEASE build
```

这是因为 Beta 10 中启用了 Secure Boot 启动，而 OpenCore 版本较旧。只需更新到 0.6.4 即可解决

* 具体来说，需要提交 [`ba10b5d`](https://github.com/acidanthera/OpenCorePkg/commit/1b0041493d4693f9505aa6415d93079ea59f7ab0) 或之后的版本

### 华硕 Z97 和 HEDT（即 X99 和 X299）在第 2 阶段安装时失败

在 Big Sur 中，安装更加依赖原生 NVRAM，否则安装程序会陷入重启循环。要解决此问题，你需要采取以下任一方式：

* 在另一台机器上安装 Big Sur，然后迁移硬盘
* 修复主板的 NVRAM
  * 主要适用于华硕 Z97 系列

关于后者，请看这里：[Haswell ASUS Z97 Big Sur 更新帖](https://www.reddit.com/r/hackintosh/comments/jw7qf1/haswell_asus_z97_big_sur_update_and_installation/)

### 笔记本在 `cannot perform kext scan` 处发生内核崩溃

这是因为内核缓存中存在同一 kext 的多个副本；更具体地说，是存在多个 VoodooInput 副本。请检查 `Kernel -> Add`，确认只启用了 1 份 VoodooInput。

* 注意：VoodooI2C 和 VoodooPS2 都内置了一份 VoodooInput，禁用它中的哪一个取决于个人偏好

### macOS 11.3+ 上出现 "AppleUSBHostPort::createDevice: failed to create device" 后重启

这是因为 [XhciPortLimit 在 macOS 11.3 及更新版本中失效](https://github.com/dortania/bugtracker/issues/162)。要解决此问题，你**必须**在 Kernel -> Quirks 下禁用 XhciPortLimit。在此之前，请确保你已经 [正确映射了 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/)。
