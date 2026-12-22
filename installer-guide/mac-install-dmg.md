# 旧版 macOS：磁盘镜像

这种方法依赖的是 Apple 或 Acidanthera 托管的磁盘镜像，然后将其恢复到你的驱动器上。

#### Acidanthera 镜像

以下安装器提取自真正的 Mac 恢复光盘，并移除了其 SMBIOS 锁定；OS X 本身的内容没有做任何改动。

* [OS X 10.4.10(8R4088)](https://archive.org/details/10.4.10-8-r-4088-acdt)[MEGA 镜像](https://mega.nz/folder/D3ASzLzA#7sjYXE2X09f6aGjol_C7dg)

* [OS X 10.5.7(9J3050)](https://archive.org/details/10.5.7-9-j-3050)[MEGA 镜像](https://mega.nz/folder/inRBTarD#zanf7fUbviwz3WHBU5xpCg)

* [OS X 10.6.7(10J4139)](https://archive.org/details/10.6.7-10j3250-disk-images)[MEGA 镜像](https://mega.nz/folder/z5YUhYTb#gA_IRY5KMuYpnNCg7kR3ug/file/ioQkTagI)

#### Apple 镜像

注意，访问这些镜像需要一个 Apple 开发者账号。

* [OS X 10.5.0 Golden Master(9a581)](https://download.developer.apple.com/Mac_OS_X/mac_os_x_v10.5_leopard_9a581/leopard_9a581_userdvd.dmg)

* [OS X 10.6.0 Golden Master(10a432)](https://download.developer.apple.com/Mac_OS_X/mac_os_x_version_10.6_snow_leopard_build_10a432/mac_os_x_v10.6_build_10a432_user_dvd.dmg)

### 恢复驱动器

现在到了有趣的部分：首先打开你刚下载的 dmg 并使其挂载。然后打开磁盘工具（Disk Utility），将你的驱动器格式化为 macOS Extended（HFS+），并使用 GUID 分区图：

![格式化 USB 设备](../images/installer-guide/mac-install-md/format-usb.png)

接下来有两种方式可选：

* [ASR 恢复](#asr)（Apple Software Restore）
  * 基于终端，在 SIP 开启时也可使用
* [磁盘工具恢复](#disk-utility)
  * 在较新的系统中可能需要关闭 SIP
  
<a id="asr"></a>

#### ASR

这里你只需打开终端并运行以下命令：

```sh
sudo asr restore -source /Volumes/Mac\ OS\ X\ Install\ DVD  -target /Volumes/MyVolume -erase -noverify
```

* **注意**：以下命令可能与你的实际配置不一致，请按需修改：
  * 将 `/Volumes/Mac\ OS\ X\ Install\ DVD` 改为你挂载的磁盘镜像的名称
  * 将 `/Volumes/MyVolume` 改为你的 USB 设备的名称

### 完成后，你可以前往 [设置 OpenCore 的 EFI 环境](./mac-install.md#setting-up-opencore-s-efi-environment)
  
<a id="disk-utility"></a>

#### 磁盘工具（Disk Utility）

由于磁盘工具存在一些恼人的问题，在 SIP 开启时很多恢复操作都会失败。如果你遇到问题，我们建议使用 [ASR 方法](#asr) 或者关闭 SIP。

首先打开磁盘工具，你应该能在边栏中同时看到你的 USB 设备和磁盘镜像。然后选择恢复（Restore）

![](../images/installer-guide/legacy-mac-install-md/pre-restore.png)
![](../images/installer-guide/legacy-mac-install-md/restore.png)

::: details 故障排查

如果你在恢复过程中遇到类似下面的错误：

![](../images/installer-guide/legacy-mac-install-md/sip-fail.png)

这很可能意味着需要关闭 SIP，不过我们建议改用 [ASR 方法](#asr)。

:::

### 完成后，你可以前往 [设置 OpenCore 的 EFI 环境](./mac-install.md#setting-up-opencore-s-efi-environment)
