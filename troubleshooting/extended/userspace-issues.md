# 用户空间问题

在已启动安装程序并加载图形界面之后遇到的问题。

[[toc]]

## macOS 安装程序显示俄语

示例配置默认是俄语，因为斯拉夫人统治着黑苹果世界（笑）。请检查 `NVRAM -> Add -> 7C436110-AB2A-4BBB-A880-FE41995C9F82` 下的 `prev-lang:kbd` 值。美式键盘请设为 `656e2d55533a30`（即 en-US:0），完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)。如果你使用简单的文本编辑器（如 UEFI Shell、Notepad++ 等），`656e2d55533a30` 对应的是 `ZW4tVVM6MA==`

你可能还需要在启动选择器中重置 NVRAM

* 注意：已知 ThinkPad 笔记本在 OpenCore 中重置 NVRAM 后会变半砖，我们建议在这些机器上通过更新 BIOS 来重置 NVRAM。

还是不行？那就来点狠的。我们强制删除这个属性，让 OpenCore 重新构建它：

`NVRAM -> Delete -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> Item 0`，然后将其 Type 设为 `String`，Value 设为 `prev-lang:kbd`

![](../../images/troubleshooting/troubleshooting-md/lang.png)

## macOS 安装程序已损坏

如果你是在 2019 年 10 月之前下载的 macOS，那么安装程序的证书很可能已经过期。有两种修复方法：

* 下载最新版本的 macOS
* 在终端中把日期改到证书仍然有效的日期

对于后一种方法：

* 断开所有网络设备（拔掉以太网线、关闭 Wi-Fi）
* 在恢复模式终端中把日期设为 2019 年 9 月 1 日：

```
date 0901000019
```

<a id="stuck-on-or-near-ioconsoleusers-gioscreenlock-giolockstate-3"></a>

## 卡在 `IOConsoleUsers: gIOScreenLock...`/`gIOLockState (3...` 附近或卡死

这发生在 GPU 完全初始化之前，请检查以下各项：

* GPU 支持 UEFI（GTX 7XX/2013 及更新）
* BIOS 中已关闭 CSM
* 强制使用 PCIe 3.0 链路速率
* 如果使用 iGPU，请再次确认 ig-platform-id 和 device-id 有效。
  * 桌面版 UHD 630 可能需要改用 `00009B3E`
* 尝试各种 [WhateverGreen 修复方法](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md)
  * `-igfxmlr` 启动参数。这个问题也可能表现为“Divide by Zero”错误。
* Coffee Lake iGPU 用户在 10.15.4 及更新版本中还可能需要 `igfxonln=1`

## 笔记本屏幕花屏

在 UEFI 设置中启用 CSM。该选项可能显示为“Boot legacy ROMs”或其他 legacy 相关设置。

## 笔记本和一体机在 `IOConsoleUsers: gIOScreenLock...` 之后黑屏

请检查以下各项：

* 已安装 SSDT-PNLF（即 EFI/OC/ACPI 中有文件，同时 config.plist -> ACPI -> Add 中有条目）
* 已在 `DeviceProperties -> Add -> PciRoot(0x0)/Pci(0x2,0x0)` 下正确设置 iGPU 属性
* Coffee Lake 及更新的笔记本，请在 boot-args 中添加 `-igfxblr`
  * 或者，在 `PciRoot(0x0)/Pci(0x2,0x0)` 下添加 `enable-backlight-registers-fix | Data | 01000000`

