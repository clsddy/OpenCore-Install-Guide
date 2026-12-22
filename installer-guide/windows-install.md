# 在 Windows 中制作安装程序

虽然使用 OpenCore 并不需要全新安装 macOS，但有些用户在升级引导管理器时更希望从一张白纸开始。

开始之前，你需要准备以下物品：

* 4GB 的 USB 启动盘

* 如果你要使用大于 16 GB 的 USB 设备并格式化为 FAT32，请使用 [Rufus 方法](#rufus-method)

* [macrecovery.py](https://github.com/acidanthera/OpenCorePkg/releases)
  * 这需要[已安装 Python 3](https://www.python.org/downloads/)

## 下载 macOS

获取旧版安装器非常简单。首先下载一份 [OpenCorePkg](https://github.com/acidanthera/OpenCorePkg/releases) 并进入 `/Utilities/macrecovery/`。接着点击当前文件夹路径右侧的空白处，输入 `cmd` 以在当前目录中打开命令提示符：

![](../images/installer-guide/windows-install-md/open-cmd-current-folder.gif)

然后根据你想下载的 macOS 版本运行以下命令之一（注意这些脚本依赖 [Python 3](https://www.python.org/downloads/)，如果尚未安装请先安装）：

```sh
# Lion (10.7):
py macrecovery.py -b Mac-2E6FAB96566FE58C -m 00000000000F25Y00 download
py macrecovery.py -b Mac-C3EC7CD22292981F -m 00000000000F0HM00 download

# Mountain Lion (10.8):
py macrecovery.py -b Mac-7DF2A3B5E5D671ED -m 00000000000F65100 download

# Mavericks (10.9):
py macrecovery.py -b Mac-F60DEB81FF30ACF6 -m 00000000000FNN100 download

# Yosemite (10.10):
py macrecovery.py -b Mac-E43C1C25D4880AD6 -m 00000000000GDVW00 download

# El Capitan (10.11):
py macrecovery.py -b Mac-FFE5EF870D7BA81A -m 00000000000GQRX00 download

# Sierra (10.12):
py macrecovery.py -b Mac-77F17D7DA9285301 -m 00000000000J0DX00 download

# High Sierra (10.13)
py macrecovery.py -b Mac-7BA5B2D9E42DDD94 -m 00000000000J80300 download
py macrecovery.py -b Mac-BE088AF8C5EB4FA2 -m 00000000000J80300 download

# Mojave (10.14)
py macrecovery.py -b Mac-7BA5B2DFE22DDD8C -m 00000000000KXPG00 download

# Catalina (10.15)
py macrecovery.py -b Mac-00BE6ED71E35EB86 -m 00000000000000000 download

# Big Sur (11)
py macrecovery.py -b Mac-42FD25EABCABB274 -m 00000000000000000 download

# Monterey (12)
py macrecovery.py -b Mac-FFE5EF870D7BA81A -m 00000000000000000 download

# Ventura (13)
py macrecovery.py -b Mac-4B682C642B45593E -m 00000000000000000 download

# Sonoma (14)
py macrecovery.py -b Mac-226CB3C6A851A671 -m 00000000000000000 download

# Latest version
# ie. Sequoia (15)
py macrecovery.py -b Mac-937A206F2EE63C01 -m 00000000000000000 download
```

* **macOS 12 及以上版本注意**：由于近期 macOS 版本对 USB 协议栈做了改动，强烈建议在安装 macOS 之前完成 USB 端口映射（使用 USBToolBox）。
  * <span style="color:red"> 注意： </span> 在 macOS 11.3 及更新版本中，[XhciPortLimit 已失效，会导致启动循环](https://github.com/dortania/bugtracker/issues/162)。
    * 如果你已经[映射好 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/)并禁用了 `XhciPortLimit`，就可以正常引导 macOS 11.3+。

这需要花一些时间，完成后你应该会得到 BaseSystem 或 RecoveryImage 文件：

![](../images/installer-guide/windows-install-md/macrecovery-done.png)

| BaseSystem | RecoveryImage |
| :--- | :--- |
|![](../images/installer-guide/windows-install-md/basesystem-example.png) | ![](../images/installer-guide/windows-install-md/macrecovery-after.jpg) |

安装程序下载好之后，接下来我们要格式化 USB 盘。

## 制作安装程序

这里我们要格式化 USB 并写入 macOS，共有 3 种方法：

* [磁盘管理方法](#disk-management-method)
  * 基于图形界面，最简单
  * 仅支持 UEFI 系统（例如 2012 年以后的机器）
* [Rufus 方法](#rufus-method)
  * 基于图形界面，最简单
  * 适用于较大的 USB 盘（16GB 以上）
* [diskpart 方法](#diskpart-method)
  * 基于命令行，稍微多几步
  * 传统系统（即非 UEFI、2012 年以前的机器）必须使用

<a id="disk-management-method"></a>

### 磁盘管理方法

直接打开磁盘管理（Disk Management），把你的 USB 盘格式化为 FAT32：

1. 右键点击任务栏上的开始按钮，选择“磁盘管理”。
2. 你应该能看到所有的分区和磁盘。在下半部分会列出你的设备，找到你的 USB 盘。
3. 你需要把 USB 盘格式化为带有 FAT32 分区。

* 如果 USB 盘上有多个分区，请依次右键点击 USB 盘上的每个分区并选择“删除卷”（这会删除数据，请确保已备份，并且只删除 USB 盘上的分区）
  * 右键点击未分配的空间，新建简单卷。确保选择 FAT32 且容量至少一两 GB，命名为“EFI”。
* 否则，右键点击 USB 盘上的分区，选择“格式化”，设置为 FAT32。

![](../images/installer-guide/windows-install-md/DiskManagement.jpg)

接下来，进入该 USB 盘的根目录，创建一个名为 `com.apple.recovery.boot` 的文件夹。然后把下载好的 BaseSystem 或 RecoveryImage 文件移入其中。请确保把 .dmg 和 .chunklist 两个文件都复制到这个文件夹：

![](../images/installer-guide/windows-install-md/com-recovery.png)

现在取出你之前下载的 OpenCorePkg 并打开：

![](../images/installer-guide/windows-install-md/base-oc-folder.png)

这里可以看到 IA32（32 位 CPU）和 X64（64 位 CPU）两个文件夹，选择最适合你硬件的那个并打开。接着取出里面的 EFI 文件夹，放到 USB 盘根目录，与 com.apple.recovery.boot 并列。完成后应该长这样：

![](../images/installer-guide/windows-install-md/com-efi-done.png)

<a id="rufus-method"></a>

### Rufus 方法

1. 下载 [Rufus](https://rufus.ie/)
2. 将“引导类型选择（BOOT）”设为不可引导
3. 将文件系统设为 Large FAT32
4. 点击“开始”
5. 删除 USB 盘分区中所有的 autorun 文件

![](../images/installer-guide/windows-install-md/format-usb-rufus.png)

接下来，进入该 USB 盘的根目录，创建一个名为 `com.apple.recovery.boot` 的文件夹。然后把下载好的 BaseSystem 或 RecoveryImage 文件移入其中。请确保把 .dmg 和 .chunklist 两个文件都复制到这个文件夹：

![](../images/installer-guide/windows-install-md/com-recovery.png)

现在取出你之前下载的 OpenCorePkg 并打开：

![](../images/installer-guide/windows-install-md/base-oc-folder.png)

这里可以看到 IA32（32 位 CPU）和 X64（64 位 CPU）两个文件夹，选择最适合你硬件的那个并打开。接着取出里面的 EFI 文件夹，放到 USB 盘根目录，与 com.apple.recovery.boot 并列。完成后应该长这样：

![](../images/installer-guide/windows-install-md/com-efi-done.png)

<a id="diskpart-method"></a>

### diskpart 方法

::: details diskpart 方法

按 Windows + R，输入 `diskpart`。

然后运行以下命令：

```sh
# List available disks
list disk
# Select your disk(ie. disk 1)
select disk 1
# Format the drive
clean
# Convert to GPT
# Due to an odd bug with BOOTICE and DuetPkg, MBR disks will fail to boot
convert gpt
# Create a new partition
create partition primary
# Select your partition
# Running clean ensures we only have 1 partition so it will be "partition 1"
select partition 1
# Format the drive as FAT32
format fs=fat32 quick
# Assign a drive letter(ie. Drive E, ensure it's not currently in use)
ASSIGN LETTER=E
```

接下来，进入该 USB 盘的根目录，创建一个名为 `com.apple.recovery.boot` 的文件夹。然后把下载好的 BaseSystem 或 RecoveryImage 文件移入其中。请确保把 .dmg 和 .chunklist 两个文件都复制到这个文件夹：

![](../images/installer-guide/windows-install-md/com-recovery.png)

现在取出你之前下载的 OpenCorePkg 并打开：

![](../images/installer-guide/windows-install-md/base-oc-folder.png)

这里可以看到 IA32（32 位 CPU）和 X64（64 位 CPU）两个文件夹，选择最适合你硬件的那个并打开。接着取出里面的 EFI 文件夹，放到 USB 盘根目录，与 com.apple.recovery.boot 并列。完成后应该长这样：

![](../images/installer-guide/windows-install-md/com-efi-done.png)

::: details 旧版安装设置

如果你的固件不支持 UEFI，请参考以下说明：

开始之前，你需要准备以下工具：

* [7-Zip](https://www.7-zip.org)
* [BOOTICE](https://www.majorgeeks.com/files/details/bootice_64_bit.html)
* [OpenCorePkg](https://github.com/acidanthera/OpenCorePkg/releases)

接下来打开 BOOTICE，并确认已经选中了正确的驱动器。

![](../images/installer-guide/windows-install-md/bootice.png)

接着进入“Process MBR（处理主引导记录）”，选择“Restore MBR（恢复主引导记录）”，然后从 OpenCorePkg 的 `Utilities/LegacyBoot/` 中选择 **boot0** 文件：

| 恢复 MBR | 选择 boot0 文件 |
| :--- | :--- |
| ![](../images/installer-guide/windows-install-md/restore-mbr.png) | ![](../images/installer-guide/windows-install-md/restore-mbr-file.png) |

然后返回主界面，选择“Process PBR（处理分区引导记录）”，再选择“Restore PBR（恢复分区引导记录）”。在这里，从 OpenCorePkg 的 `Utilities/LegacyBoot/` 中选择 **boot1f32** 文件：

| 恢复 PBR | 选择 boot1f32 文件 |
| :--- | :--- |
| ![](../images/installer-guide/windows-install-md/restore-pbr.png) | ![](../images/installer-guide/windows-install-md/restore-pbr-file.png) |

完成之后，回到你的 USB 盘，做最后一件事：从 `Utilities/LegacyBoot/` 中取出 **bootx64**（64 位 CPU）或 **bootia32**（32 位 CPU）文件，放到驱动器根目录。**把该文件重命名为 boot**，以确保 DuetPkg 能正常工作：

![](../images/installer-guide/windows-install-md/final-boot-file.png)

:::

## 完成以上所有步骤后，前往 [设置 EFI](./opencore-efi.md) 完成你的工作
