---
search: false
---

# VMware Fusion

## 环境要求

* VMware Fusion
* Java（JRE 和 JDK 均可）
* 一台运行 macOS 的电脑
* 已安装到 /Applications 的目标 macOS 安装程序
* 一块通过 USB 连接的硬盘或 SSD，或者一块可以整体直通给虚拟机的内置磁盘

## 转换安装介质

VMware 无法直接使用原始磁盘映像，因此我们会创建一个链接式 VMDK，这样就可以在 VMware Fusion 中把它当作虚拟硬盘使用。

从[此处](../../extra-files/raw2vmdk.jar)下载 raw2vmdk，并将其与 `.img` 文件放在同一目录下。然后运行以下命令：

```bash
### Change "Install macOS Big Sur Beta" if the name of the .img file differs
java -jar raw2vmdk.jar "Install macOS Big Sur Beta.img" "Install macOS Big Sur Beta.vmdk"
```

这会创建一个引用 `.img` 文件（原始磁盘映像）的 VMDK，供 VMware 使用。如果你打算移动这个 vmdk 或将其传输到另一台电脑，必须把 img 文件一并移走。

## 在 VMware Fusion 中安装 macOS Big Sur

这里有两种选择：直通原始磁盘，或直通整个 USB 设备。两者的步骤差别不大，因此这里合并讲解。

1. （如果你使用的是 USB 直通，请跳过此项）若采用原始磁盘直通，请连接要作为 macOS 安装目标的磁盘，并创建一个引用它的虚拟硬盘，以便在 Fusion 中使用。

    注意：在使用该磁盘之前，你可能需要先删除它上面的分区。

    ```bash
    diskutil list
    # locate the external disk that matches, and replace /dev/disk3 below with the device path.
    sudo /Applications/VMware\ Fusion.app/Contents/Library/vmware-rawdiskCreator create /dev/disk3 fullDevice RawHDD ide
    ```

2. 接下来启动 VMware Fusion。你应该会看到主页。如果没有，请关闭已打开的窗口，然后从菜单栏选择 `File` > `New`。
    ![](../../images/extras/big-sur/fusion/homepage.png)
3. 选择 “Create a custom virtual machine”（创建自定义虚拟机）选项，然后选择 macOS 10.15（因为 10.16/11 尚不可选）。
    ![](../../images/extras/big-sur/fusion/choose-os.png)
4. 在下面的界面中选择 “Use an existing virtual disk”（使用现有虚拟磁盘）。
    ![](../../images/extras/big-sur/fusion/choose-virtual-disk.png)
5. 然后点击 “Choose virtual disk”（选择虚拟磁盘），选择我们之前创建的 `Install macOS Beta.vmdk`。如果你希望确保 VMware 不会把磁盘复制到存放虚拟机的目录（例如磁盘空间不足时），请选择 “Share this virtual disk with the virtual machine that created it”（与此虚拟磁盘的创建者共享）。
    ![](../../images/extras/big-sur/fusion/choose-virtual-disk-finder.png)
    完成后，应该如下所示。
    ![](../../images/extras/big-sur/fusion/choose-virtual-disk-filled.png)
6. 点击 Continue（继续），然后点击 “Customize Settings”（自定义设置）。请确保将虚拟机保存到不是正在直通的磁盘上。

    完成后，你会看到如下界面。
    ![](../../images/extras/big-sur/fusion/vm-settings-home.png)
7. 首先选择 “Processors & Memory”（处理器与内存），将内存设置为至少 4096 MB。
8. （如果你使用的是原始磁盘直通，请跳过此步骤）选择 “Show All”（显示全部），然后点击 “USB & Bluetooth”。插入你的 USB 设备，在 “Plug In Action”（插入时操作）中将其从 “Ask what to do” 改为 “Connect to the VM”。完成后应类似下图。（本例中，我的设备是 “VIA AmazonBasics Hard Drive Enclos”。）
    ![](../../images/extras/big-sur/fusion/vm-settings-usb.png)
    然后关闭该窗口。
9. （如果你使用的是 USB 直通，请跳过第 9 至第 13 步）关闭窗口并退出 VMware Fusion。在 Finder 中找到 “macOS 10.15.vmwarevm”（或你保存时起的名字）文件夹，右键点击 > “Show Package Contents”（显示包内容）。

    结果应如下图所示。
    ![](../../images/extras/big-sur/fusion/vm-folder.png)
10. 用 TextEdit（文本编辑）打开 vmx 文件（不是 vmxf 文件，也不是 vmx.lck 文件夹）。它应该看起来像这样：
    ![](../../images/extras/big-sur/fusion/vmx-initial.png)
11. 找到以 `sata0:1` 开头的行：
    ![](../../images/extras/big-sur/fusion/vmx-find.png)
12. 将所有以 `sata0:1` 开头的行替换为以下内容。把 `<path/to/vmdk>` 替换为前面创建的 RawHDD.vmdk 的完整路径。

    提示：在 Finder 中找到它，右键点击，按住 option 键，然后选择 ‘Copy “RawHDD.vmdk” as Pathname’（复制 “RawHDD.vmdk” 的路径名），即可轻松获取完整路径。

    ```
    sata0:1.fileName = "<path/to/vmdk>"
    sata0:1.present = "TRUE"
    sata0:1.deviceType = "rawDisk"
    ```

    完成后应类似下图。
    ![](../../images/extras/big-sur/fusion/vmx-edited.png)
13. 保存并退出 TextEdit，然后重新打开 VMware Fusion。你的虚拟机应该会自动打开；如果没有，请从 Virtual Machine Library（虚拟机资源库）中打开它。

14. 从菜单栏选择 “Virtual Machine” > “Power On To Firmware”（开机进入固件），这样我们就能启动到虚拟机的 BIOS。

    * （原始磁盘直通时）如果执行此操作时提示输入密码，请输入密码。尽管提示中提到了 Boot Camp 磁盘，这仍然是正常现象。

    * 如果遇到如下所示资源被占用的错误，请在终端中运行以下命令，然后重试：

    ```bash
    diskutil list
    # replace /dev/disk3 below with the proper device path. for raw disk passthrough, it was found before
    sudo diskutil unmountDisk /dev/disk3
    ```

    ![](../../images/extras/big-sur/fusion/vm-in-use-error.png)
15. 你应该会进入虚拟机启动管理器（VM Boot Manager），如下图所示。选择第一块硬盘（“EFI VMware Virtual SATA Hard Drive (0.0)”）。虚拟机应该就会开始引导 Big Sur 安装程序。
    ![](../../images/extras/big-sur/fusion/vm-boot-manager.png)
16. 像在其他任何设备上一样完成安装。
     安装完成后，当你来到欢迎界面时，从菜单栏选择 “Virtual Machine” > “Shut Down”。

    如有需要，将你准备好的 EFI 添加到该设备的 EFI 分区，然后推出设备。

    把硬盘装回你的黑苹果主机，正常启动。现在你就拥有 Big Sur 了！
