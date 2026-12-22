# 在 Linux 中制作安装盘

虽然使用 OpenCore 并不需要全新安装的 macOS，但有些用户在进行引导管理器升级时更喜欢从零开始。

首先，你需要准备以下内容：

* 4GB 的 USB 启动盘
* [macrecovery.py](https://github.com/acidanthera/OpenCorePkg/releases)
  
## 下载 macOS

首先，进入 [macrecovery 的文件夹](https://github.com/acidanthera/OpenCorePkg/releases)，并运行以下命令之一：

![](../images/installer-guide/legacy-mac-install-md/macrecovery.png)

```sh
# Adjust below command to the correct folder
cd ~/Downloads/OpenCore-0/Utilities/macrecovery/
```

接下来，根据你想要引导的操作系统，运行以下命令之一：

```sh
# Lion (10.7):
python3 ./macrecovery.py -b Mac-2E6FAB96566FE58C -m 00000000000F25Y00 download
python3 ./macrecovery.py -b Mac-C3EC7CD22292981F -m 00000000000F0HM00 download

# Mountain Lion (10.8):
python3 ./macrecovery.py -b Mac-7DF2A3B5E5D671ED -m 00000000000F65100 download

# Mavericks (10.9):
python3 ./macrecovery.py -b Mac-F60DEB81FF30ACF6 -m 00000000000FNN100 download

# Yosemite (10.10):
python3 ./macrecovery.py -b Mac-E43C1C25D4880AD6 -m 00000000000GDVW00 download

# El Capitan (10.11):
python3 ./macrecovery.py -b Mac-FFE5EF870D7BA81A -m 00000000000GQRX00 download

# Sierra (10.12):
python3 ./macrecovery.py -b Mac-77F17D7DA9285301 -m 00000000000J0DX00 download

# High Sierra (10.13)
python3 ./macrecovery.py -b Mac-7BA5B2D9E42DDD94 -m 00000000000J80300 download
python3 ./macrecovery.py -b Mac-BE088AF8C5EB4FA2 -m 00000000000J80300 download

# Mojave (10.14)
python3 ./macrecovery.py -b Mac-7BA5B2DFE22DDD8C -m 00000000000KXPG00 download

# Catalina (10.15)
python3 ./macrecovery.py -b Mac-CFF7D910A743CAAF -m 00000000000PHCD00 download
python3 ./macrecovery.py -b Mac-00BE6ED71E35EB86 -m 00000000000000000 download

# Big Sur (11)
python3 ./macrecovery.py -b Mac-2BD1B31983FE1663 -m 00000000000000000 download

# Monterey (12)
python3 ./macrecovery.py -b Mac-E43C1C25D4880AD6 -m 00000000000000000 download

# Ventura (13)
python3 ./macrecovery.py -b Mac-B4831CEBD52A0C4C -m 00000000000000000 download

# Sonoma (14)
python3 ./macrecovery.py -b Mac-827FAC58A8FDFA22 -m 00000000000000000 download

# Sequoia (15)
python3 ./macrecovery.py -b Mac-7BA5B2D9E42DDD94 -m 00000000000000000 download

# Latest (Tahoe, 26)
python3 ./macrecovery.py -b Mac-CFF7D910A743CAAF -m 00000000000000000 -os latest download
```

在终端中运行上述某条命令，完成后你会得到类似下面的输出：

![](../images/installer-guide/legacy-mac-install-md/download-done.png)

* **注意**：根据操作系统的不同，你会得到 BaseSystem 或 RecoveryImage 文件。两者的使用方式相同，因此当我们提到 BaseSystem 时，同样的信息也适用于 RecoveryImage

* **macOS 12 及以上版本注意**：由于较新的 macOS 版本对 USB 协议栈做了改动，强烈建议在安装 macOS 之前（使用 USBToolBox）映射好你的 USB 端口。
  * <span style="color:red"> 警告： </span> 在 macOS 11.3 及更高版本中，[XhciPortLimit 已失效，会导致启动循环](https://github.com/dortania/bugtracker/issues/162)。
    * 如果你已经[映射了 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/)并禁用了 `XhciPortLimit`，则可以正常引导 macOS 11.3+。

## 制作安装盘

本节将重点介绍如何在 USB 设备上创建所需的分区。你可以使用自己喜欢的工具，比如 `gdisk`、`fdisk`、`parted`、`gparted` 或 `gnome-disks`。本指南将以 `gdisk` 为主，因为它很好用，而且可以在之后更改分区类型——我们需要这样才能让 macOS Recovery HD 启动。（这里使用的发行版是 Ubuntu 18.04，其他版本或发行版也可能适用）

感谢 [midi1996](https://github.com/midi1996) 在 [Internet Install Guide](https://midi1996.github.io/hackintosh-internet-install-gitbook/) 指南上的工作，本节内容基于该指南。

### 方法 1

在终端中：

1. 运行 `lsblk`，确定你的 USB 设备块设备
  ![lsblk](../images/installer-guide/linux-install-md/unknown-5.png)
2. 运行 `sudo gdisk /dev/<your USB block>`
   1. 如果询问要使用哪种分区表，选择 GPT。
      ![Select GPT](../images/installer-guide/linux-install-md/unknown-6.png)
   2. 输入 `p` 打印该块设备的分区（并确认这就是需要的那一个）
      ![](../images/installer-guide/linux-install-md/unknown-13.png)
   3. 输入 `o` 清空分区表并新建一个 GPT 分区表（如果非空）
      1. 输入 `y` 确认
         ![](../images/installer-guide/linux-install-md/unknown-8.png)
   4. 输入 `n`
      1. `partition number`：留空使用默认值
      2. `first sector`：留空使用默认值
      3. `last sector`：留空表示使用整个磁盘
      4. `Hex code or GUID`：`0700`（Microsoft basic data 分区类型）
   5. 输入 `w`
      * 输入 `y` 确认
      ![](../images/installer-guide/linux-install-md/unknown-9.png)
      * 某些情况下需要重启，但很少见；如果想确保无误，可以重启电脑。也可以尝试重新插拔 U 盘。
   6. 输入 `q` 关闭 `gdisk`（通常它会自行退出）
3. 使用 `lsblk` 确定分区的标识符
4. 运行 `sudo mkfs.vfat -F 32 -n "OPENCORE" /dev/<your USB partition block>`，将 USB 格式化为 FAT32 并命名为 OPENCORE
5. 然后 `cd` 到 `/OpenCore/Utilities/macrecovery/`，你应该会得到 `.dmg` 和 `.chunklist` 文件
   1. 使用 `udisksctl` 挂载你的 USB 分区（`udisksctl mount -b /dev/<your USB partition block>`，大多数情况下不需要 sudo），或使用 `mount`（`sudo mount /dev/<your USB partition block> /where/your/mount/stuff`，需要 sudo）
   2. `cd` 到你的 USB 驱动器，并在 FAT32 USB 分区的根目录下执行 `mkdir com.apple.recovery.boot`
   3. 现在用 `cp` 或 `rsync` 把 `BaseSystem.dmg` 和 `BaseSystem.chunklist` 都复制到 `com.apple.recovery.boot` 文件夹中。

### 方法 2（如果方法 1 不起作用）

在终端中：

1. 运行 `lsblk`，确定你的 USB 设备块设备
   ![](../images/installer-guide/linux-install-md/unknown-11.png)
2. 运行 `sudo gdisk /dev/<your USB block>`
   1. 如果询问要使用哪种分区表，选择 GPT。
      ![](../images/installer-guide/linux-install-md/unknown-12.png)
   2. 输入 `p` 打印该块设备的分区（并确认这就是需要的那一个）
      ![](../images/installer-guide/linux-install-md/unknown-13.png)
   3. 输入 `o` 清空分区表并新建一个 GPT 分区表（如果非空）
      1. 输入 `y` 确认
         ![](../images/installer-guide/linux-install-md/unknown-14.png)
   4. 输入 `n`
      1. partition number：留空使用默认值
      2. first sector：留空使用默认值
      3. last sector：`+200M`，创建一个 200MB 的分区，稍后会将其命名为 OPENCORE
      4. Hex code or GUID：`0700`（Microsoft basic data 分区类型）
      ![](../images/installer-guide/linux-install-md/unknown-15.png)
   5. 输入 `n`
      1. partition number：留空使用默认值
      2. first sector：留空使用默认值
      3. last sector：留空使用默认值（或者如果你想进一步划分剩余的 USB 空间，可以设为 `+3G`）
      4. Hex code or GUID：`af00`（Apple HFS/HFS+ 分区类型）
      ![](../images/installer-guide/linux-install-md/unknown-16.png)
   6. 输入 `w`
      * 输入 `y` 确认
      ![](../images/installer-guide/linux-install-md/unknown-17.png)
      * 某些情况下需要重启，但很少见；如果想确保无误，可以重启电脑。也可以尝试重新插拔 U 盘。
   7. 输入 `q` 关闭 `gdisk`（通常它会自行退出）
3. 再次使用 `lsblk` 确定 200MB 的分区以及另一个分区
   ![](../images/installer-guide/linux-install-md/unknown-18.png)
4. 运行 `sudo mkfs.vfat -F 32 -n "OPENCORE" /dev/<your 200MB partition block>`，将 200MB 分区格式化为 FAT32，命名为 OPENCORE
5. 然后 `cd` 到 `/OpenCore/Utilities/macrecovery/`，你应该会得到 `.dmg` 和 `.chunklist` 文件
   1. 使用 `udisksctl` 挂载你的 USB 分区（`udisksctl mount -b /dev/<your 200MB partition block>`，大多数情况下不需要 sudo），或使用 `mount`（`sudo mount /dev/<your 200MB partition block> /where/your/mount/stuff`，需要 sudo）
   2. `cd` 到你的 USB 驱动器，并在 FAT32 USB 分区的根目录下执行 `mkdir com.apple.recovery.boot`
   3. 下载 `dmg2img`（大多数发行版都提供）
   4. 运行 `dmg2img -l BaseSystem.dmg`，确定哪个分区具有 `disk image` 属性
      ![](../images/installer-guide/linux-install-md/unknown-20.png)
   5. 运行 `sudo dmg2img -p <the partition number> BaseSystem.dmg /dev/<your 3GB+ partition block>`，解压并将恢复映像写入该分区
      * 这需要一些时间。如果使用慢速 U 盘，会耗时很久（我用高速 USB2.0 驱动器大约用了不到 5 分钟）。
      ![](../images/installer-guide/linux-install-md/unknown-21.png)

## 至此全部完成，前往[设置 EFI](./opencore-efi.md) 完成最后的工作
