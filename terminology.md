# 术语表（Terminology）

术语 | 说明
--- | ---
**macOS**        | Apple 自家的、基于 UNIX 的操作系统，用于 Mac 机器，也就是“让 Mac 成为 Mac 的东西”。
**Windows**      | 微软的专有操作系统，在大量设备上被使用并受到支持（如果你不想自找麻烦，就一直用这个系统吧）
**Linux**        | 基于 Linux 内核的一系列开源类 Unix 操作系统，Linux 内核由 Linus Torvalds 于 1991 年 9 月 17 日首次发布。Linux 通常被打包成各种 Linux 发行版。请注意，虽然 macOS 和 Linux 可能都基于 UNIX，但它们差异巨大。
**Distros**      | Distribution 的缩写，即发行版。Linux 发行版是 Linux 的分发方式；而对于 macOS，所谓的“发行版”指的是混杂了大量非 Apple 工具的 macOS 安装镜像。**不要使用 macOS 发行版。**
**Hackintosh**   | 把 macOS 安装到 PC 上的这一过程。注意，**Hackintosh 并不是操作系统**，它也可以指那台为了运行 macOS 而被“破解”的机器。例如：*我在这台 Windows 机器上安装了 macOS，所以我有一台 Hackintosh。但我并没有安装“Hackintosh”这个系统。*
**Bootloader**   | 加载操作系统的软件，通常由操作系统厂商制作。严格来说，OpenCore 本身并不是引导加载程序（参见下面关于启动管理器的说明）。在 Mac 或 Hackintosh 上，真正的引导加载程序是 Apple 的 Boot.efi。
**Boot Manager** | 管理引导加载程序的软件——这类软件有很多：Clover、systemd-boot、OpenCore、rEFInd、rEFIt……它们通常被视为为真正的引导加载程序做准备的环节。
---
术语 | 说明
--- | ---
**OpenCore**   | 黑苹果圈里的新宠，由 [Acidanthera 团队](https://github.com/acidanthera) 以安全为出发点打造，启动速度比 Clover 更快，也更轻量。它的设置工作量大得多，但对许多功能的原生支持也远胜 Clover（例如休眠、FileVault 2、启动热键……）。
**Clover**  | 一个在 OpenCore 发布后已被视为遗留方案的启动管理器。本指南不会涵盖该软件的用法。
**ACPI**  | 高级配置与电源接口（Advanced Configuration and Power Interface，ACPI）提供了一套开放标准，供操作系统发现和配置计算机硬件组件；本指南稍后会详细讨论它。
**DSDT/SSDT** | ACPI 中的表，用来描述设备以及操作系统应如何与它们交互，例如让电脑睡眠、唤醒、切换 GPU、USB 端口等。
**.AML** | ACPI 的编译后格式，也是你的 PC 实际执行的内容。`.DAT` 是另一种扩展名，用途完全相同。
**.DSL** | ACPI 的源代码——这是你为电脑编辑并编译的内容。**不要**把这种格式与 `.ASL` 混为一谈。
**Kexts**   | 全称 **K**ernel **Ext**ensions（内核扩展），即 macOS 的驱动程序。它们用于执行各种任务，既包括设备驱动，也包括（在黑苹果场景中）给系统打补丁、注入信息或运行任务。kext 并不是一台好黑苹果的全部，它们通常还要配合 ACPI 补丁与修复一起使用。
**BIOS**  | 基本输入/输出系统（Basic Input/Output System）是一种固件，用于在启动过程（上电自检）中完成硬件初始化，并为操作系统和程序提供运行时服务。BIOS 固件预装在个人电脑主板上，是通电后运行的第一段软件（来源：维基百科）。它是一套诞生于 70 年代的老牌软件，但凭借其成熟度沿用至今。
**UEFI**  | 统一可扩展固件接口（Unified Extensible Firmware Interface，UEFI）是一份规范，定义了操作系统与平台固件之间的软件接口。UEFI 取代了原先所有 IBM PC 兼容机都有的传统 BIOS 固件接口，并且大多数 UEFI 固件实现都提供对传统 BIOS 服务的支持。UEFI 即使在没有安装操作系统的计算机上，也可以支持远程诊断与修复。（来源：维基百科）
**UEFI 驱动（UEFI Drivers）** | 和其他操作系统一样，UEFI 也有驱动，它们由 Clover 或 OpenCore 加载。它们同样用于加载设备或执行其他任务，例如用 HfsPlus.efi 加载 Apple 的 HFS 磁盘、修补 macOS 的 `boot.efi` 等等。你可能会看到它们被称为 `Clover Drivers` 或 `OpenCore Drivers`，但它们都是 UEFI 驱动。（注意：只能使用针对特定启动管理器的驱动。更多信息见 [Clover 转换页面](https://github.com/dortania/OpenCore-Install-Guide/tree/master/clover-conversion)）。
---
术语 | 说明
--- | ---
**EFI**   | 它可以表示两种东西：<br/>- Mac 的固件，它与 UEFI 相同，但针对 Mac 做了大量修改，所以并不那么“通用”<br/>- 硬盘上用于存放 UEFI 所读取软件（如 Windows 引导程序）或 UEFI 应用程序（如 OpenCore）的分区，格式为 FAT32，分区类型 ID 为 `EF00`（十六进制）。它可以命名为 ESP 或 SYSTEM，大小通常在 100MB 到 400MB 之间，但大小本身并不说明什么。
**MBR**   | 主引导记录（Master Boot Record）是位于磁盘或可移动驱动器等分块存储设备最开头的一种特殊引导扇区，面向 IBM PC 兼容系统及更广泛的平台。MBR 最初于 1983 年随 PC DOS 2.0 推出。MBR 记录了该介质上包含文件系统的逻辑分区是如何组织的。MBR 中还包含可执行代码，用作已安装操作系统的加载器——通常是把控制权交给加载器的第二阶段，或与各分区的卷引导记录（VBR）配合使用。这段 MBR 代码通常被称为引导加载程序（boot loader）（来源：维基百科）。这种格式用于 BIOS/Legacy 模式。MBR 格式最大支持 2 TiB 的容量，最多 4 个主分区。
**GPT**   | GUID 分区表（GUID Partition Table，GPT）是物理存储设备（例如硬盘驱动器或固态硬盘）分区表布局的标准，它使用全局唯一标识符（GUID）。作为统一可扩展固件接口（UEFI）标准的一部分（UEFI 是 Unified EFI Forum 提出用以取代 PC BIOS 的方案），但由于主引导记录（MBR）分区表存在局限——它用 32 位来对传统 512 字节磁盘扇区进行逻辑块寻址（LBA）——GPT 也被一些 BIOS 系统所使用（来源：维基百科）。通常来说，这是在 UEFI 系统上应当使用的磁盘格式。
---
术语 | 说明
--- | ---
**EC** | 嵌入式控制器（Embedded Controller）。负责主板与嵌入式外设（如热键、接口、电池）之间的通信。
**PLUG** | 让 XCPM（Apple XNU 内核的电源管理机制）得以挂载，从而更好地控制 CPU。仅支持 Haswell 及更新平台。
**AWAC** | ACPI 唤醒闹钟计数器（ACPI Wake Alarm Counter Clock），即主板的内部时钟，与实时时钟（RTC）相对。macOS 无法与 AWAC 时钟通信，因此必须打补丁。
**PMC** | 电源管理控制器（Power Management Controller）。在 B360、B365、H310、H370、Z390 主板上，OEM 厂商忘记映射这片区域，因此需要 SSDT-PMC 以避免 page fault。
**PNLF** | 内部背光显示设备，macOS 使用这个 PNLF 设备收发亮度控制信息。
**XOSI/_OSI** | `_OSI` 用于判断当前引导的是哪个操作系统，将其重命名为 XOSI 可以欺骗硬件，让它以为我们在引导另一个操作系统。
**HPET** | 高精度事件定时器（High Precision Event Timer），操作系统用它来确定如何与设备通信（IRQ）。macOS 对设备设置非常挑剔，所以有时我们需要修补 HPET。
**RHUB** | 根 USB 集线器（Root USB Hub），USB 端口就在这里定义。如果这里缺少某些定义，USB 端口在 macOS 中可能无法工作。
**IMEI** | Intel 管理引擎接口（Intel Management Engine Interface），负责各类杂项任务。在 macOS 中，Apple 依赖 IMEI 来实现 Intel GPU 加速。如果使用陌生的 ID（比如在 7 系列芯片组上搭配 Sandy Bridge），macOS 将找不到它，从而无法启用 GPU 加速。
**UNC** | Uncore Bridge（非核心桥），类似北桥，负责许多与缓存相关的功能。很多时候 OEM 定义了该设备却并不工作，而 macOS 无法处理这种情况。
**SMBus** | 系统管理总线（System Management Bus），用于让设备之间方便地相互通信。
