# OpenCore 入门

在我们撸起袖子开始搭建 OpenCore 系统之前，需要先过一遍几件事。

## 先决条件

1. <span style="color:red">_**[至关重要]**_</span> 时间与耐心。
   * 如果你有截止日期或者重要的工作要赶，就不要开始折腾。黑苹果不应该被当作工作机来依赖。
2. <span style="color:red">_**[至关重要]**_</span> **了解你的硬件**
   * 你的 CPU 型号及其代际
   * 你的 GPU
   * 你的存储设备（HDD/SSD，NVMe/AHCI/RAID/IDE 配置）
   * 如果是 OEM 机型，你的笔记本/台式机型号
   * 你的**以太网芯片组**
   * 你的 WLAN/蓝牙芯片组
3. <span style="color:red">_**[至关重要]**_</span> **具备命令行基础知识，懂得如何使用终端/命令提示符**
   * 这不仅是 [至关重要]，更是整份指南的基础。如果你不知道怎么 `cd` 到一个目录或者删除一个文件，我们就没法帮到你。
4. <span style="color:red">_**[至关重要]**_</span> 一台在 _**兼容性**_ 一节中确认兼容的机器。
   * [硬件限制页面](macos-limits.md)
5. <span style="color:red">_**[至关重要]**_</span> 至少需要：
   * 如果你要用 macOS 来制作 USB 启动盘：16GB USB 盘
   * 如果你要用 Windows 或 Linux 来制作 USB 启动盘：4GB USB 盘
6. <span style="color:red">_**[至关重要]**_</span> 一条**以太网连接**（不能用 WiFi 网卡，USB 以太网适配器可能可用，具体取决于 macOS 的支持情况），而且你必须知道网卡的型号
   * 你必须有一个物理以太网口，或者一个兼容 macOS 的以太网转接器/适配器。如果你有[兼容的 WiFi 网卡](https://dortania.github.io/Wireless-Buyers-Guide/)，也可以使用它。
     * 注意，大多数 WiFi 网卡并不被 macOS 支持
   * 如果你无法使用以太网，但有安卓手机，可以让安卓手机连接 WiFi，再用 USB 通过 [HoRNDIS](https://joshuawise.com/horndis#available_versions) 共享网络。
7. <span style="color:red">_**[至关重要]**_</span> **一个正常安装的操作系统：**
   * 可以是：
     * macOS（版本较新更好）
     * Windows（Windows 10，1703 或更新版本）
     * Linux（干净且正常工作，装有 Python 2.7 或更新版本）
   * Windows 或 Linux 用户：所操作的磁盘上需要有 **15GB** 可用空间。在 Windows 上，你的系统盘（C:）至少要有 **15GB** 可用空间。
   * macOS 用户：系统盘上需要有 **30GB** 可用空间。
   * 本指南中用到的大多数工具还需要先安装 [Python](https://www.python.org/downloads/)
8. <span style="color:red">_**[至关重要]**_</span> **已安装最新的 BIOS**
   * 大多数情况下，更新 BIOS 能为 macOS 提供最好的支持
   * 例外是微星（MSI）500 系列 AMD 主板，详情请看[主板支持](macos-limits.md#motherboard-support)
