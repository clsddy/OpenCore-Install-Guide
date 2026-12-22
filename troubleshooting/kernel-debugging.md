# 系统调试：深入

本节将带你更深入地了解故障排查，重点介绍更底层的调试方法，包括正确的调试输出以及可选的串口设置。

**注意**：99% 的用户不需要这种级别的调试，这仅适用于硬核玩家或极端的边缘情况。

[[toc]]

<a id="efi-setup"></a>

## EFI 设置

大部分情况下，需要做的改动相当少。我们主要建议使用 **OpenCore** 的 DEBUG 版本以及所有 **kext** 的 DEBUG 版本。这有助于确保你获得所有必要的数据，有关 OpenCore 调试的更多详情请见这里：[OpenCore 调试](./debug.md)

除了使用 OpenCore 和 kext 的 DEBUG 版本之外，以下工具也能提供很大帮助：

* [DebugEnhancer.kext](https://github.com/acidanthera/DebugEnhancer/releases)
  * 对内核调试帮助极大，同时还会把 [kern.msgbuf 修补为 10485760](https://github.com/acidanthera/DebugEnhancer/blob/4495911971011a1a7a0ffe8605d6ca4b341f67d9/DebugEnhancer/kern_dbgenhancer.cpp#L131)，从而允许大得多的内核日志。
  * 注意：此 kext 无法随内核初始化一起启动，因此早期日志在 kext 于 PCI 配置阶段之前加载完成之前不会被修补
  
* [SSDT-DBG](https://gist.github.com/al3xtjames/39ebea4d615c8aed829109a9ea2cd0b5)
  * 启用来自 ACPI 表的调试语句，有助于在系统内调试 ACPI 事件
  * 注意：你需要先[编译 SSDT](https://dortania.github.io/Getting-Started-With-ACPI/Manual/compile.html)
  
<a id="config-plist-setup"></a>

## Config.plist 设置

对于串口设置，OpenCore 实际上让这件事变得相当简单。

### 杂项（Misc）

#### Serial（串口）

* **Init**：YES
  * 由 OpenCore 初始化串口
  * 将 OpenCore 日志发送到串口所必需

#### Debug（调试）

* **Target**：`67`
  * 启用 OpenCore 的调试输出
  * 如果你[计划使用串口](#serial-setup-optional)，将 `Target` 设为 `75` 可额外加上串口输出标志（`0x08`）
  * 你可以在此处计算自己的值：[OpenCore 调试](./debug.md)
  
### NVRAM

#### boot-args

这里我们要设置一些有助于调试输出的变量，我们将使用以下 boot-args：

```
-v keepsyms=1 debug=0x12a msgbuf=1048576
```

下面我们逐一说明每个参数的作用：

* **-v**
  * 启用详细输出（啰嗦模式）
* **keepsyms=1**
  * 确保在内核崩溃（kernel panic）期间保留符号信息，这对故障排查非常有帮助
* **debug=0x12a**
  * 是 `DB_PRT`（0x2）、`DB_KPRT`（0x8）、`DB_SLOG`（0x20）和 `DB_LOG_PI_SCRN`（0x100）的组合
  * 最新版 XNU 的完整取值列表可在此处找到：[debug.h](https://github.com/apple-oss-distributions/xnu/blob/master/osfmk/kern/debug.h)
* **msgbuf=1048576**
  * 设置内核的消息缓冲区大小，有助于在启动期间获取完整的日志
  * 1048576 即 1MB（/1024^2），如有需要可以设得更大
  * 注意：使用 DebugEnhancer.kext 时不需要此项，但对于早期内核日志仍然需要

**其他有用的 boot-args**：

根据你正在调试的内容，以下 boot-args 也可能非常有用：

* **-liludbgall**
  * 在 Lilu 及其所有插件上启用调试，不过注意这需要 kext 的 DEBUG 版本
* **io=0xff**
  * 启用 IOKit 调试，输出更丰富。请注意该参数的日志量会非常庞大，并会拖慢系统，尤其是在启动时。
* **igdebug=0xff**
  * 启用与 iGPU 相关的调试，对使用 iGPU 的系统很有帮助
* **serial=5**
  * 如果你[计划使用串口](#serial-setup-optional)，将输出重定向到串口
  * 推荐用于 PCI 配置之前的早期内核输出
* **acpi_layer=0x8**
  * 启用 `ACPI_TABLES` 调试，更多信息请参阅 [acoutput.h](https://github.com/acpica/acpica/blob/master/source/include/acoutput.h)
  * 也可以使用 `0xFFFFFFFF` 启用所有层级
* **acpi_level=0x2**
  * 设置为 `ACPI_LV_DEBUG_OBJECT` 调试，更多信息请参阅 [acoutput.h](https://github.com/acpica/acpica/blob/master/source/include/acoutput.h)
  * 也可以使用 `0xFFFF5F`，表示 `ACPI_ALL_COMPONENTS`

<a id="serial-setup-optional"></a>

## 串口设置（可选）

* [硬件设置](#hardware-setup)
* [EFI 设置](#efi-setup)
* [Config.plist 设置](#config-plist-setup)

虽然串口是可选的，但它在捕获刷屏而过的大量重要信息方面非常有帮助。它也是正确记录极早期内核崩溃（例如紧跟在 `[EB|#LOG:EXITBS:START]` 之后出现的问题）的唯一方式

进行此设置，你需要以下物品：

* 测试机上的串口针脚/串口
* 串口转串口或串口转 USB 的线缆
* 用于接收串口日志的第二台机器（通过串口或 USB）
* 用于监视串口输出的软件
  * 本指南将使用 [CoolTerm](https://freeware.the-meiers.org)，因为它支持 macOS、Linux、Windows，甚至 Raspberry Pi
  * 也支持 `screen` 等其他方式

<a id="hardware-setup"></a>

### 硬件设置

在本次示例中，我们使用的是一块带有串口针脚的 Asus X299-E Strix 主板。要确认你的主板是否带有串口，请查看用户手册或维修手册，并搜索 serial/COM port：

![](../images/troubleshooting/kernel-debugging-md/serial-header.png)

可以看到，主板底部有一个 COM 端口，而且如果你不使用 9/10 针串口转 DB9 转接头，它还提供了手动连接串口针脚的示意图。

另外，有些机器在后置 I/O 面板上直接带有 DB9 串口，比如这台 Dell Optiplex 780 SFF（注意 VGA 和串口**不是**同一种接口）：

<img width="508" alt="" src="../images/troubleshooting/kernel-debugging-md/serial-connector.jpg">

我的 X299 平台使用的是一个简单的[串口针脚转 DB9](https://www.amazon.ca/gp/product/B001Y1F0HW/ref=ppx_yo_dt_b_asin_title_o00_s00?ie=UTF8&psc=1)，再接一个 [DB9 转 USB RS 232 适配器](https://www.amazon.ca/gp/product/B075YGKFC1/ref=ppx_yo_dt_b_asin_title_o00_s01?ie=UTF8&psc=1)，最终连接到我的笔记本电脑：

| 串口针脚转 DB9 | DB9 转 USB RS 232 适配器 |
| :--- | :--- |
| ![](../images/troubleshooting/kernel-debugging-md/817DNdBZDkL._AC_SL1500_.jpg) | ![](../images/troubleshooting/kernel-debugging-md/61yHczOwpTL._AC_SL1001_.jpg) |

OpenCore 手册一般推荐基于 CP21202 的 UART 设备：

> 要在启动期间获取日志，可以使用串口调试。串口调试通过 Target 启用，例如 0xB 表示在屏幕上输出的同时输出到串口。OpenCore 使用 115200 波特率、8 个数据位、无校验、1 个停止位。对于 macOS，最佳选择是基于 CP2102 的 UART 设备。将主板的 TX 连接到 USB UART 的 RX，将主板的 GND 连接到 USB UART 的 GND。可以使用 screen 工具获取输出，或者下载图形界面软件，例如 CoolTerm。
> 注意：在某些主板上（也可能包括 USB UART 转换器），引脚命名可能是错误的。GND 与 RX 互换的情况非常常见，因此你可能需要把主板的“TX”连接到 USB UART 的 GND，把主板的“GND”连接到 USB UART 的 RX。

**重要提醒**：别忘了在 BIOS 中也启用串口，大多数主板默认会将其禁用

### CoolTerm 设置

现在启动 [CoolTerm](https://freeware.the-meiers.org) 并设置几个选项。打开 CoolTerm 后，你大概会看到一个简单的窗口。在这里选择 Options 项：

![](../images/troubleshooting/kernel-debugging-md/coolterm-first-start.png)
![](../images/troubleshooting/kernel-debugging-md/coolterm-settings.png)

这里有相当多的选项，但我们最关心的是：

* Port：确保与你的串口控制器一致。
* Baudrate = 115200
* Data Bits = 8
* Parity = none
* Stop Bit = 1

接下来保存这些设置，然后选择 Connect 项。这样你就会得到来自串口的实时日志：

![CoolTerm Connect](../images/troubleshooting/kernel-debugging-md/coolterm-connect.png)

要录制日志，只需进入 `Connections -> Capture to Text/Binary File -> Start...(Cmd+R)`：

![](../images/troubleshooting/kernel-debugging-md/coolterm-record.png)

## Kernel Debug Kits（可选）

* [在已安装的系统上安装 KDK](#kdk-on-an-installed-os)
* [卸载 KDK](#uninstalling-the-kdk)

Kernel Debug Kit（KDK）是获取内核和核心 kext 更多日志信息的好方法，KDK 具体来说就是 Apple 自己提供的 macOS 核心基础的调试版本。它们不仅包含更多日志，还包含 ASSERT（断言），让你能更直接地看到配置中的问题。不过请注意，我们不会讨论桥接调试或 `lldb` 的使用。

<span style="color:red"> 警告： </span> 在工作机器上安装 KDK 可能导致系统更新出现问题，甚至使安装变砖。请务必在专用的 macOS 安装上进行调试，以免丢失数据

首先，我们至少需要一个 Apple 的[免费开发者账户](https://developer.apple.com/support/compare-memberships/)。注册了最低的免费层级后，你就可以从[更多下载页面](https://developer.apple.com/download/more/)获取 KDK：

* 注意：免费层级只能获取正式版（release）KDK，只有[付费开发者账户](https://developer.apple.com/support/compare-memberships/)才提供测试版（beta）KDK
* 注意 2：Apple 托管的 KDK 最早可追溯到 OS X 10.5 Leopard，所以不必担心你的系统不受支持

![](../images/troubleshooting/kernel-debugging-md/more-downloads.png)

要确定测试版系统需要哪个 KDK 构建版本，请在终端中运行以下命令：

```sh
sw_vers | grep BuildVersion
```

在本例中，我将下载 Kernel Debug Kit 11.3 build 20E5186d。下载完成后，挂载磁盘映像，你会找到 KDK 安装包。默认情况下，KDK 只会以 “Performing Two-Machine Debugging”（执行双机调试）的方式安装，默认情况下对主机本身的内核调试没有任何额外帮助。

<a id="kdk-on-an-installed-os"></a>

### 在已安装的系统上安装 KDK

要在主机上启用调试，你需要执行以下操作：

1. 运行 KDK 安装包
2. 禁用 SIP（OS X 10.11+）
3. 将根分区挂载为可写（macOS 10.15+）
4. 安装调试版内核与 kext
5. 更新 boot-args
6. 重启并检查结果

#### 1. 运行 KDK 安装包

像平常一样运行该 pkg 即可：

![](../images/troubleshooting/kernel-debugging-md/kdk-install.png)

安装完成后，你会在 `/Library/Developer/KDKs` 下找到 KDK 的组件（例如调试版内核）：

![](../images/troubleshooting/kernel-debugging-md/kdk-installed.png)

#### 2. 禁用 SIP

* 适用于 OS X 10.11 El Capitan 及更高版本

要禁用 SIP，用户有两种选择：

* 通过恢复模式禁用

* [通过 config.plist 禁用](./extended/post-issues.md#disabling-sip)

一般来说，我们强烈推荐使用恢复模式，这样可以方便地通过重置 NVRAM 恢复；不过有些用户也需要在清除 NVRAM 后 SIP 仍保持禁用。

对于前者，只需重启进入 macOS Recovery，打开终端并运行以下命令：

```sh
csrutil disable
csrutil authenticated-root disable # Big Sur+
```

重启后，SIP 就会相应调整。你可以在终端中运行 `csrutil status` 来验证是否生效。

* <span style="color:red"> 警告： </span> 如果你依赖 [OpenCore 的 ApECID 功能](https://dortania.github.io/OpenCore-Post-Install/universal/security/applesecureboot.html#apecid)，请注意必须将其**禁用**才能使用 KDK。

#### 3. 将根分区挂载为可写

* 适用于 macOS 10.15 Catalina 及更高版本

将根卷挂载为可写很简单，不过过程有点长：

```bash
# Big Sur+
# First, create a mount point for your drive
mkdir ~/livemount

# Next, find your System volume
diskutil list

# From the below list, we can see our System volume is disk5s5
/dev/disk5 (synthesized):
   #:                       TYPE NAME                    SIZE       IDENTIFIER
   0:      APFS Container Scheme -                      +255.7 GB   disk5
                                 Physical Store disk4s2
   1:                APFS Volume ⁨Big Sur HD - Data⁩       122.5 GB   disk5s1
   2:                APFS Volume ⁨Preboot⁩                 309.4 MB   disk5s2
   3:                APFS Volume ⁨Recovery⁩                887.8 MB   disk5s3
   4:                APFS Volume ⁨VM⁩                      1.1 MB     disk5s4
   5:                APFS Volume ⁨Big Sur HD⁩              16.2 GB    disk5s5
   6:              APFS Snapshot ⁨com.apple.os.update-...⁩ 16.2 GB    disk5s5s

# Mount the drive(ie. disk5s5)
sudo mount -o nobrowse -t apfs  /dev/disk5s5 ~/livemount

# Now you can freely make any edits to the System volume
```

```bash
# Catalina only
sudo mount -uw /
```

#### 4. 安装调试版内核与 kext

现在把 KDK 安装到系统中：

```bash
# Install KDK to System Volume
# Ensure to replace <KDK Version>
# For 10.15 and older, swap livemount with /Volumes/<Target Volume>
sudo ditto /Library/Developer/KDKs/<KDK Version>/System ~/livemount/System

# Rebuild Truethe kernel cache(Big Sur and newer)
sudo kmutil install --volume-root ~/livemount --update-all

# Rebuild the kernel cache(Catalina and older)
sudo kextcache -invalidate /Volumes/<Target Volume>

# Finally, once done editing the system volume
# we'll want to create a new snapshot (Big Sur and newer)
sudo bless --folder ~/livemount/System/Library/CoreServices --bootefi --create-snapshot
```

#### 5. 更新 boot-args

现在你已经完成 KDK 的设置并安装好了，接下来需要告诉 boot.efi 使用哪个内核。你有 2 个选项可选：

* `kcsuffix=debug`（在 Big Sur 中已移除）
* `kcsuffix=development`
* `kcsuffix=kasan`

`development` 参数会在 Big Sur 中设置新的默认调试内核，而 `kasan` 是日志量大得多、集成了 [AddressSanitizer](https://github.com/google/sanitizers/wiki/AddressSanitizer) 的内核。

确定好最适合你的内核后，在 config.plist 的 boot-args 中添加 kcsuffix 参数

#### 6. 重启并检查结果

假设一切都做对了，现在重启并检查是否启动了正确的内核：

```sh
sysctl kern.osbuildconfig
 kern.osbuildconfig: kasan
```

如我们所见，我们已成功引导 KASAN 内核。

<a id="uninstalling-the-kdk"></a>

### 卸载 KDK

卸载 KDK 相当简单，但如果不小心，也可能具有一定的破坏性。

1. 将根分区挂载为可写（macOS 10.15+）
2. 移除调试版内核与 kext
3. 重新启用 SIP
4. 清理 boot-args
5. 重启并检查结果

步骤如下：

#### 1. 将根分区挂载为可写（macOS 10.15+）

```bash
# Big Sur+
# First, create a mount point for your drive
# Skip of still present from mounting volume last time
mkdir ~/livemount

# Next, find your System volume
diskutil list

# From the below list, we can see our System volume is disk5s5
/dev/disk5 (synthesized):
   #:                       TYPE NAME                    SIZE       IDENTIFIER
   0:      APFS Container Scheme -                      +255.7 GB   disk5
                                 Physical Store disk4s2
   1:                APFS Volume ⁨Big Sur HD - Data⁩       122.5 GB   disk5s1
   2:                APFS Volume ⁨Preboot⁩                 309.4 MB   disk5s2
   3:                APFS Volume ⁨Recovery⁩                887.8 MB   disk5s3
   4:                APFS Volume ⁨VM⁩                      1.1 MB     disk5s4
   5:                APFS Volume ⁨Big Sur HD⁩              16.2 GB    disk5s5
   6:              APFS Snapshot ⁨com.apple.os.update-...⁩ 16.2 GB    disk5s5s

# Mount the drive (ie. disk5s5)
sudo mount -o nobrowse -t apfs  /dev/disk5s5 ~/livemount
```

```bash
# Catalina only
sudo mount -uw /
```

#### 2. 移除调试版内核与 kext

```bash
# Revert to old snapshot (Big Sur+)
sudo bless --mount ~/livemount --bootefi --last-sealed-snapshot
```

```bash
# Reset kernel cache (Catalina and older)
sudo rm /System/Library/Caches/com.apple.kext.caches/Startup/kernelcache.de*
sudo rm /System/Library/PrelinkedKernels/prelinkedkernel.de*
sudo kextcache -invalidate /
```

#### 3. 重新启用 SIP

* 恢复模式命令（如果之前是通过恢复模式修改的）：

```sh
csrutil enable
csrutil authenticated-root enable # Big Sur+
```

* config.plist 修改（如果之前是通过 config.plist 修改的）：
  * [通过 config.plist 启用](./extended/post-issues.md#disabling-sip)
  
#### 4. 清理 boot-args

别忘了移除 boot-args 中的 `kcsuffix=`

#### 5. 重启并检查结果

假设一切都做对了，现在重启并检查是否启动了正确的内核：

```sh
sysctl kern.osbuildconfig
 kern.osbuildconfig: release
```

如我们所见，我们已成功引导 KASAN 内核。