此外，请检查[卡在 `IOConsoleUsers: gIOScreenLock...` 附近或卡死](#stuck-on-or-near-ioconsoleusers-gioscreenlock-giolockstate-3) 中提到的问题

## Navi 显卡在 `IOConsoleUsers: gIOScreenLock...` 之后黑屏

* 在启动参数中添加 `agdpmod=pikera`
* 尝试切换不同的显示输出接口
* 尝试使用 MacPro7,1 SMBIOS，并加上启动参数 `agdpmod=ignore`

微星（MSI）Navi 显卡用户需要应用这里提到的补丁：[安装程序与 5700XT 不兼容 #901](https://github.com/acidanthera/bugtracker/issues/901)

具体来说，在 `Kernel -> Patch` 下添加以下条目：

```
Base:
Comment: Navi VBIOS Bug Patch
Count: 1
Enabled: YES
Find: 4154592C526F6D2300
Identifier: com.apple.kext.AMDRadeonX6000Framebuffer
Limit: 0
Mask:
MinKernel:
MaxKernel:
Replace: 414D442C526F6D2300
ReplaceMask:
Skip: 0
```

<a id="frozen-in-the-macos-installer-after-30-seconds"></a>

## 在 macOS 安装程序中约 30 秒后卡死

这很可能是 NullCPUPowerManagement 有问题或完全缺失导致的——AMD OSX 的 Vanilla Guide 上托管的那份已经损坏。去催 Shannee 修复它吧。要解决此问题，请从 `Kernel -> Add` 和 `EFI/OC/Kexts` 中移除 NullCPUPowerManagement，然后在 `Kernel -> Emulate` 下启用 `DummyPowerManagement`

## 15h/16h CPU 在“数据与隐私”界面后重启

UPDATE 2 之后请按照这里的说明操作：[修复数据与隐私界面后重启](https://www.insanelymac.com/forum/topic/335877-amd-mojave-kernel-development-and-testing/?do=findComment&comment=2658085)

## macOS 在登录前冻结

这是 TSC 出问题的常见表现，大多数系统添加 [CpuTscSync](https://github.com/lvs1974/CpuTscSync) 即可

对于 Skylake-X，包括华硕（Asus）和 EVGA 在内的许多固件不会写入所有核心。因此我们需要使用 [TSCAdjustReset](https://github.com/interferenc/TSCAdjustReset) 在冷启动和唤醒时重置 TSC。编译好的版本可在这里找到：[TSCAdjustReset.kext](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/TSCAdjustReset.kext.zip)。请注意，你**必须**打开该 kext（在 Finder 中显示包内容，`Contents -> Info.plist`），把 Info.plist -> `IOKitPersonalities -> IOPropertyMatch -> IOCPUNumber` 改为你的 CPU 线程数对应的编号（从 `0` 开始计数）（例如 i9 7980XE 是 18 核，共 36 线程，因此应填 `35`）

最常见的 TSC 问题表现如下：

情况 1    |  情况 2
:-------------------------:|:-------------------------:
![](../../images/troubleshooting/troubleshooting-md/asus-tsc.png)  |  ![](../../images/troubleshooting/troubleshooting-md/asus-tsc-2.png)

<a id="mediakit-reports-not-enough-space"></a>

## MediaKit 报告空间不足

此错误是由于 EFI 分区太小：默认情况下 Windows 创建的 EFI 只有 100MB，而 macOS 期望 200MB。有两种解决方法：

* 将该驱动器的 EFI 扩展到 200MB（如何操作请自行搜索）
* 格式化整个驱动器，而不是只格式化分区
  * 注意：默认情况下磁盘工具只显示分区，按 Cmd/Win+2 可显示所有设备（也可以点击显示按钮）

默认           |  显示所有设备（Cmd+2）
:-------------------------:|:-------------------------:
![](../../images/troubleshooting/troubleshooting-md/Default.png)  |  ![](../../images/troubleshooting/troubleshooting-md/Showalldevices.png)

## 磁盘工具（DiskUtility）无法抹掉

这可能是以下 5 个问题中的 1 个（或多个）：

* 格式化的是分区而不是整个驱动器，参见 [MediaKit 报告空间不足](#mediakit-reports-not-enough-space)
* 磁盘工具有一个奇怪的 bug，首次抹掉可能失败，请再试一次
* BIOS 中的 SATA 热插拔（Hot-plug）支持导致问题（尝试禁用此选项）
* 固件过旧，请确保驱动器已更新到最新固件
* 最后，也可能只是你的驱动器坏了

## 磁盘工具中不显示 SATA 驱动器

* 确保 BIOS 中的 SATA 模式为 AHCI
* 某些 SATA 控制器可能不被 macOS 官方支持，遇到这种情况请下载 [CtlnaAHCIPort.kext](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/CtlnaAHCIPort.kext.zip)
  * 对于非常老旧的 SATA 控制器，[AHCIPortInjector.kext](https://www.insanelymac.com/forum/files/file/436-ahciportinjectorkext/) 可能更合适。

## 卡在“剩余 2 分钟”

![](../../images/troubleshooting/troubleshooting-md/2-min-remaining.jpeg)

此错误与 macOS 写入某些 NVRAM 变量（供系统下次启动使用）的阶段直接相关，因此当 NVRAM 出现问题时就会卡在这里。

要解决此问题，有几种选择：

* 300 系列 Intel 芯片组修复（即 Z390）：
  * [SSDT-PMC](https://dortania.github.io/Getting-Started-With-ACPI/)
* 其他平台可以在 config.plist 中设置以下内容：
  * LegacyEnable -> YES
  * LegacyOverwrite -> YES
  * WriteFlash -> YES

## 无法连接到恢复服务器

如果你是在 Windows 或 Linux 中制作安装盘的，这说明你的 USB 安装盘是基于恢复模式的。也就是说，磁盘上只有 macOS 安装程序的一小部分，其余部分必须在安装程序中从 Apple 服务器下载。我们之所以不提供完整安装盘的制作指南，是因为 HFS 驱动和其他工具并不稳定，经常导致数据损坏。

要解决此错误，有几种选择：

* 确保你有可用的以太网或 Wi-Fi 连接
  * 在安装程序中打开 `Utilties` 菜单下的 `Network Utility`（网络工具），看看你的网卡是否出现
    * 如果网卡**没有**出现，很可能是缺少正确的网络 kext
      * 请参考这里：[以太网 kext](../../ktext.md#ethernet) 和[查找你的硬件](../../find-hardware.md)
    * 如果网卡**确实**出现了，接下来在安装程序的终端中运行 `ping -c3 www.google.com`，确认网络连接正常
      * 如果没有任何输出，可能是你的网络或 kext 出了问题
        * 如果新版 kext 在你的硬件上有奇怪的 bug，我们建议尝试旧版本的 kext
      * 如果确实有返回，那么问题出在 Apple 那边。很遗憾，你只能换个时间再尝试安装

| 检查网卡 | Ping |
| :--- | :--- |
| ![](../../images/troubleshooting/troubleshooting-md/check-network.png) | ![Ping](../../images/troubleshooting/troubleshooting-md/ping.png) |

## Big Sur 中键盘和鼠标失效

在某些旧系统（如 Core2 Duo/2010 及更早）上，你可能会发现 USB 端口工作正常，但键盘、鼠标这类基于 HID 的设备却失效了。要解决此问题，请添加以下补丁：

::: details IOHIDFamily 补丁

config.plist -> Kernel -> Patch:

| Key | Type | Value |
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

## 卡在 `Your Mac needs a firmware update in order to install to this volume`

如果你在安装到 APFS 卷时被提示需要更新固件，这很可能说明 SMBIOS 表已过时。首先请检查以下各项：

* 已启用 `PlatformInfo -> Automatic`
* `UpdateSMBIOSMode` 设为 `Create`
  * 确保 `CustomSMBIOSGuid` 已禁用
  * 对于戴尔和 VAIO 机器，请确保启用 `CustomSMBIOSGuid`，并把 `UpdateSMBIOSMode` 设为 `Custom`
    * `CustomSMBIOSGuid` 与 `UpdateSMBIOSMode` 应始终成对配合
* 使用的是当前 macOS 版本支持的 SMBIOS
  * 即没有使用 `-no_compat_check`
* 使用的是最新版本的 OpenCore

如果仍然出现此错误，那么很可能是 OpenCore 本身包含过时的 SMBIOS 信息。我们建议换成一个相近的 SMBIOS，看看问题是否解决。完整的 SMBIOS 列表见：[选择合适的 SMBIOS](../../extras/smbios-support.md)
