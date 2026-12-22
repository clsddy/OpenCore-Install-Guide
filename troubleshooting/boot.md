# 理解 macOS 启动过程

在排查黑苹果故障时，要真正理解你*卡在哪里*可能有点困难，因为你想搜索的关键词在 Google 上可能什么都匹配不到。本页虽然不能解决你所有的问题，但至少能帮助你更好地理解自己卡在 macOS 启动过程的哪个阶段，并希望给你一些关于为什么卡住的头绪。

## OpenCore 引导阶段

这一节会比较简短，因为 OpenCore 的启动问题相当罕见，通常只是简单的用户操作失误：

* 系统通电并搜索启动设备
* 系统在 OpenCore USB 盘的 EFI/BOOT/ 下找到 BOOTx64.efi
* BOOTx64.efi 被加载，随后链式加载 EFI/OC/ 下的 OpenCore.efi
* NVRAM 属性被应用
* 从 EFI/OC/Drivers 加载 EFI 驱动
* 安装图形输出协议（GOP）
* 从 EFI/OC/ACPI 加载 ACPI 表
* 应用 SMBIOS 数据
* OpenCore 加载完毕，并向你展示所有可用的启动选项
* 现在你开始引导 macOS 安装程序

如果你在这一阶段遇到启动问题，主要需要检查：

* [卡在 `no vault provided!`](./extended/opencore-issues.md#stuck-on-no-vault-provided)
* [看不到 macOS 分区](./extended/opencore-issues.md#can-t-see-macos-partitions)
* [引导 OpenCore 后重启回到 BIOS](./extended/opencore-issues.md#booting-opencore-reboots-to-bios)

其余可能的问题请参见：

* [OpenCore 启动问题](./extended/opencore-issues.md)

## boot.efi 交接阶段

![](../images/troubleshooting/boot-md/1-boot-efi.png)

这里轮到 macOS 的引导加载程序（boot.efi）登场，它具体做的是为内核加载准备好环境，同时也是 OpenCore 注入 kext 的地方。如果你卡在这一步，很可能是加载内核时出了问题，主要嫌疑如下：

* [卡在 EndRandomSeed](./extended/kernel-issues.md#stuck-on-endrandomseed)
* [卡在 `[EB|#LOG:EXITBS:START]`](./extended/kernel-issues.md#stuck-on-eb-log-exitbs-start)
* [`Couldn't allocate runtime area` 错误](./extended/kernel-issues.md#couldn-t-allocate-runtime-area-errors)

其余可能的问题请参见：

* [内核相关问题](./extended/kernel-issues.md)

**注意**：在 macOS 10.15.4 中，Apple 更改了 boot.efi 的调试协议，所以输出看起来会和以前大不相同，但所有规则依然适用

## XNU/内核交接阶段

现在 boot.efi 已经为我们准备好了一切，接下来就可以看内核大显身手了。这一阶段通常被称为[Root 阶段（Rooting phase）](https://developer.apple.com/library/archive/documentation/Darwin/Conceptual/KernelProgramming/booting/booting.html)：

![](../images/troubleshooting/boot-md/2-kernel-start.png)

这一阶段会验证 SMBIOS 数据、加载 ACPI 表/kext，macOS 尝试把所有东西安排妥当。此处的失败通常由以下原因导致：

* 损坏的 SSDT
* 损坏的 kext（或在 config.plist -> Kernel -> Add 中设置不正确）
* 混乱的内存映射

更多排查信息请参见：

* [内核崩溃 `Cannot perform kext summary`](./extended/kernel-issues.md#kernel-panic-cannot-perform-kext-summary)
* [因 `Invalid frame pointer` 导致的内核崩溃](./extended/kernel-issues.md#kernel-panic-on-invalid-frame-pointer)

![](../images/troubleshooting/boot-md/5-apfs-module.png)

接下来我们看到 `[ PCI configurations begin ]`，这一阶段可以看作是对我们系统、注入的 kext 和 SSDT 的硬件测试，IOKit 也在这里开始探测硬件以寻找可挂接的设备。

这里主要测试的内容有：

* 嵌入式控制器（Embedded Controller）
* 存储设备（NVMe、SATA 等）
* PCI/e
* NVRAM
* RTC
* PS2 和 I2C

关于如何绕过这一阶段的更具体信息，请参见：

* [卡在 `RTC...`、`PCI Configuration Begins`、`Previous Shutdown...`、`HPET`、`HID: Legacy...`](./extended/kernel-issues.md#stuck-on-rtc-pci-configuration-begins-previous-shutdown-hpet-hid-legacy)

![](../images/troubleshooting/boot-md/6-USB-setup.png)

这里是 15 端口限制和 USB 映射发挥作用的地方，也是臭名昭著的“Waiting for Root Device”错误出现的地方，主要需要检查：

* [“Waiting for Root Device”或禁止符号错误](./extended/kernel-issues.md#waiting-for-root-device-or-prohibited-sign-error)

![](../images/troubleshooting/boot-md/8-dsmos-arrived.png)

这里是 FakeSMC/VirtualSMC 登场施展魔法的地方。DSMOS 本身是一个 kext，它会验证你的系统是否具有 SMC，并请求一个密钥。如果缺少这个密钥，DSMOS 就不会解密其余的二进制文件，你就会卡在这里。你也可能卡在 AppleACPICPU，那其实是同一个错误。

* [kextd stall[0]: AppleACPICPU](./extended/kernel-issues.md#kextd-stall-0-appleacpicpu)

```
Your karma check for today:
There once was a user that whined
his existing OS was so blind,
he'd do better to pirate an OS that ran great
but found his hardware declined.
Please don't steal Mac OS!
Really, that's way uncool.
(C) Apple Computer, Inc.
```

来源：Dont Steal Mac OS X.kext

![](../images/troubleshooting/boot-md/9-audio.png)

这里轮到 Apple 的音频驱动登场，也是 AppleALC 大放异彩的地方。一般很少在这里出问题，如果确实出现了，请尝试禁用 AppleALC 及其他音频相关的 kext。

![](../images/troubleshooting/boot-md/10-GPU.png)

接下来是 GPU 驱动初始化，也是 WhateverGreen 施展魔法的地方。通常这里的错误是由于 GPU 本身，而不是 WhateverGreen，主要嫌疑如下：

* [卡在 `IOConsoleUsers: gIOScreenLock...` 处或附近](./extended/kernel-issues.md#stuck-on-or-near-ioconsoleusers-gioscreenlock-giolockstate-3)
* [Navi 显卡在 `IOConsoleUsers: gIOScreenLock...` 之后黑屏](./extended/kernel-issues.md#black-screen-after-ioconsoleusers-gioscreenlock-on-navi)

## macOS 交接阶段

![](../images/troubleshooting/boot-md/11-boot.png)

你终于跑完了所有啰嗦模式输出！如果在这些输出之后卡在 Apple 标志，那么有几件事需要检查：

* [macOS 在登录前冻结](./extended/kernel-issues.md#macos-frozen-right-before-login)
* [Navi 显卡在 `IOConsoleUsers: gIOScreenLock...` 之后黑屏](./extended/kernel-issues.md#black-screen-after-ioconsoleusers-gioscreenlock-on-navi)
* [在 macOS 安装程序中 30 秒后冻结](./extended/userspace-issues.md#frozen-in-the-macos-installer-after-30-seconds)
