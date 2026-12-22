# 安装后的问题

macOS 正确安装完成后遇到的各类问题。

[[toc]]

## iMessage 和 Siri 无法使用

请参阅[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 小节

## 板载音频无声

请参阅[使用 AppleALC 修复音频](https://dortania.github.io/OpenCore-Post-Install/) 小节

## 重启/关机后 BIOS 被重置或进入安全模式

请参阅[修复 RTC/CMOS 重置](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html) 小节

## 基于 Synaptics PS2 的触摸板无法使用

你可以尝试使用 [SSDT-Enable_DynamicEWMode.dsl](https://github.com/acidanthera/VoodooPS2/blob/master/Docs/ACPI/SSDT-Enable_DynamicEWMode.dsl)。
首先，你需要打开设备管理器（Device Manager），然后进入以下位置：

```
Device Manager -> Mice and other pointing devices -> Double click on your trackpad -> Properties -> Details > BIOS device name
```

然后下载 [SSDT-Enable_DynamicEWMode.dsl](https://github.com/acidanthera/VoodooPS2/blob/master/Docs/ACPI/SSDT-Enable_DynamicEWMode.dsl)。
默认情况下，它使用 `PCI0.LPCB.PS2K` 作为路径，你需要相应地重命名。

```c
External (_SB_.PCI0.LPCB.PS2K, DeviceObj) <- Rename this

    Name(_SB.PCI0.LPCB.PS2K.RMCF, Package()  <- Rename this

```

然后用 MaciASL 编译，复制到你的 `OC/ACPI` 文件夹，并在 config 中添加它，这样就可以了。

* 注意：虽然这在大多数情况下都能用，但触摸板可能会卡顿，而且你可能无法使用物理按键（[更多详情](https://github.com/acidanthera/bugtracker/issues/890)）。如果你可以不用触摸板，那么下面这个方案可能更好：

找到你鼠标的 ACPI 路径（见上文），然后下载 [SSDT-DisableTrackpadProbe.dsl](https://github.com/acidanthera/VoodooPS2/blob/master/Docs/ACPI/SSDT-DisableTrackpadProbe.dsl)。默认情况下它使用 `PCI0.LPCB.PS2K`，如有需要请将其改为你的 ACPI 路径：

```c
External (_SB_.PCI0.LPCB.PS2K, DeviceObj) <- Rename this

    Name(_SB.PCI0.LPCB.PS2K.RMCF, Package() <- Rename this
```

## 修复 Dell 无 break 功能的 PS2 键盘按键

对于按键按下后不弹起（即无限连按）的问题，你需要启用 VoodooPS2 的 Dell 配置文件。

首先，你需要在设备管理器中找到 ACPI 键盘对象的路径：

```
Device Manager -> Keyboards -> Double click on your keyboard -> Properties -> Details > BIOS device name
```

之后，下载 [SSDT-KEY-DELL-WN09.dsl](https://github.com/acidanthera/VoodooPS2/blob/master/Docs/ACPI/SSDT-KEY-DELL-WN09.dsl)，并根据需要把 ACPI 路径改为上面查到的路径：

```c
External (_SB_.PCI0.LPCB.PS2K, DeviceObj) <- Rename this

    Method(_SB.PCI0.LPCB.PS2K._DSM, 4) <- Rename this
```

## AMD X570 平台缺少 macOS GPU 加速

请检查以下各项：

* GPU 支持 UEFI（GTX 7XX/2013 及以后）
* BIOS 中已关闭 CSM
* 强制使用 PCIe 3.0 链路速率

## DRM 失效

请参阅[修复 DRM](https://dortania.github.io/OpenCore-Post-Install/universal/drm.html) 小节

## MacPro7,1 提示“Memory Modules Misconfigured”

请按照这里的指南操作：

* [修复 MacPro7,1 内存错误](https://dortania.github.io/OpenCore-Post-Install/universal/memory.html)

如果你只是想关闭这条通知（而不是错误本身），那就足够了。对于这类用户，我们推荐安装 [RestrictEvents](https://github.com/acidanthera/RestrictEvents/releases)。

## AMD 平台上的应用崩溃

~~简单的解决办法：买 Intel~~

在 AMD 平台上，只要 Apple 的软件调用 CPU 特有的函数，应用要么无法工作，要么直接崩溃。以下是一些应用及其“修复方法”：

* Adobe 产品并不总是能用
  * 一些修复方法可在此处找到：[Adobe 修复方案](https://adobe.amd-osx.com/)
  * 请注意，这些修复只是禁用了相应功能，并不是真正的修复
* 基于 AppleHV 框架运行的虚拟机无法使用（例如 Parallels 15、VMware）
  * VirtualBox 可以正常使用，因为它不依赖 AppleHV
  * VMware 10 及更早版本也可以用
  * 已知 Parallels 13.1.0 及更早版本也可用
* Docker 无法使用
  * 唯一可行的方案是 Docker toolbox，它基于 VirtualBox，但这个版本缺少很多功能
* IDA Pro 无法安装
  * 安装程序中有针对 Intel 的检查，应用本身应该没问题
* 15/16h 型号 CPU 上网页崩溃
  * 请按照 UPDATE 5 之后的说明操作：[修复网页崩溃](https://www.insanelymac.com/forum/topic/335877-amd-mojave-kernel-development-and-testing/?do=findComment&comment=2661857)

## AMD 平台上的睡眠崩溃

这通常出现在使用芯片组 USB 控制器的 AMD 平台上，尤其是 Ryzen 系列及更新型号。判断是否存在此问题的主要方法是，在睡眠或唤醒后检查日志：

* 在终端中：
  * `log show --last 1d | grep -i "Wake reason"`

应该会得到类似下面的结果：

```
Sleep transition timed out after 180 seconds while calling power state change callbacks. Suspected bundle: com.apple.iokit.IOUSBHostFamily.
```

你可以通过 IOReg 查看哪个控制器是 XHC0，并检查其 Vendor ID（AMD 芯片组为 1022）来进一步确认。解决这个睡眠问题的方法有两种：

* 完全避开芯片组 USB（理想做法是通过 SSDT 设置 `_STA = 0x0` 直接禁用该控制器）
* 将 USBX 的电源属性修正为该控制器所期望的值

## 虚拟机中无法使用 AssetCache 内容缓存

类似下面的错误：

```bash
$ sudo AssetCacheManagerUtil activate
AssetCacheManagerUtil[] Failed to activate content caching: Error Domain=ACSMErrorDomain Code=5 "virtual machine"...
```

是由于 sysctl 暴露了 `VMM` 标志所致。

应用 [VmAssetCacheEnable](https://github.com/ofawx/VmAssetCacheEnable) 内核补丁来伪装该标志，即可恢复正常运行。

## Coffee Lake 平台无法唤醒

在 macOS 10.15.4 中，AGPM 发生了一些变化，可能导致 Coffee Lake 平台出现唤醒问题。具体来说，连接到 iGPU 的显示器会无法唤醒。解决方法如下：

* 在 boot-args 中添加 `igfxonln=1`
* 确保你使用的是 [WhateverGreen v1.3.8](https://github.com/acidanthera/WhateverGreen/releases) 或更新版本

## 双显卡笔记本无法调节亮度

在 macOS 11.3 中，背光控制机制发生了一些变化，默认让启用了 MUX 的双显卡笔记本由 dGPU 控制背光。不过，只有 Optimus 的笔记本不受影响，因为这类机器本来就需要禁用 dGPU。具体来说，只有同时满足以下条件的双显卡笔记本会出现此问题：内屏由 iGPU 输出，外接屏幕由 dGPU 输出（部分移动工作站上的 `Hybrid Mode`）。要解决这个问题，你可以禁用 iGPU 或 dGPU，或者按下面的方法操作：

* 确认已安装 SSDT-PNLF（即 EFI/OC/ACPI 中有该文件，且 config.plist -> ACPI -> Add 中已添加）

* 在 `PciRoot(0x0)/Pci(0x2,0x0)` 下添加以下内容：

`@0,backlight-control | Data | 01000000`

`applbkl | Data | 01000000`

`AAPL,backlight-control | Data | 01000000`

`AAPL00,backlight-control | Data | 01000000`

* 在 dGPU 的 PCI 地址下添加以下内容：

`@0,backlight-control | Data | 00000000`

`applbkl | Data | 00000000`

`AAPL,backlight-control | Data | 00000000`

`AAPL00,backlight-control | Data | 00000000`

## 没有温度/风扇传感器读数

有几件事需要说明：

* iStat Menus 尚不支持 MacPro7,1 的读数
* VirtualSMC 内置的传感器不支持 AMD

对于 iStat，你只能等待更新。AMD 用户可以使用以下之一：

* [SMCAMDProcessor](https://github.com/trulyspinach/SMCAMDProcessor/releases)
  * 仍处于早期 beta 阶段，但已经做了非常出色的工作，注意它主要在 Ryzen 上进行了测试
* [FakeSMC3_with_plugins](https://github.com/CloverHackyColor/FakeSMC3_with_plugins/releases)

**AMD 用户使用 FakeSMC 的注意事项**：

* 在 FakeSMC 下支持 FileVault 需要额外的工作
* 确保不存在其他 SMC kext，特别是来自 [VirtualSMC](https://github.com/acidanthera/VirtualSMC/releases) 的那些

## 报错“You can't change the startup disk to the selected disk”

这通常是由于 Windows 驱动器的分区布局不规整造成的，具体来说是 EFI 分区不是第一个分区。要解决这个问题，我们需要启用这个 Quirk：

* `PlatformInfo -> Generic -> AdviseFeatures -> True`

![](../../images/troubleshooting/troubleshooting-md/error.png)

## 选择启动磁盘后设置未正确生效

如果你在启动磁盘（Startup Disk）中无法正确应用新的启动项，最可能的原因是 I/O Registry 中缺少 `DevicePathsSupported`。要解决这个问题，请确保使用 `PlatformInfo -> Automatic -> True`。

缺少 `DevicePathsSupported` 的示例：

* [Default DevicePath match failure due to different PciRoot #664](https://github.com/acidanthera/bugtracker/issues/664#issuecomment-663873846)

## macOS 唤醒后时间错误

有些人可能会注意到一个奇怪的现象：唤醒后 macOS 的时间会暂时不对，过一会儿通过网络时间校对才自动纠正。这个问题的根本原因很可能是你的 RTC 没有在走时，更换一颗新的 CMOS 电池即可解决（注意 Z270 及更新平台对电压相当挑剔，请谨慎选择）。

要验证 RTC 是否正常工作：

* 下载 [VirtualSMC v1.1.5+](https://github.com/acidanthera/virtualsmc/releases) 并运行 smcread 工具：

```bash
/path/to/smcread -s | grep CLKT
```

![](../../images/extras/big-sur/readme/rtc-1.png)

这应该会给你一个十六进制值，换算后应等于相对于库比蒂诺（Cupertino）从午夜起经过的时间。

以本例来说，我们取这个值（`00010D13`），先转换为十进制，再除以 3600。这样就能得到相对于库比蒂诺从午夜起大约经过的时间（单位：秒）。

* 00010D13（转换为十六进制）-> 68883（除以 3600 得到小时数）-> 19.13h（即 19:07:48）

接下来，让你的黑苹果（Hackintosh）睡眠一会儿再唤醒，然后再次检查 CLKT 值，看看它是偏差更大了，还是有一个固定的差值。如果你发现它几乎没有随经过的时间走动，那就需要考虑换一颗新电池（电压要正确）。

## 外接显示器无法调节音量/亮度

说来也怪，macOS 锁定了数字音频的控制权。为了恢复一些功能，[MonitorControl](https://github.com/the0neyouseek/MonitorControl/releases) 这款应用在改善 macOS 的支持方面做了非常出色的工作。

## macOS 与 Windows 时间不一致

这是由于 macOS 使用 UTC 时间，而 Windows 依赖格林威治时间（GMT），所以你需要强制其中一个系统以另一种方式计时。我们强烈建议修改 Windows，因为这样破坏性小得多，也少受罪：

* [安装 Bootcamp 工具](https://dortania.github.io/OpenCore-Post-Install/multiboot/bootcamp.html)
* [修改 Windows 注册表](https://superuser.com/q/494432)

<a id="disabling-sip"></a>

## 禁用 SIP

SIP，更准确的说法是系统完整性保护（System Integrity Protection），是一种安全技术，旨在阻止恶意软件和最终用户损害操作系统。SIP 最早随 OS X El Capitan 推出，随着时间推移，它在 macOS 中控制的东西越来越多，包括限制修改受保护的文件位置，以及限制使用 `kextload` 加载第三方 kext（OpenCore 不受影响，因为 kext 是在启动时注入的）。为了解决这个问题，Apple 在 NVRAM 变量 `csr-active-config` 中提供了众多配置选项，你可以在 macOS 恢复模式环境中设置，也可以在 OpenCore 的 NVRAM 部分设置（后者将在下文讨论）。

* <span style="color:red">警告：</span> 禁用 SIP 可能破坏系统功能，例如 macOS 11 Big Sur 及更高版本中的软件更新。请务必小心，只禁用特定的 SIP 值，而不要一刀切地禁用 SIP，以免出现这些问题。
  * 启用 `CSR_ALLOW_UNAUTHENTICATED_ROOT` 和 `CSR_ALLOW_APPLE_INTERNAL` 是导致用户无法更新系统的常见选项

你可以选择不同的值来启用或禁用 SIP 的某些标志。一些有用的辅助工具有 [BitmaskDecode](https://github.com/corpnewt/BitmaskDecode) 和 [csrstat](https://github.com/JayBrown/csrstat-NG)。常用值如下（字节已经为你预先做了十六进制字节序交换，注意它们应放在 NVRAM -> Add -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> csr-active-config 下）：

* `00000000` - 完全启用 SIP（0x0）。
* `03000000` - 禁用 kext 签名校验（0x1）和文件系统保护（0x2）。
* `FF030000` - 禁用 [macOS High Sierra 中的所有标志位](https://opensource.apple.com/source/xnu/xnu-4570.71.2/bsd/sys/csr.h.auto.html)（0x3ff）。
* `FF070000` - 禁用 [macOS Mojave 中的所有标志位](https://opensource.apple.com/source/xnu/xnu-4903.270.47/bsd/sys/csr.h.auto.html)以及 [macOS Catalina 中的所有标志位](https://opensource.apple.com/source/xnu/xnu-6153.81.5/bsd/sys/csr.h.auto.html)（0x7ff），因为 Apple 新增了一个可执行文件策略的值。
* `FF0F0000` - 禁用 macOS Big Sur 中的所有标志位（0xfff），它又新增了一个用于[已认证根卷的标志位](https://eclecticlight.co/2020/06/25/big-surs-signed-system-volume-added-security-protection/)。

**注意**：用 OpenCore 禁用 SIP 与 Clover 有较大不同，具体来说，除非在 `Delete` 小节中明确指定，否则 NVRAM 变量不会被覆盖。所以，如果你已经通过 OpenCore 或 macOS 设置过一次 SIP，就必须覆盖该变量：

* `NVRAM -> Delete -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> csr-active-config`
  
![](../../images/troubleshooting/troubleshooting-md/sip.png)

## 写入 macOS 系统分区

从 macOS Catalina 开始，Apple 把操作系统和用户数据拆分成了两个卷，其中系统卷默认是只读的。要让这些驱动器可写，我们需要做几件事：

* 注意：如果系统分区已被修改，使用 `SecureBootModel` 的用户可能会陷入 RecoveryOS 启动循环。解决方法：重置 NVRAM，并将 `SecureBootModel` 设为 `Disabled`

**macOS Catalina**

1. [禁用 SIP](#disabling-sip)
2. 将驱动器挂载为可写（在终端中运行 `sudo mount -uw /`）

**macOS Big Sur**

1. [禁用 SIP](#disabling-sip)
2. 将驱动器挂载为可写（命令见下面链接）

* 注意：由于 macOS Big Sur 及更新版本的更新机制，修改系统卷实际上可能破坏系统更新。请谨慎操作

以下命令基于 Apple 的 KDK 文档：

```bash
# First, create a mount point for your drive
mkdir ~/livemount

# Next, find your System volume
diskutil list

# From the below list, we can see our System volume is disk5s5
/dev/disk5 (synthesized):
   #:                       TYPE NAME                    SIZE       IDENTIFIER
   0:      APFS Container Scheme -                      +255.7 GB   disk5
                                 Physical Store disk4s2
   1:                APFS Volume ⁨Big Sur HD - Data⁩       122.5 GB   disk5s1
   2:                APFS Volume ⁨Preboot⁩                 309.4 MB   disk5s2
   3:                APFS Volume ⁨Recovery⁩                887.8 MB   disk5s3
   4:                APFS Volume ⁨VM⁩                      1.1 MB     disk5s4
   5:                APFS Volume ⁨Big Sur HD⁩              16.2 GB    disk5s5
   6:              APFS Snapshot ⁨com.apple.os.update-...⁩ 16.2 GB    disk5s5s

# Mount the drive(ie. disk5s5)
sudo mount -o nobrowse -t apfs  /dev/disk5s5 ~/livemount

# Now you can freely make any edits to the System volume

# If you edited either the S*/L*/Kernel, S*/L*/Extensions or L*/Extensions,
# you will need to rebuild the kernel cache
sudo kmutil install --volume-root ~/livemount --update-all

# Finally, once done editing the system volume we'll want to create a new snapshot
sudo bless --folder ~/livemount/System/Library/CoreServices --bootefi --create-snapshot
```

<a id="rolling-back-apfs-snapshot"></a>

## 回滚 APFS 快照

从 macOS Big Sur 开始，系统卷会被制作快照，因此当系统更新因 seal（密封校验）损坏而失败时，你可以借此回滚。得益于每次系统更新都会创建新快照，我们也有不少可以回滚的选择。

要回滚，首先需要重启进入恢复分区，然后选择“从时间机器备份恢复”（Restore From Time Machine Backup）：

![](./../../images/troubleshooting/troubleshooting-md/snapshots.jpg)

* [图片来源：Lifewire](https://www.lifewire.com/roll-back-apfs-snapshots-4154969)

## Apple Watch 解锁问题

如果你遇到 Apple Watch 解锁问题，请检查以下各项：

* 你有一块支持低功耗蓝牙（4.0+）的 Apple 无线网卡
* 你的手表和 Mac 登录的是同一个账户
* iServices 工作正常（例如 iMessage）
* 系统偏好设置的安全性与隐私中有“使用 Apple Watch 解锁”选项

![](../../images/troubleshooting/troubleshooting-md/watch-unlock.png)

如果以上都满足，但解锁仍有问题，我们建议对照下面的指南排查：

* [修复自动解锁](https://forums.macrumors.com/threads/watchos-7-beta-5-unlock-mac-doesnt-work.2250819/page-2?post=28904426#post-28904426)

## 通过 HDMI 输出 4K 的问题

对于带有 HDMI 2.0 接口但分辨率异常的机器，请检查以下各项：

* 在 Windows 下 4K 输出正常
* 显示器已明确设置为 HDMI 2.0
  * 如果使用 HDMI 转 DisplayPort 转换器，请确保显示器设置为 DisplayPort 1.2 或更高
* 确保已分配足够的 iGPU 显存
  * 对于 Broadwell 及更新平台，预期应分配 64MB
  * 依赖 WhateverGreen 的 `framebuffer-stolenmem` 属性的机器要注意，这可能导致 4K 输出问题。请确保能将 iGPU 显存设置为 64MB，从而移除这些属性
* 笔记本和许多台式机用户可能需要这个启动参数：
  * `-cdfon`

其他所有故障排查问题，请参考 [WhateverGreen 的 Intel 文档](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md)
