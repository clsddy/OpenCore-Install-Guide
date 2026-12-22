# 添加 OpenCore 基础文件

要建立 OpenCore 的文件夹结构，你需要从 [OpenCorePkg 的发布页面](https://github.com/acidanthera/OpenCorePkg/releases/) 获取 EFI 文件夹。请注意，它们位于 IA32 或 X64 文件夹下：前者用于 32 位固件，后者用于 64 位固件：

![](../images/installer-guide/opencore-efi-md/ia32-x64.png)

关于 DEBUG 版本与 RELEASE 版本：

* **DEBUG**：对调试启动问题有很大帮助，但会给启动时间增加明显的延迟（例如到达启动选择器需要 3-5 秒）。安装完成后，你可以轻松切换到 RELEASE 版本。
* **RELEASE**：启动速度明显更快，但 OpenCore 几乎不会提供有用的 DEBUG 信息，因此故障排查会困难得多。

下载完成后，将 EFI 文件夹（来自 OpenCorePkg）放在 EFI 分区的根目录下：

![](../images/installer-guide/opencore-efi-md/efi-moved.png)

**注意**：

* **Windows 用户：** 你需要将 EFI 文件夹放在之前制作的 USB 启动盘的根目录下。
* **Linux 用户：** 这就是我们之前创建的 `OPENCORE` 分区。
  * 请注意，方法 1 只创建 1 个分区，而方法 2 会创建 2 个分区。

现在打开我们的 EFI 文件夹，看看里面有什么：

![基础 EFI 文件夹](../images/installer-guide/opencore-efi-md/base-efi.png)

你会注意到，`Drivers` 和 `Tools` 文件夹里附带了许多文件，其中大部分都不是我们需要的：

* **从 Drivers 中保留以下内容**（如适用）：

| 驱动 | 状态 | 说明 |
| :--- | :--- | :--- |
| OpenUsbKbDxe.efi | <span style="color:#30BCD5"> 可选 </span> | 非 UEFI 系统（2012 年以前）所需 |
| OpenPartitionDxe.efi | ^^ | 启动 macOS 10.7-10.9 恢复模式所需 |
| ResetNvramEntry.efi | ^^ | 重置系统 NVRAM 所需 |
| OpenRuntime.efi | <span style="color:red"> 必需 </span> | 正常运行所需 |

::: details 关于所提供驱动的更多信息

* AudioDxe.efi
  * 与 macOS 中的音频支持无关
* CrScreenshotDxe.efi
  * 用于在 UEFI 中截屏，我们不需要
* HiiDatabase.efi
  * 用于修复 Sandy Bridge 及更早平台上诸如 OpenShell.efi 的 GUI 支持
  * 启动时不需要
* NvmExpressDxe.efi
  * 适用于 Haswell 及更早平台，且固件中未内置 NVMe 驱动的情况
  * 除非你清楚自己在做什么，否则不要使用
* OpenCanopy.efi
  * 这是 OpenCore 的可选 GUI，我们会在 [安装后阶段](https://dortania.github.io/OpenCore-Post-Install/cosmetic/gui.html) 中介绍如何设置，因此现在先将其移除
* OpenHfsPlus.efi
  * 开源 HFS Plus 驱动，速度相当慢，因此除非你清楚自己在做什么，否则不建议使用。
* OpenPartitionDxe.efi
  * 在 OS X 10.7 至 10.9 上启动恢复模式所需
    * 注意：OpenDuet 用户（即不使用 UEFI 的用户）已内置此驱动，无需另外添加
* OpenUsbKbDxe.efi
  * 用于 **运行 DuetPkg 的旧式系统** 上的 OpenCore 启动选择器，[在 Ivy Bridge 及更新平台上不建议使用，甚至有害](https://applelife.ru/threads/opencore-obsuzhdenie-i-ustanovka.2944066/page-176#post-856653)
* Ps2KeyboardDxe.efi + Ps2MouseDxe.efi
  * 何时需要它显而易见，使用 USB 键盘和鼠标的用户不需要
  * 提醒：PS2 ≠ USB
* ResetNvramEntry.efi
  * 允许从启动选择器重置 NVRAM
* UsbMouseDxe.efi
  * 思路与 OpenUsbKbDxe 类似，只应在使用 DuetPkg 的旧式系统上需要
* XhciDxe.efi
  * 适用于 Sandy Bridge 及更早平台，且固件中未内置 XHCI 驱动的情况
  * 仅当你在一台较旧的机器上使用 USB 3.0 扩展卡时才需要

:::

* **从 Tools 中保留以下内容：**

| 工具 | 状态 | 说明 |
| :--- | :--- | :--- |
| OpenShell.efi | <span style="color:#30BCD5"> 可选 </span> | 建议保留，便于调试 |

清理后的 EFI：

![干净的 EFI](../images/installer-guide/opencore-efi-md/clean-efi.png)

现在，你可以把**自己**所需的固件驱动（.efi）放入 _Drivers_ 文件夹，并把 Kext 和 ACPI 文件放入各自的文件夹。关于应使用哪些文件，请参阅 [收集文件](../ktext.md)。

* 请注意，OpenCore 不支持来自 Clover 的 UEFI 驱动！（EmuVariableUEFI、AptioMemoryFix、OsxAptioFixDrv 等）。关于受支持的驱动以及已合并进 OpenCore 的驱动，请参阅 [Clover 固件驱动转换](https://github.com/dortania/OpenCore-Install-Guide/blob/master/clover-conversion/clover-efi.md)。

一个配置齐全的 EFI 文件夹**_可能_**如下所示（你的会有所不同）：

![配置齐全的 EFI 文件夹](../images/installer-guide/opencore-efi-md/populated-efi.png)

**提醒**：

* SSDT 和自定义 DSDT（`.aml`）放入 ACPI 文件夹
* Kext（`.kext`）放入 Kexts 文件夹
* 固件驱动（`.efi`）放入 Drivers 文件夹

# 现在这些都完成了，请前往 [收集文件](../ktext.md) 获取所需的 kext 和固件驱动
