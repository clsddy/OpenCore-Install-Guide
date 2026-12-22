# 其他杂项问题

与 macOS 本身无关的杂项问题，例如多系统启动等。

[[toc]]

## 无法运行 `acpidump.efi`

请在 OpenCore shell 中执行：

```
shell> fs0: //replace with proper drive

fs0:\> dir //to verify this is the right directory

  Directory of fs0:\

   01/01/01 3:30p  EFI
fs0:\> cd EFI\OC\Tools //note that its with forward slashes

fs0:\EFI\OC\Tools> acpidump.efi -b -n DSDT -z
```

## 修复 SSDTTime：`Could not locate or download iasl!`

这通常是由于 Python 版本过旧，请尝试更新 Python，或将 iasl 添加到 SSDTTime 的 scripts 文件夹中：

* [iasl macOS 版本](https://bitbucket.org/RehabMan/acpica/downloads/iasl.zip)
* [iasl Windows 版本](https://acpica.org/downloads/binary-tools)
* [iasl Linux 版本](http://amdosx.kellynet.nl/iasl.zip)

## 修复 Python：`Python is not installed or not found on PATH`

很容易解决，下载并安装最新版 Python：

* [macOS 链接](https://www.python.org/downloads/macos)
* [Windows 链接](https://www.python.org/downloads/windows/)
* [Linux 链接](https://www.python.org/downloads/source/)

请确保勾选 `Add Python to PATH`

![](../../images/troubleshooting/troubleshooting-md/python-path.png)

## Windows 启动磁盘看不到 APFS 驱动器

* BootCamp 驱动过旧（通常 brigadier 附带的是 6.0 版，而 macOS 中的 BootCamp 实用工具提供更新的版本，如 6.1 版）。CorpNewt 也 fork 了 brigadier 来修复这些问题：[CorpNewt 的 brigadier](https://github.com/corpnewt/brigadier)

## OpenCore 分辨率不正确

* 按照 [修复分辨率与啰嗦模式](https://dortania.github.io/OpenCore-Post-Install/cosmetic/verbose.html) 进行正确设置；如需 HiDPI，将 `UIScale` 设为 `2`
* 用户还发现，将 `ConsoleMode` 设为 Max 有时会失败，将其留空可能会有帮助

## 在选择器中找不到 Windows/BootCamp 驱动器

关于 OpenCore，需要说明的是：我们不支持 legacy（传统方式）的 Windows 安装，仅支持 UEFI。现在大多数安装都是基于 UEFI 的，但 BootCamp Assistant 创建的安装是基于 legacy 的，因此你必须另寻办法来制作安装程序（善用 Google）。这也意味着 MasterBootRecord/Hybrid 分区同样无法工作，所以你需要用磁盘工具（DiskUtility）格式化要安装到的驱动器。有关最佳实践，请参阅[多系统引导指南](https://dortania.github.io/OpenCore-Multiboot/)。

下面开始排查：

* 确保 `Misc -> Security -> ScanPolicy` 设为 `0`，以显示所有驱动器
* 当 Windows 引导程序位于同一块驱动器上时，启用 `Misc -> Boot -> Hideself`

## 选择启动磁盘后设置未正确生效

如果你在“启动磁盘”中正确应用新的启动项时遇到问题，这很可能是因为 I/O Registry 中缺少 `DevicePathsSupported`。要解决此问题，请确保你使用的是 `PlatformInfo -> Automatic -> True`

缺少 `DevicePathsSupported` 的示例：

* [因 PciRoot 不同导致默认 DevicePath 匹配失败 #664](https://github.com/acidanthera/bugtracker/issues/664#issuecomment-663873846)

## 启动 Windows 时出现蓝屏或 Linux 崩溃

这是由于对齐问题，请确保在支持 MAT 的固件上启用 `SyncRuntimePermissions`。查看你的日志，确认固件是否支持 Memory Attribute Tables（内存属性表，一般见于 2018 年及以后的固件）

常见的 Windows 错误代码：

* `0xc000000d`

## 启动 Windows 报错：`OCB: StartImage failed - Already started`

这是由于 OpenCore 在尝试启动 Windows 时产生混淆，误以为自己在启动 OpenCore。可以通过将 Windows 移到独立的驱动器，*或者*在 BlessOverride 下添加自定义驱动器路径来避免此问题。更多详情请参阅 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf)。

## iASL 警告：仅 X 个未解析

如果你尝试反编译 DSDT 并得到类似下面的错误：

```
iASL Warning: There were 19 external control methods found during disassembly, but only 0 were resolved (19 unresolved)
```

这是因为一个 ACPI 表需要其余 ACPI 表才能正确引用，而 iASL 并不接受单独创建 DSDT，因为我们只是用它来创建少数几个 SSDT。如果你仍有顾虑，可以运行以下命令：

```
iasl * [insert all ACPI files here]
```

## macOS 与 Windows 时间不一致

这是由于 macOS 使用世界标准时间（UTC），而 Windows 依赖格林威治时间，因此你需要强制其中一个操作系统改用不同的计时方式。我们强烈建议修改 Windows，因为这样做破坏性小得多，也不那么痛苦：

* [安装 Bootcamp 实用工具](https://dortania.github.io/OpenCore-Post-Install/multiboot/bootcamp.html)
* [修改 Windows 注册表](https://superuser.com/q/494432)
