
# 在 macOS 中制作安装盘

虽然使用 OpenCore 并不需要全新安装 macOS，但有些用户喜欢在升级引导管理器时从干净的状态开始。

首先，我们需要获取一份 macOS。如果你只是制作可启动的 OpenCore 启动盘而不是安装盘，可以跳过这一步，直接去格式化 USB。其他人则可以从 App Store 下载 macOS，或者使用 Munki 的脚本。

## 下载 macOS：现代系统（Modern OS）

此方法可以下载 macOS 10.13 及更新版本；10.12 及更早版本请参见[下载 macOS：旧版系统（Legacy OS）](#downloading-macos-legacy-os)。

* **macOS 12 及以上版本注意**：由于近期的 macOS 版本对 USB 栈引入了改动，强烈建议在安装 macOS 之前（使用 USBToolBox）完成 USB 端口映射。
  * <span style="color:red"> 警告： </span> 在 macOS 11.3 及更高版本中，[XhciPortLimit 已失效，会导致启动循环](https://github.com/dortania/bugtracker/issues/162)。
    * 如果你已经[映射了 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/)并禁用了 `XhciPortLimit`，就可以顺利启动 macOS 11.3+。

在一台满足你要安装的系统版本要求的 macOS 机器上，直接前往 App Store：

* [使用 App Store](#using-app-store)

对于需要特定系统版本、或无法从 App Store 下载的机器：

* [命令行软件更新工具（Command Line Software Update Utility），](#command-line-software-update-utility)
* [Munki 的 InstallInstallMacOS 工具](#munkis-installinstallmacos-utility)

<a id="using-app-store"></a>

## 使用 App Store

在一台满足你要安装的系统版本要求的 macOS 机器上，直接前往 App Store 下载所需的系统版本，然后继续[**设置安装盘**](#setting-up-the-installer)。

<a id="command-line-software-update-utility"></a>

## 命令行软件更新工具（Command Line Software Update Utility）

打开终端窗口，然后复制并粘贴以下命令：

```sh
softwareupdate --list-full-installers; echo; echo "Please enter version number you wish to download:"; read REPLY; [ -n "$REPLY" ] && softwareupdate --fetch-full-installer --full-installer-version "$REPLY"
```

![](../images/installer-guide/mac-install-md/commandlinesoftwareupdateutility.png)

这会列出可供选择的可用版本。
下载完成后，安装程序会保存在你的 Applications 文件夹中。
接下来可以继续[**设置安装盘**](#setting-up-the-installer)。

<a id="munkis-installinstallmacos-utility"></a>

## Munki 的 InstallInstallMacOS 工具

::: details 运行 macOS Monterey 12.3 或更高版本用户的注意事项

从 macOS Monterey 12.3 开始，Apple 移除了对 `python2.7` 的支持，因此缺少它时 `installinstallmacos.py` 会抛出以下错误：

```
This tool requires the Python xattr module. Perhaps run 'pip install xattr' to install it.
```

为解决此问题，我们建议在终端中运行 `xcode-select --install` 安装 `Command Line Tools for Xcode`，然后运行 `pip3 install xattr`

之后，你可以运行下面同一条命令，但要把 `python` 换成 `python3`：

```sh
mkdir -p ~/macOS-installer && cd ~/macOS-installer && curl https://raw.githubusercontent.com/munki/macadmin-scripts/main/installinstallmacos.py > installinstallmacos.py && sudo python3 installinstallmacos.py
```
  
:::

要运行它，只需在终端窗口中复制并粘贴以下命令：

```sh
mkdir -p ~/macOS-installer && cd ~/macOS-installer && curl https://raw.githubusercontent.com/munki/macadmin-scripts/main/installinstallmacos.py > installinstallmacos.py && sudo python installinstallmacos.py
```

![](../images/installer-guide/mac-install-md/munki.png)

可以看到，我们得到了一个整齐的 macOS 安装程序列表。如果你需要某个特定版本的 macOS，输入它旁边的数字即可选择。在本示例中我们选择 10：

![](../images/installer-guide/mac-install-md/munki-process.png)

由于要下载完整的 8GB+ macOS 安装程序，这一步会花一些时间，因此强烈建议你在等待时阅读本指南的其余部分。

完成后，你会在 `~/macOS-Installer/` 文件夹中找到包含 macOS 安装程序的 DMG，例如名为 `Install_macOS_11.1-20C69.dmg`。挂载它，就能看到安装程序应用。

* 注意：我们建议把 Install macOS.app 移到 `/Applications` 文件夹，因为后面会从那里执行命令。
* 注意 2：在 Finder 中按 Cmd+Shift+G 可以轻松跳转到 `~/macOS-installer`

![](../images/installer-guide/mac-install-md/munki-done.png)

![](../images/installer-guide/mac-install-md/munki-dmg.png)

接下来，跳到[设置安装盘](#setting-up-the-installer) 完成后续工作。如果你想校验下载的完整性，可以查看[这个校验和仓库](https://github.com/notpeter/apple-installer-checksums)，但请注意这些校验和来自众包，可能并不是验证真实性的可靠方式。

<a id="downloading-macos-legacy-os"></a>

## 下载 macOS：旧版系统（Legacy OS）

* 此方法可以下载更早的 OS X 版本，目前支持所有 Intel 版本的 OS X（10.4 至最新）

  * [旧版 macOS：离线方法](./mac-install-pkg.md)
    * 支持 10.7 - 10.12，不含 10.9
  * [旧版 macOS：在线方法](./mac-install-recovery.md)
    * 支持 10.7 - 11
  * [旧版 macOS：磁盘映像](./mac-install-dmg.md)
    * 支持 10.4 - 10.6

<a id="setting-up-the-installer"></a>

## 设置安装盘

现在我们来格式化 USB，为 macOS 安装程序和 OpenCore 做好准备。我们需要使用带 GUID 分区方案的 macOS Extended（HFS+）。这会创建两个分区：主分区 `MyVolume`，以及名为 `EFI` 的第二个分区，它用作启动分区，固件会在这里查找启动文件。

* 注意 1：格式化 USB 时创建的 `EFI` 分区在挂载之前是隐藏的。稍后会在[设置 OpenCore 的 EFI 环境](#setting-up-opencores-efi-environment) 时挂载它
* 注意 2：默认情况下，磁盘工具只显示分区——按 Cmd/Win+2 可显示所有设备（也可以点击“显示”按钮）
* 注意 3：按照“旧版 macOS：在线方法”一节操作的用户可以直接跳到[设置 OpenCore 的 EFI 环境](#setting-up-opencores-efi-environment)

![格式化 USB](../images/installer-guide/mac-install-md/format-usb.png)

接下来运行 [Apple](https://support.apple.com/en-us/HT201372) 提供的 `createinstallmedia` 命令。注意该命令是针对名称为 `MyVolume` 的 USB 设备编写的：

```sh
sudo /Applications/Install\ macOS\ Big\ Sur.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume
```

::: details Apple Silicon 用户安装早于 Big Sur 的 macOS 时的注意事项

如果 `createinstallmedia` 失败并提示 `zsh: killed` 或 `Killed: 9`，那很可能是安装程序的代码签名出了问题。要解决此问题，可以运行以下命令：

```sh
cd /Applications/Install\ macOS\ Big\ Sur.app/Contents/Resources/
codesign -s - -f --deep /Applications/Install\ macOS\ Big\ Sur.app
```

你还需要安装 Xcode 的命令行工具：

```sh
xcode-select --install
```

:::

这需要一些时间，你可以去泡杯咖啡，或者继续阅读指南（说真的，在通读全文之前，你真的不应该照着本指南一步步操作）。

你也可以把 `createinstallmedia` 的路径替换为你安装程序实际所在的路径（磁盘名称同理）。

::: details 旧版 createinstallmedia 命令

摘自 Apple 官网：[如何创建可引导的 macOS 安装器](https://support.apple.com/en-us/HT201372)

```sh
# Ventura
sudo /Applications/Install\ macOS\ Ventura.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume

# Monterey
sudo /Applications/Install\ macOS\ Monterey.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume

# Big Sur
sudo /Applications/Install\ macOS\ Big\ Sur.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume

# Catalina
sudo /Applications/Install\ macOS\ Catalina.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume

# Mojave
sudo /Applications/Install\ macOS\ Mojave.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume

# High Sierra
sudo /Applications/Install\ macOS\ High\ Sierra.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume

# Sierra
sudo /Applications/Install\ macOS\ Sierra.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume --applicationpath /Applications/Install\ macOS\ Sierra.app

# El Capitan
sudo /Applications/Install\ OS\ X\ El\ Capitan.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume --applicationpath /Applications/Install\ OS\ X\ El\ Capitan.app

# Yosemite
sudo /Applications/Install\ OS\ X\ Yosemite.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume --applicationpath /Applications/Install\ OS\ X\ Yosemite.app

# Mavericks
sudo /Applications/Install\ OS\ X\ Mavericks.app/Contents/Resources/createinstallmedia --volume /Volumes/MyVolume --applicationpath /Applications/Install\ OS\ X\ Mavericks.app --nointeraction
```

:::

## 传统（Legacy）设置

对于不支持 UEFI 启动的系统，请参见下文：

::: details 设置传统启动

首先，你需要以下内容：

* BootInstall_IA32.tool 或 BootInstall_X64.tool
  * 可在 OpenCorePkg 的 `/Utilties/LegacyBoot/` 下找到（原文如此，实际目录名为 `Utilities/LegacyBoot/`）
* 安装 USB（上面已创建）

在 OpenCore 构建文件夹中，进入 `Utilities/LegacyBoot`。你会找到名为 `BootInstall_ARCH.tool` 的文件。它的作用是把 DuetPkg 安装到你指定的驱动器。

![BootInstall 位置](../images/extras/legacy-md/download.png)

现在在终端中**使用 sudo** 运行此工具（否则很可能会失败）：

```sh
# Replace X64 with IA32 if you have a 32-Bit CPU
sudo ~/Downloads/OpenCore/Utilities/legacyBoot/BootInstall_X64.tool
```

![选择磁盘/写入新的 MBR](../images/extras/legacy-md/boot-disk.png)

它会列出可用的磁盘，选择你的磁盘后，系统会提示你写入新的 MBR。选择 yes，输入 `[y]` 即可完成。

![安装程序完成](../images/extras/legacy-md/boot-done.png)

![基础 EFI](../images/extras/legacy-md/efi-base.png)

这会为你提供一个 EFI 分区，其中包含 **bootia32** 或 **bootx64** 文件

:::

<a id="setting-up-opencore-s-efi-environment"></a>

<a id="setting-up-opencores-efi-environment"></a>

## 设置 OpenCore 的 EFI 环境

设置 OpenCore 的 EFI 环境很简单——你只需要挂载我们的 EFI 系统分区。使用 GUID 格式化时会自动创建它，但它默认不挂载，这时就轮到我们的好朋友 [MountEFI](https://github.com/corpnewt/MountEFI) 出场了：

![MountEFI](../images/installer-guide/mac-install-md/mount-efi-usb.png)

你会发现，打开 EFI 分区后里面是空的。有趣的部分就从这里开始。

![空的 EFI 分区](../images/installer-guide/mac-install-md/base-efi.png)

到这里一切就绪，接下来前往[设置 EFI](./opencore-efi.md) 完成收尾工作
