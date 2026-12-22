# 安装过程

既然你已经完成 OpenCore 的配置，现在终于可以启动了。需要牢记以下要点：

* 启用适合 macOS 的 BIOS 设置
* 阅读 [OpenCore 多系统启动指南](https://dortania.github.io/OpenCore-Multiboot/) 以及 [设置 LauncherOption](https://dortania.github.io/OpenCore-Post-Install/multiboot/bootstrap)
  * 这主要与使用单块硬盘运行多个操作系统的人有关
* 并准备一份 [通用故障排查](../troubleshooting/troubleshooting.md) 页面
* 阅读 [macOS 启动流程](../troubleshooting/boot.md)
  * 这有助于首次安装者更好地理解自己可能卡在哪一环节
* 以及充足的耐心

## 复查你的工作

启动前最后需要检查的一件事，是你的 EFI 是如何组织的：

良好的 EFI          |  有问题的 EFI
:-------------------------:|:-------------------------:
![](../images/installation/install-md/good-efi.png)  |  ![](../images/installation/install-md/bad-efi.png)
EFI 分区上存在 EFI 文件夹 | 缺少 EFI 文件夹
ACPI 文件已编译（.aml） | ACPI 文件未编译（.dsl）
不包含 DSDT |* 包含 DSDT
移除不需要的驱动（.efi） | 保留默认驱动
移除不需要的工具（.efi） | 保留默认工具
Kexts 文件夹中的所有文件都以 .kext 结尾 | 包含源代码和文件夹
在 EFI/OC 下找到 config.plist | 既没有重命名，也没有把 .plist 放到正确位置
只使用需要的 kext | 下载了列出的每一个 kext

## 从 OpenCore USB 启动

现在你终于可以把 USB 启动盘插入电脑并从它启动了。请记住，大多数笔记本和部分台式机仍会默认从装有 Windows 的内置硬盘启动，你需要手动在 BIOS 启动选项中选择 OpenCore。你需要查阅用户手册，或者用 Google 查一下哪个 Fn 键可以进入 BIOS 和启动菜单（例如 Esc、F2、F10 或 F12）。

从 USB 启动后，你很可能会看到以下启动选项：

1. Windows
2. macOS Base System (External) / Install macOS Big Sur (External) / *USB 设备名称* (External)
3. OpenShell.efi
4. Reset NVRAM

::: warning

你可能需要按空格键才能看到安装程序，因为在较新版本的 OpenCore 中，`HideAuxiliary` 默认启用。

:::

对我们来说，需要选择的是 **选项 2.**。根据安装器的制作方式，它可能显示为 **"macOS Base System (External)"**、**"Install macOS Big Sur (External)"** 或 **"*你的 USB 设备名称* (External)"**。

## macOS 安装程序

你终于成功启动安装程序，走完啰嗦模式，进入安装界面了！既然已经走到这一步，需要牢记的主要事项如下：

* 你希望安装 macOS 的磁盘**必须**同时采用 GUID 分区方案**和** APFS。
  * 在 HDD 上安装 High Sierra，以及所有 Sierra 用户，都需要使用 macOS 日志式（HFS+）。
* 该磁盘**必须**还有一个 200MB 分区。
  * 默认情况下，macOS 会为刚格式化的磁盘设置 200MB 分区。
  * 关于在 Windows 磁盘上分区的更多信息，请参阅 [多系统启动指南](https://dortania.github.io/OpenCore-Multiboot/)。

开始安装后，你需要等待系统重启。届时你需要再次从 OpenCore 启动，但这次不是选择 USB 安装程序/恢复模式，而是选择硬盘上的 macOS 安装程序以继续安装。你应该会看到苹果标志，几分钟后底部应出现一个倒计时，显示“x minutes remaining”。这时不妨去拿杯饮料或吃点零食，因为这一过程会持续一段时间。它可能还会再重启几次；如果一切顺利，最终应该会进入“设置你的 Mac”界面。

你成功了！🎉
接下来请浏览安装后阶段的各个页面，完成系统设置。
