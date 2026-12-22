---
search: false
---

# VirtualBox

## 要求

* VirtualBox
* 一台运行 macOS 的电脑
* 已将所需的 macOS 安装程序安装到 /Applications
* 一块通过 USB 连接的机械硬盘或 SSD

## 转换安装介质

VirtualBox 无法直接使用原始磁盘映像（raw disk image），因此我们要把它转换为 `VDI`。

`cd` 到磁盘映像所在位置，然后运行以下命令：

```bash
### Change "Install macOS Big Sur Beta" if the name of the .img file differs
VBoxManage convertfromraw "Install macOS Big Sur Beta.img" "Install macOS Big Sur Beta.vdi" --format VDI
```

## 在 VirtualBox 中安装 macOS

首先，接入你打算安装 macOS 的目标 USB 磁盘，并创建一个引用它的虚拟硬盘供 VirtualBox 使用。注意：使用前你可能需要先删除该磁盘上的分区。你还需要修改目标设备名。

```bash
diskutil list
# locate the external disk that matches, and replace /dev/disk3 below with the device path.
sudo VBoxManage internalcommands createrawvmdk -filename RawHDD.vmdk -rawdisk /dev/disk3
```

接下来，以 root 身份启动 VirtualBox，并新建一个 macOS 虚拟机。

```bash
sudo VirtualBox
```

* 名称：Big Sur
* 类型：macOS 64bit

* 2-4 个 CPU 核心
* 4-8 GB 内存
* 不要创建虚拟硬盘。

按图示挂载前面步骤中创建的磁盘：

![](../../images/extras/big-sur/virtualbox/vbox-storage.png)

现在关闭 VirtualBox，并为虚拟机添加以下属性，以便它能够启动。

```bash
sudo VBoxManage modifyvm "Big Sur" --cpuidset 00000001 000306a9 04100800 7fbae3ff bfebfbff

sudo VBoxManage setextradata "Big Sur" "VBoxInternal/Devices/efi/0/Config/DmiSystemProduct" "iMacPro1,1"

sudo VBoxManage setextradata "Big Sur" "VBoxInternal/Devices/efi/0/Config/DmiSystemVersion" "1.0"

sudo VBoxManage setextradata "Big Sur" "VBoxInternal/Devices/efi/0/Config/DmiBoardProduct" "Mac-7BA5B2D9E42DDD94"

sudo VBoxManage setextradata "Big Sur" "VBoxInternal/Devices/smc/0/Config/DeviceKey" "ourhardworkbythesewordsguardedpleasedontsteal(c)AppleComputerInc"

sudo VBoxManage setextradata "Big Sur" "VBoxInternal/Devices/smc/0/Config/GetKeyFromRealSMC" 1
```

以 root 身份启动 VirtualBox，然后启动虚拟机。安装程序应该会开始引导。像在其他设备上一样完成安装即可。

```bash
sudo VirtualBox
```

安装完成后，当你看到欢迎界面时，向 macOS 发送 ACPI 关机信号，然后选择关机。

把你准备好的 EFI 放到 USB 设备的 EFI 分区中，然后推出该设备。

把硬盘装回你的黑苹果机器，正常启动即可。
