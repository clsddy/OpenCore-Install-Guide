# 为什么选择 OpenCore 而不是 Clover 和其他引导器

本节简要介绍社区为何逐渐转向 OpenCore，并力求澄清社区中几个常见的误区。只想用上 macOS 的读者可以跳过本页。

[[toc]]

## OpenCore 的功能特性

* 支持更多操作系统！
  * OpenCore 现在原生支持更多版本的 OS X 和 macOS，无需 Clover 和 Chameleon 不得不实现的各种痛苦 hack
  * 其中包括从 OS X 10.4 一直到 macOS 26 的支持！
* 平均而言，OpenCore 系统比使用 Clover 的系统启动更快，因为所做的不必要修补更少
* 整体稳定性更好，因为补丁可以更加精确：
  * [macOS 10.15.4 更新](https://www.reddit.com/r/hackintosh/comments/fo9bfv/macos_10154_update/)
  * AMD OSX 补丁不再需要随着每次小型安全更新而更新
* 以多种形式提供更好的整体安全性：
  * 无需禁用系统完整性保护（System Integrity Protection，SIP）
  * 内置 FileVault 2 支持
  * [Vaulting](https://dortania.github.io/OpenCore-Post-Install/universal/security.html#Vault) 允许创建 EFI 快照，防止意外修改
  * 真正的安全启动（Secure Boot）支持
    * 包括 UEFI 标准方式以及 Apple 的变体
* 支持 BootCamp 切换和启动设备选择：与真正的 Mac 一样，读取“启动磁盘”所设置的 NVRAM 变量即可实现。
* 支持通过 `boot.efi` 使用启动热键——启动时按住 `Option` 或 `ESC` 选择启动设备，`Cmd+R` 进入恢复模式，`Cmd+Opt+P+R` 重置 NVRAM。

### 软件支持

人们想从其他引导加载程序切换过来的最大原因，其实是软件支持：

* Kext 不再针对 Clover 进行测试：
  * kext 出了 bug？包括 [Acidanthera](https://github.com/acidanthera)（大多数你喜爱的 kext 的开发者）在内的许多开发者，只在使用 OpenCore 的前提下才提供支持
* 许多固件驱动已合并进 OpenCore：
  * [APFS 支持](https://github.com/acidanthera/AppleSupportPkg)
  * [FileVault 支持](https://github.com/acidanthera/AppleSupportPkg)
  * [固件补丁](https://github.com/acidanthera/AptioFixPkg)

## OpenCore 的不足

实际上 Clover 的大部分功能在 OpenCore 中都以某种 quirk 的形式实现，不过在迁移时你应特别注意 OpenCore 缺失的功能，因为这些可能会（也可能不会）影响你：

* 不支持引导基于 MBR 的操作系统
  * 变通方法是在 OpenCore 中链式加载一次 rEFInd
* 不支持基于 UEFI 的 VBIOS 修补
  * 不过这可以在 macOS 中完成
* 不支持为旧款 GPU 自动注入 DeviceProperty
  * 即 InjectIntel、InjectNVIDIA 和 InjectAti
  * 不过可以手动完成：[GPU 修补](https://dortania.github.io/OpenCore-Post-Install/gpu-patching/)
* 不支持 IRQ 冲突修补
  * 可以用 [SSDTTime](https://github.com/corpnewt/SSDTTime) 解决
* 不支持为较老的 CPU 生成 P 状态和 C 状态
* 不支持注入 Hardware UUID
* 不支持 Clover 的许多 XCPM 补丁
  * 即 Ivy Bridge XCPM 补丁
* 不支持隐藏特定的磁盘
* 不支持在 OpenCore 菜单中修改设置
* 不修补 PCIRoot UID 值
* 不支持仅限 macOS 的 ACPI 修补

## 常见误区

### OpenCore 会把 SMBIOS 和 ACPI 数据注入到其他操作系统吗？

默认情况下，OpenCore 假定所有操作系统在 ACPI 和 SMBIOS 信息方面都应被平等对待。这样考虑的原因有三点：

* 这样可以实现正确的多系统启动支持，例如 [BootCamp](https://dortania.github.io/OpenCore-Post-Install/multiboot/bootcamp.html)
* 避免制作粗糙的 DSDT，并鼓励正确的 ACPI 实践
* 避免信息被多次注入的边缘情况，这在 Clover 上很常见
  * 例如：你已经启动进入 boot.efi，随后又被踢出来，这时该如何处理已注入的 SMBIOS 和 ACPI 数据？这些改动已经在内存中了，试图撤销它们可能相当危险。这就是 Clover 的做法不受欢迎的原因。

不过，OpenCore 中有一些 quirk 可以让 SMBIOS 注入仅限 macOS，方法是修补 macOS 读取 SMBIOS 信息的位置。将 `CustomSMBIOSMode` 设为 `Custom` 并配合 `CustomSMIOSGuid` quirk 的做法将来可能会失效，因此我们只建议在其他操作系统中的某些软件出现问题时才使用。为了获得最佳的稳定性，请禁用这些 quirk。

### OpenCore 需要全新安装吗？

完全不需要，前提是你的是“原版（Vanilla）”安装——这里指的是操作系统没有被以任何方式改动过，例如向系统卷安装第三方 kext，或进行 Apple 不支持的其它修改。当你的系统被重度改动过（无论是你自己还是 Hackintool 之类的第三方工具所为），我们建议全新安装，以避免任何潜在问题。

给 Clover 用户的特别提醒：使用 OpenCore 安装时请重置 NVRAM。许多 Clover 的变量会与 OpenCore 和 macOS 冲突。

* 注意：已知 Thinkpad 笔记本在 OpenCore 中重置 NVRAM 后会变成半砖状态，对于这些机器我们建议通过更新 BIOS 来重置 NVRAM。

### OpenCore 只支持有限版本的 macOS 吗？

从 OpenCore 0.6.2 起，你现在可以引导每一个 Intel 版本的 macOS，一直追溯到 OS X 10.4！不过实际支持情况取决于你的硬件，请自行确认：[硬件限制](macos-limits.md)

::: details macOS 安装图集

Acidanthera 测试过许多版本，我自己也在老 HP DC 7900（Core2 Quad Q8300）上运行过很多版本的 OS X。以下只是我测试过的一小部分图集：

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.4-Tiger.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.5-Leopard.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.6-Snow-Loepard.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.7-Lion.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.8-MountainLion.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.9-Mavericks.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.10-Yosemite.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.12-Sierra.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.13-HighSierra.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/10.15-Catalina.png)

![](./images/installer-guide/legacy-mac-install-md/dumpster/11-Big-Sur.png)

:::

### OpenCore 支持较老的硬件吗？

截至目前，只要操作系统本身支持，大多数 Intel 硬件都受支持！不过请查看[硬件限制页面](macos-limits.md)，了解各版本 OS X/macOS 支持哪些硬件的更多信息。

目前，Intel 的 Yonah 及更新系列的 CPU 已经过与 OpenCore 的完整测试。

### OpenCore 支持引导 Windows/Linux 吗？

OpenCore 会自动检测 Windows，无需任何额外配置。从 OpenCore 0.7.3 起，OpenLinuxBoot 作为 EFI 驱动被加入 OpenCore，它可以自动检测 Linux 分区。这需要根据你的发行版所使用的文件系统格式，使用 [ext4_x64.efi](https://github.com/acidanthera/OcBinaryData/blob/master/Drivers/ext4_x64.efi) 或 [btrfs_x64.efi](https://github.com/acidanthera/OcBinaryData/blob/master/Drivers/btrfs_x64.efi)。对于引导加载程序路径或名称不规则的其他操作系统，只需将其添加到 BlessOverride 部分即可。

### 黑苹果的合法性

黑苹果处于法律的灰色地带，主要是因为它虽然不违法，但我们的确违反了 EULA。之所以不违法，原因如下：

* 我们是从 [Apple 的服务器直接下载](https://github.com/acidanthera/OpenCorePkg/blob/0.6.9/Utilities/macrecovery/macrecovery.py#L125) macOS
* 我们是作为非营利组织，出于教学和个人使用目的这样做
  * 计划将黑苹果用于工作或转售的用户，请参考 [Psystar 案](https://en.wikipedia.org/wiki/Psystar_Corporation) 以及你所在地区的法律

虽然 EULA 规定 macOS 只能安装在真正的 Mac 上，或运行在正品 Mac 上的虚拟机中（[第 2B-i 和 2B-iii 节](https://www.apple.com/legal/sla/docs/macOSBigSur.pdf)），但并没有可强制执行的法律明令禁止这样做。不过，那些重新打包并修改 macOS 安装程序的做法，则可能面临 [DMCA 下架](https://en.wikipedia.org/wiki/Digital_Millennium_Copyright_Act)之类的问题。

* **注意**：这不是法律建议，请自行做出恰当判断，如有疑虑请咨询你的律师。

### macOS 支持 NVIDIA 显卡吗？

由于较新版本 macOS 中围绕 NVIDIA 支持的问题，许多用户得出结论，认为 macOS 从未支持过 NVIDIA 显卡。实际上 Apple 一直支持配备 NVIDIA 显卡的 Mac（例如带有 Kepler dGPU 的 2013 款 MacBook Pro），直到 Monterey Beta 7 发布为止。虽然社区制作了补丁来恢复支持，但这些补丁需要禁用 SIP（系统完整性保护），从而关闭 macOS 中的重要安全功能。

另一个问题则与较新的 NVIDIA 显卡有关：Apple 停止了搭载这些显卡的机器出货，因此它们从未获得 Apple 的官方系统支持。用户只能依赖 NVIDIA 提供第三方驱动。由于 Apple 新引入的安全启动机制带来的问题，NVIDIA 无法继续支持 Web Drivers，因此无法为新平台发布驱动，只能停留在 macOS 10.13 High Sierra。

关于系统支持的更多信息，请参见：[GPU 选购指南](https://dortania.github.io/GPU-Buyers-Guide/)
