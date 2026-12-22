# 旧版 macOS：在线安装方法

这种方法可以让我们下载 10.7 至今的旧版 macOS，不过它们都只是恢复模式安装程序，因此在安装程序内部需要联网。

首先，你需要使用 macrecovery.py。这个工具其实已经内置在 OpenCorePkg 中了：

![](../images/installer-guide/legacy-mac-install-md/macrecovery.png)

运行方法非常简单，根据你想下载的系统，从下面的命令中任选一条：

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

* **macOS 12 及以上版本注意**：由于较新的 macOS 版本对 USB 栈做了改动，强烈建议在安装 macOS 之前先（使用 USBToolBox）映射好你的 USB 端口。
  * <span style="color:red"> 注意： </span> 在 macOS 11.3 及更高版本中，[XhciPortLimit 已经失效，会导致启动循环](https://github.com/dortania/bugtracker/issues/162)。
    * 如果你已经[映射好 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/)并禁用了 `XhciPortLimit`，那么就可以正常启动 macOS 11.3 及更高版本。

接下来，在终端中运行其中一条命令，完成后会得到类似下面的输出：

![](../images/installer-guide/legacy-mac-install-md/download-done.png)

完成后，将你的 USB 盘格式化为 FAT32，并使用 GUID 分区方案：

![](../images/installer-guide/legacy-mac-install-md/fat32-erase.png)

最后，在该驱动器的根目录下创建一个名为 `com.apple.recovery.boot` 的文件夹，把刚下载好的 BaseSystem/RecoveryImage 文件放进去：

![](../images/installer-guide/legacy-mac-install-md/dmg-chunklist.png)

### 完成后，你可以前往[设置 OpenCore 的 EFI 环境](./mac-install.md#setting-up-opencore-s-efi-environment)
