---
search: false
---

# 从 Clover 转换到 OpenCore

你看到了这个崭新又花哨的 OpenCore 引导加载程序，迫不及待想试试，那你来对地方了！Clover 中的许多功能与 OpenCore 是对等的，但也有很多不是，这里我们会介绍哪些可以迁移过来，哪些不能。

首先，我们有一些资源可以帮助你：

* [Config.plist 转换](../clover-conversion/Clover-config.md)
* [Kext 和固件驱动转换（.kext、.efi）](../clover-conversion/clover-efi.md)
* [启动参数转换](../clover-conversion/Clover-boot-arg.md)
* [常见的内核与 Kext 补丁转换](../clover-conversion/clover-patch.md)

## 清理 macOS 中的 Clover 残留

那么先说个事：如果你所用的 Clover 使用了模拟 NVRAM（emulated NVRAM），它大概会想对你说声 F*** You。为什么呢？因为它很可能装了一些清理起来非常麻烦的垃圾。要清理它们，你需要先禁用 SIP。

需要检查的项目：

* `/Volumes/EFI/EFI/CLOVER/drivers64UEFI/EmuVariableUefi-64.efi`
* `/Volumes/EFI/nvram.plist`
* `/etc/rc.clover.lib`
* `/etc/rc.boot.d/10.save_and_rotate_boot_log.local`
* `/etc/rc.boot.d/20.mount_ESP.local`
* `/etc/rc.boot.d/70.disable_sleep_proxy_client.local.disabled`
* `/etc/rc.shutdown.d/80.save_nvram_plist.local`

如果文件夹为空，也一并删除：

* `/etc/rc.boot.d`
* `/etc/rc.shutdown.d`

使用 Clover 偏好设置面板（Clover Preference Pane）的用户还需要删除：

* `/Library/PreferencePanes/Clover.prefPane`
* `/Library/Application\ Support/clover`

## 从 macOS 中移除 kext（S/L/E 和 L/E）

Clover 的一个常见传统是把 kext 安装到 macOS 系统中，具体来说是 System/Library/Extensions 和 Library/Extensions。原因是 Clover 的 kext 注入系统已知会在系统更新时失败，或者干脆莫名其妙地失败。幸运的是，OpenCore 提供了更健壮、更稳定的注入机制，极难失效。所以是时候来一次春季大扫除了。

**注意**：OpenCore 无法注入已经存在于内核缓存（kernelcache）中的 kext，因此清理掉它们也能解决这些问题

现在打开终端并运行以下命令：

```
sudo kextcache -i /
```

该命令会提示你有哪些不应该存在于 S/L/E 或 L/E 中的 kext。

**移除所有 hack kext**：

```
sudo -s
touch /Library/Extensions /System/Library/Extensions
kextcache -i /
```

* **注意**：macOS Catalina 需要执行 `mount -uw /` 命令，将系统盘挂载为可读写（Read/Write）

## 清理硬件中的 Clover 残留

Clover 可能还悄悄留给你的另一样东西就是 NVRAM 变量。这很糟糕，因为 OpenCore 不会覆盖已有变量，除非通过 `NVRAM -> Delete` 下的 `Delete` 功能明确指定。要解决这个问题，我们需要通过 OpenCore 的 `ClearNvram` 功能清除它们。

在你的 config.plist 中：

* `Misc -> Security -> AllowNvramReset -> True`

然后在首次启动 OpenCore 时，选择 `Reset NVRAM` 启动选项。这会清除所有内容，并在完成后重启系统。

* 注意：已知 Thinkpad 笔记本在 OpenCore 中重置 NVRAM 后会变成半砖状态，对于这些机器我们建议通过更新 BIOS 来重置 NVRAM。

## 可选：避免向其他操作系统注入 SMBIOS

默认情况下 OpenCore 会向所有操作系统注入 SMBIOS 数据，原因有两部分：

* 这样可以实现正确的多系统启动支持，例如 [BootCamp](https://dortania.github.io/OpenCore-Post-Install/multiboot/bootcamp.html)
* 避免信息被多次注入的边缘情况，这在 Clover 上很常见

不过，OpenCore 中有一些 quirk 可以让 SMBIOS 注入仅限 macOS，方法是修补 macOS 读取 SMBIOS 信息的位置。这些 quirk 将来可能会失效，因此我们只建议在其他操作系统中的某些软件出现问题时才使用。为了获得最佳稳定性，请避免使用

要启用仅限 macOS 的 SMBIOS 注入：

* Kernel -> Quirks -> CustomSMBIOSGuid -> True
* PlatformInfo -> UpdateSMBIOSMode -> Custom
