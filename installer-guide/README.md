# 创建 USB 启动盘

需要准备：

* [OpenCorePkg](https://github.com/acidanthera/OpenCorePkg/releases)，强烈建议使用 debug 版本以显示更多信息
* [ProperTree](https://github.com/corpnewt/ProperTree) 用于编辑 .plist 文件（OpenCore Configurator 是另一个工具，但已严重过时，而且 Mackie 版本以损坏文件著称。**请不惜一切代价避免这类工具！**）。
* 如果你希望将 OpenCore 作为主引导加载程序，必须从系统中彻底移除 Clover。请保留一份基于 Clover 的 EFI 备份。需要清理的内容见：[Clover 转换](https://github.com/dortania/OpenCore-Install-Guide/tree/master/clover-conversion)

### 在线安装器与离线安装器

离线安装器包含完整的 macOS 副本，而在线安装器只是一个恢复镜像（约 500MB），启动后会从 Apple 服务器下载 macOS。

* 离线
  * 只能在 macOS 中制作
  * Windows/Linux 没有组装完整安装器所需的 APFS/HFS 驱动
* 在线
  * 可以在 macOS/Linux/Windows 中制作
  * 目标机器上需要有受 macOS 支持的网络适配器，并能正常连接互联网

### 制作安装器

根据你当前使用的操作系统，查看对应的制作 USB 启动盘小节：

* [macOS 用户](../installer-guide/mac-install.md)
  * 支持 OS X 10.4 到当前版本
  * 同时支持传统（legacy）与 UEFI 安装
* [Windows 用户](../installer-guide/windows-install.md)
  * 支持 OS X 10.7 到当前版本
  * 仅支持在线安装器
  * 同时支持传统（legacy）与 UEFI 安装
* [Linux 用户（UEFI）](../installer-guide/linux-install.md)
  * 支持 OS X 10.7 到当前版本
  * 仅支持在线安装器
  * 适用于支持 UEFI 引导的机器
