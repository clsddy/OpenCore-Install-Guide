# 内核问题

本节涵盖从最初启动 macOS 安装程序，到安装界面弹出之前所遇到的各种问题。

[[toc]]

<a id="stuck-on-eb-log-exitbs-start"></a>

## 卡在 `[EB|#LOG:EXITBS:START]`

本节分为 3 个部分，请仔细阅读：

* [Booter 问题](#booter-issues)
* [内核补丁问题](#kernel-patch-issues)
* [UEFI 问题](#uefi-issues)
* [虚拟机问题](#virtual-machine-issues)

<a id="booter-issues"></a>

### Booter 问题

在 Booter 部分，主要需要留意的“罪魁祸首”有：

* **DevirtualiseMmio**
  * 某些 MMIO 空间仍然需要保持原样才能正常工作，因此你需要要么在 Booter -> MmioWhitelist 中排除这些区域，要么直接禁用这个 Quirk。更多信息见：[使用 DevirtualiseMmio](../../extras/kaslr-fix.md#using-devirtualisemmio)
  * TRx40 用户：启用此 Quirk
  * X99 用户：由于它在某些固件上会导致问题，请禁用此 Quirk

* **SetupVirtualMap**
  * 大多数固件都需要这个 Quirk，没有它很容易在此处内核崩溃（kernel panic），所以如果尚未启用请启用它
    * 主要是 Z390 及更早的平台需要启用此 Quirk
    * 但是，某些固件（主要是 2020 年以后的）与此 Quirk 不兼容，反而可能导致此内核崩溃：
      * Intel 的 Ice Lake 系列
      * Intel 的 Comet Lake 系列（B460、H470、Z490 等）
      * AMD 的 B550 和 A520（X570 上的最新 BIOS 现在也包括在内）
        * 许多在 2020 年末更新了 BIOS 的 B450 和 X470 主板也包括在内
      * AMD 的 TRx40
      * QEMU 之类的虚拟机
      * X299 2020 年以后的 BIOS 更新（这也适用于其他在 2019 年末或 2020 年以后发布了最新 BIOS 的 X299 主板）

* **EnableWriteUnprotector**

  * 另一个问题可能是 macOS 与 CR0 寄存器的写保护发生冲突，要解决这个问题有两种方案：
    * 如果你的固件支持 MATs（2018 年以后的固件）：
      * EnableWriteUnprotector -> False
      * RebuildAppleMemoryMap -> True
      * SyncRuntimePermissions -> True
    * 对于较旧的固件：
      * EnableWriteUnprotector -> True
      * RebuildAppleMemoryMap -> False
      * SyncRuntimePermissions -> False
    * 注意：某些笔记本（例如 Dell Inspiron 5370）即使支持 MATs 也会在启动时卡住，这种情况有两种选择：
      * 使用旧固件的 Quirk 组合启动（即启用 EnableWriteUnprotector，并禁用 `RebuildAppleMemoryMap` + `SyncRuntimePermissions`）
      * 启用 `DevirtualiseMmio` 并按照 [MmioWhitelist 指南](https://dortania.github.io/OpenCore-Install-Guide/extras/kaslr-fix.html) 操作

关于 MATs 支持：基于 EDK 2018 构建的固件会支持它，许多 OEM 甚至把支持一路加到了 Skylake 笔记本。问题在于 OEM 是否更新了固件并不总是显而易见，你可以查看 OpenCore 日志确认你的固件是否支持（[点此查看如何获取日志](../debug.html)）：

```
OCABC: MAT support is 1
```

* 注意：`1` 表示支持 MATs，而 `0` 表示不支持。

<a id="kernel-patch-issues"></a>

### 内核补丁问题

本节按 Intel 和 AMD 用户分别说明：

#### AMD 用户

* 缺少[内核补丁](https://github.com/AMD-OSX/AMD_Vanilla)（仅适用于 AMD CPU，确保使用的是 OpenCore 补丁而不是 Clover 补丁。Clover 使用 `MatchOS`，而 OpenCore 使用 `MinKernel` 和 `Maxkernel`）
  * 注意：过时的内核补丁也会产生相同的效果，请确保你使用的是 AMD OS X 提供的最新补丁

#### Intel 用户

* **AppleXcpmCfgLock** 和 **AppleCpuPmCfgLock**
  * 缺少 CFG 或 XCPM 补丁，请启用 `AppleXcpmCfgLock` 和 `AppleCpuPmCfgLock`
    * Haswell 及更新的平台只需要 AppleXcpmCfgLock
    * Ivy Bridge 及更早的平台只需要 AppleCpuPmCfgLock
      * Broadwell 及更早的平台如果运行 10.10 或更旧版本，需要 AppleCpuPmCfgLock
  * 或者你也可以正确地禁用 CFG-Lock：[修复 CFG Lock](https://dortania.github.io/OpenCore-Post-Install/misc/msr-lock.html)
* **AppleXcpmExtraMsrs**
  * 也可能需要，它通常用于 Pentium、HEDT 以及其他 macOS 原生不支持的奇特系统。

#### 老款 Intel 用户

在 macOS Big Sur 中，许多固件在确定 CPU 核心数时存在问题，因此会在屏幕输出之前就过早内核崩溃。通过串口可以看到如下 panic：

```
max_cpus_from_firmware not yet initialized
```

解决方法：

* 在 Booter -> Quirks 下启用 `AvoidRuntimeDefrag`
  * 这应该适用于大多数固件

但是在某些机器（例如 HP Compaq DC 7900）上，固件仍然会 panic，因此我们需要强制指定 CPU 核心数。仅当 AvoidRuntimeDefrag 无效时才使用下面的补丁：

::: details 老款 CPU 核心数补丁

操作方法：添加以下补丁（把 B8 **04** 00 00 00 C3 中的 04 替换为你硬件支持的 CPU 线程数）：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| Base | String | _acpi_count_enabled_logical_processors |
| Count | Integer | 1 |
| Enabled | Boolean | True |
| Find | Data | |
| Identifier | String | Kernel |
| Limit | Integer | 0 |
| Mask | Data | |
| MaxKernel | String | |
| MinKernel | String | 20.0.0 |
| Replace | Data | `B804000000C3` |
| ReplaceMask | Data | |
| Skip | Integer | 0 |

:::

<a id="uefi-issues"></a>

### UEFI 问题

* **ProvideConsoleGop**
  * 切换到下一个画面所必需，它原本属于 AptioMemoryFix，现在作为此 Quirk 内置在 OpenCore 中。位于 UEFI -> Output 下
  * 注意：从 0.5.6 起，sample.plist 中默认启用此 Quirk
* **IgnoreInvalidFlexRatio**
  * Broadwell 及更早的平台需要此项。**AMD 以及 Skylake 或更新平台不需要**

<a id="stuck-on-endrandomseed"></a>

## 卡在 EndRandomSeed

与上面相同的问题，详情请见：[卡在 `[EB|#LOG:EXITBS:START]`](#stuck-on-eb-log-exitbs-start)

## 在 OpenCore 中选择 macOS 分区后卡住

与上面相同的问题，详情请见：[卡在 `[EB|#LOG:EXITBS:START]`](#stuck-on-eb-log-exitbs-start)

* 注意：启用 [DEBUG 版 OpenCore](../debug.html) 也有助于查明原因

## 在 AMD FX 系统上出现 X64 Exception Type... 错误

此错误可能有多种原因：

* BIOS 中启用了兼容性支持模块（CSM）：

  也可能被称为 Legacy Boot Support、Load Legacy Option ROMs/OPROMs

* ProvideCurrentCpuInfo Quirk（统一补丁所必需）与你的固件不兼容：

  这意味着你需要使用[旧版本的补丁](https://github.com/AMD-OSX/AMD_Vanilla/blob/06a9a7f30d139fa3ae897ed2469222c92e99fcad/15h_16h/patches.plist)以及 Big Sur 或更旧的系统。下载上面链接的旧补丁后，将它们合并到你的 config.plist 中（务必先移除旧补丁）。

示例：

![](../../images/troubleshooting/troubleshooting-md/x64exception-amdfx.png)

<a id="kernel-panic-on-invalid-frame-pointer"></a>

## 在 `Invalid frame pointer` 上内核崩溃

这是由你设置的 `Booter -> Quirks` 中的某些问题引起的，主要检查以下内容：

* `DevirtualiseMmio`
  * 某些 MMIO 空间仍然需要保持原样才能正常工作，因此你需要要么在 Booter -> MmioWhitelist 中排除这些区域，要么直接禁用这个 Quirk
  * 更多信息见：[使用 DevirtualiseMmio](../../extras/kaslr-fix.md#using-devirtualisemmio)

* `SetupVirtualMap`
  * 大多数固件都需要这个 Quirk，没有它很容易在此处内核崩溃，所以如果尚未启用请启用它
    * 但是，某些固件与此 Quirk 不兼容，反而可能导致此内核崩溃：
      * Intel 的 Ice Lake 系列
      * Intel 的 Comet Lake 系列
      * AMD 的 B550
      * AMD 的 A520
      * AMD 的 TRx40
      * QEMU 之类的虚拟机

另一个问题可能是 macOS 与 CR0 寄存器的写保护发生冲突，要解决这个问题有两种方案：

* 如果你的固件支持 MATs（2018 年以后的固件）：
  * EnableWriteUnprotector -> False
  * RebuildAppleMemoryMap -> True
  * SyncRuntimePermissions -> True
* 对于较旧的固件：
  * EnableWriteUnprotector -> True
  * RebuildAppleMemoryMap -> False
  * SyncRuntimePermissions -> False

关于 MATs 支持：基于 EDK 2018 构建的固件会支持它，许多 OEM 甚至把支持一路加到了 Skylake 笔记本。问题在于 OEM 是否更新了固件并不总是显而易见，你可以查看 OpenCore 日志确认你的固件是否支持：

```
OCABC: MAT support is 1
```

注意：`1` 表示支持 MATs，而 `0` 表示不支持。

## 引导 preboot 卷时卡在 `[EB|LD:OFS] Err(0xE)`

完整错误：

```
[EB|`LD:OFS] Err(0xE) @ OPEN (System\\Library\\PrelinkedKernels\\prelinkedkernel)
```

当 preboot 卷没有正确更新时会出现这种情况，要修复它，你需要启动进入恢复模式进行修复：

1. 在 UEFI -> APFS 下启用 JumpstartHotplug（在 macOS Big Sur 上，没有此选项恢复模式可能无法启动）
2. 启动进入恢复模式
3. 打开终端，运行以下命令：

```bash
# First, find your Preboot volume
diskutil list

# From the below list, we can see our Preboot volume is disk5s2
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

# Now mount the Preboot volume
diskutil mount disk5s2

# Next run updatePreboot on the Preboot volume
diskutil apfs updatePreboot /volume/disk5s2
```

最后重启即可

<a id="stuck-on-ocb-loadimage-failed-security-violation"></a>

## 卡在 `OCB: LoadImage failed - Security Violation`

```
OCSB: No suitable signature - Security Violation
OCB: Apple Secure Boot prohibits this boot entry, enforcing!
OCB: LoadImage failed - Security Violation
```

这是由于 preboot 卷上的 Apple Secure Boot 清单文件缺失或过时：如果你设置了 SecureBootModel，就会导致加载失败。这些文件缺失的原因其实是 macOS 的一个 bug。

要解决此问题，可以执行以下任一操作：

* 禁用 SecureBootModel
  * 即设置为 `Misc -> Security -> SecureBootModel -> Disabled`
* 使用最新版本重新安装 macOS
* 或者将 Secure Boot 清单从 `/usr/standalone/i386` 复制到 `/Volumes/Preboot/<UUID>/System/Library/CoreServices`
  * 注意：你很可能需要通过终端来完成，因为 Preboot 卷在 Finder 中不容易编辑

通过终端操作的方法如下：

```bash
# First, find your Preboot volume
diskutil list

# From the below list, we can see our Preboot volume is disk5s2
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

# Now mount the Preboot volume
diskutil mount disk5s2

# CD into your Preboot volume
# Note the actual volume is under /System/Volumes/Preboot
cd /System/Volumes/Preboot

# Grab your UUID
ls
 46923F6E-968E-46E9-AC6D-9E6141DF52FD
 CD844C38-1A25-48D5-9388-5D62AA46CFB8

# If multiple show up(ie. you dual boot multiple versions of macOS), you will
# need to determine which UUID is correct.
# Easiest way to determine is printing the value of .disk_label.contentDetails
# of each volume.
cat ./46923F6E-968E-46E9-AC6D-9E6141DF52FD/System/Library/CoreServices/.disk_label.contentDetails
 Big Sur HD%

cat ./CD844C38-1A25-48D5-9388-5D62AA46CFB8/System/Library/CoreServices/.disk_label.contentDetails
 Catalina HD%

# Next lets copy over the secure boot files
# Replace CD844C38-1A25-48D5-9388-5D62AA46CFB8 with your UUID value
cd ~
sudo cp -a /usr/standalone/i386/. /System/Volumes/Preboot/CD844C38-1A25-48D5-9388-5D62AA46CFB8/System/Library/CoreServices
```

## 卡在 `OCABC: Memory pool allocation failure - Not Found`

这是由于 BIOS 设置不正确：

* Above4GDecoding 设为 Enabled
* CSM 设为 Disabled（在某些主板上，启用 Windows8.1/10 WHQL Mode 也能达到同样效果）
  * 注意：在某些笔记本上，CSM 必须保持启用
* BIOS 已更新到最新（Z390 和 HEDT 平台以固件写得糟糕而闻名）

## 卡在 `Buffer Too Small`

* 在 BIOS 中启用 Above4GDecoding

## 卡在 `Plist only kext has CFBundleExecutable key`

config.plist 中的 `Executable path` 缺失或不正确，重新运行 ProperTree 的快照工具（Cmd/Ctrl+R）应该就能解决。

## 卡在 `This version of Mac OS X is not supported: Reason Mac...`

当使用的 SMBIOS 已不被该版本 macOS 支持时会出现此错误，请确保在 `PlatformInfo->Generic` 中设置了相关值并启用了 `Automatic`。受支持 SMBIOS 及其对应系统的完整列表，请见：[选择正确的 SMBIOS](../../extras/smbios-support.md)

::: details macOS 10.15 Catalina 中支持的 SMBIOS

* iMac13,x+
* iMacPro1,1
* MacPro6,1+
* Macmini6,x+
* MacBook8,1+
* MacBookAir5,x+
* MacBookPro9,x+

:::

::: details macOS 11 Big Sur 中支持的 SMBIOS

* iMac14,4+
* iMacPro1,1
* MacPro6,1+
* Macmini7,1+
* MacBook8,1+
* MacBookAir6,x+
* MacBookPro11,x+

:::

::: details macOS 12 Monterey 中支持的 SMBIOS

* iMac16,1+
* iMacPro1,1
* MacPro6,1+
* Macmini7,1+
* MacBook9,1+
* MacBookAir7,1+
* MacBookPro11,3+

:::

::: details macOS 13 Ventura 中支持的 SMBIOS

* iMac18,x+
* iMacPro1,1
* MacPro7,1
* Macmini8,1
* MacBook10,1
* MacBookAir8,1+
* MacBookPro14,x+

:::

<a id="couldn-t-allocate-runtime-area-errors"></a>

## `Couldn't allocate runtime area` 错误

参见[修复 KASLR slide 值](../../extras/kaslr-fix.md)

<a id="stuck-on-rtc-pci-configuration-begins-previous-shutdown-hpet-hid-legacy"></a>
<a id="卡在-rtc-、-pci-configuration-begins-、-previous-shutdown-、-hpet-、-hid-legacy"></a>

## 卡在 `RTC...`、`PCI Configuration Begins`、`Previous Shutdown...`、`HPET`、`HID: Legacy...`

这个大致区域是许多 PCI 设备首次初始化并配置的地方，也是大多数启动问题发生的地方。其他可能出现的名称包括：

* `apfs_module_start...`、
* `Waiting for Root device`、
* `Waiting on...IOResources...`、
* `previous shutdown cause...`

主要检查以下方面：

* **缺少 EC 补丁**：
  * 确保你的 EC SSDT 同时位于 EFI/OC/ACPI 和 ACPI -> Add 中，**并再次确认它已启用。**
  * 如果没有，可以在这里获取：[Getting started with ACPI](https://dortania.github.io/Getting-Started-With-ACPI/)
* **IRQ 冲突**：
  * 这在老款笔记本和品牌整机上最常见。运行 SSDTTime 的 FixHPET 选项，并把生成的 SSDT-HPET.aml 和 ACPI 补丁添加到你的配置中（没有 ACPI 补丁，SSDT 将无法工作）
* **PCI 分配问题**：
  * **更新你的 BIOS**，确保是最新版本。大多数 OEM 在旧固件上的 PCI 分配都很糟糕，尤其是 AMD 平台
  * 确保 BIOS 中启用了 Above4G；如果没有该选项，则在 boot-args 中添加 `npci=0x2000` 或 `npci=0x3000`（逐个尝试）。
    * 某些 X99 和 X299 主板（例如 GA-X299-UD4）可能同时需要 npci 启动参数并启用 Above4G
    * **不要同时启用 Above4G 设置并在 boot-args 中使用 npci，它们会冲突**
    * 2020 年以后的 BIOS 注意事项：启用 Above4G 后，Resizable BAR Support 可能会变为可用。如果启用了它，请确保 Booter -> Quirks -> ResizeAppleGpuBars 设置为 `0`。
  * 其他重要的 BIOS 设置：禁用 CSM，启用 Windows 8.1/10 UEFI Mode
* **NVMe 或 SATA 问题**：
  * 有时使用了有问题的 SATA 控制器或不受支持的 NVMe 硬盘，就很容易卡在这里。可以检查的事项：
    * 没有使用 Samsung PM981 或 Micron 2200S NVMe SSD
    * Samsung 970 EVO Plus 已运行最新固件（旧固件以不稳定和卡顿著称，[更多信息见此处](https://www.samsung.com/semiconductor/minisite/ssd/download/tools/)）
    * BIOS 中已禁用 SATA Hot-Plug（在基于 AMD CPU 的系统上更容易引发问题）
    * 确保 BIOS 中 NVMe 硬盘设置为 NVMe 模式（某些 BIOS 有 bug，会把 NVMe 硬盘当作 SATA）
* **NVRAM 失效**：
  * 在 HEDT 和 300 系列主板上很常见，有几种解决路径：
    * Intel 300 系列消费级主板：参见 [Getting started with ACPI](https://dortania.github.io/Getting-Started-With-ACPI/)，了解如何制作 SSDT-PMC.aml
    * HEDT（例如 X99）：参见[模拟 NVRAM](https://dortania.github.io/OpenCore-Post-Install/misc/nvram.html)，了解如何阻止 NVRAM 写入；注意在安装阶段不需要运行脚本，只需设置好 config.plist

* **RTC 缺失**：
  * 常见于 Intel 300 系列及更新的主板（例如 Z370、Z490），原因是 RTC 时钟默认被禁用。参见 [Getting started with ACPI](https://dortania.github.io/Getting-Started-With-ACPI/)，了解如何创建 SSDT-AWAC.aml
  * X99 和 X299 的 RTC 设备是坏的，需要用 SSDT-RTC0-RANGE 修复。参见 [Getting started with ACPI](https://dortania.github.io/Getting-Started-With-ACPI/)，了解如何创建该文件
  * HP 某位喝醉的固件工程师还把 HP 250 G6 的 RTC 禁用了，而且完全没法重新启用
    * 已知受影响的型号：`HP 15-DA0014dx`、`HP 250 G6`
    * 使用这类硬件的倒霉用户需要创建一个伪造的 RTC 时钟供 macOS 使用。更多详情参见 Getting started with ACPI，以及下面的图片示例：

被禁用且无法重新启用的 RTC 示例（注意没有类似 `STAS` 的可用值来重新启用它）：

![](../../images/troubleshooting/troubleshooting-md/rtc.png)

## 在 B550 上卡在 ACPI 表加载阶段

![](../../images/troubleshooting/troubleshooting-md/OC_catalina.jpg)

如果你使用 AMD B550 或 A520 主板，在 ACPI 表加载时或附近卡住，请添加以下 SSDT：

* [SSDT-CPUR.aml](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-CPUR.aml)

并请记住将此 SSDT 同时添加到 EFI/OC/ACPI **和** config.plist 的 ACPI -> Add 中（ProperTree 的快照功能可以帮你完成）

<a id="waiting-for-root-device-or-prohibited-sign-error"></a>

## “Waiting for Root Device”或禁止符号错误

* 其他叫法：Stop Sign（停止标志）、Scrambled（画面错乱）

这通常被视为 USB 或 SATA 错误，有几种修复方法：

### USB 问题

这里假设你只是引导安装程序 USB 启动盘，而不是已安装的 macOS 本身。

* 如果触及 15 个端口的上限，你需要制作 [USB 映射（USB Map）](https://dortania.github.io/OpenCore-Post-Install/usb/)

* 另一个问题可能是某些固件不会把 USB 所有权移交给 macOS
  * `UEFI -> Quirks -> ReleaseUsbOwnership -> True`
  * 在 BIOS 中启用 EHCI/XHCI Handoff 也能解决

* 有时，如果 USB 插在 3.x 端口上，换插到 2.0 端口可以解决此错误，反之亦然。

* 对于 AMD 的 15h 和 16h CPU，你可能需要添加以下内容：
  * [XLNCUSBFix.kext](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/XLNCUSBFix.kext.zip)

* 如果 XLNCUSBFix 仍然无效，可以在使用 XLNCUSBFix 的同时尝试以下内容：
  * [AMD StopSign-fixv5](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/StopSign-fixv5.zip)

* X299 用户：启用 “Above 4G Decoding”
  * X299 上一个奇怪的固件 bug，否则 USB 会失效

* ACPI 中缺少 USB 端口：
  * 对于 Intel Coffee Lake 及更早平台，我们推荐使用 [USBInjectAll](https://bitbucket.org/RehabMan/os-x-usb-inject-all/downloads/)
  * 对于 Intel Ice Lake 和 Comet Lake，我们推荐 [SSDT-RHUB](https://github.com/dortania/Getting-Started-With-ACPI/blob/master/extra-files/compiled/SSDT-RHUB.aml)
    * SSDTTime 的 `7. USB Reset` 选项也能完成同样的工作
  * 对于 AMD，运行 SSDTTime 的 `7. USB Reset` 选项，并将生成的 SSDT-RHUB 添加到你的 EFI 和 config.plist 中

### SATA 问题

在极少数情况下（主要是笔记本），SATA 控制器不被 macOS 正式支持。要解决这个问题，我们需要做几件事：

* 在 BIOS 中将 SATA 设为 AHCI 模式
  * macOS 不能正确支持硬件 RAID 或 IDE 模式。
  * 注意：已经使用 Intel Rapid Storage Technology（RST，用于 Windows 和 Linux 的软 RAID）的硬盘在 macOS 中将无法访问。
* [SATA-unsupported.kext](https://github.com/khronokernel/Legacy-Kexts/blob/master/Injectors/Zip/SATA-unsupported.kext.zip)
  * 为冷门的 SATA 控制器添加支持，常见于笔记本。
  * 对于非常老旧的 SATA 控制器，[AHCIPortInjector.kext](https://www.insanelymac.com/forum/files/file/436-ahciportinjectorkext/) 可能更合适。
* [打过补丁的 Catalina AppleAHCIPort.kext](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/CtlnaAHCIPort.kext.zip)
  * 适用于运行 macOS 11 Big Sur 且遇到问题的用户。它回溯移植了已知可用的 Catalina kext，使用此 kext 时不再需要 SATA-unsupported

注意：你只会在把 macOS 安装到硬盘之后才会遇到此问题，引导 macOS 安装程序不会因 SATA 问题而报错。

## X99 上 IOPCIFamily 内核崩溃

使用 Intel X99 平台的用户，请检查以下内容：

* 已启用以下内核补丁：
  * AppleCpuPmCfgLock
  * AppleXcpmCfgLock
  * AppleXcpmExtraMsrs
* 已具备以下 SSDT：
  * SSDT-UNC（如果没有，参见 [Getting started with ACPI](https://dortania.github.io/Getting-Started-With-ACPI/) 了解如何创建该文件）

<a id="stuck-on-or-near-ioconsoleusers-gioscreenlock-giolockstate-3"></a>

## 卡在 `IOConsoleUsers: gIOScreenLock...`/`gIOLockState (3...` 处或其附近

这正好发生在 GPU 正确初始化之前，请验证以下内容：

* GPU 支持 UEFI（GTX 7XX/2013 年及以后）
* BIOS 中已关闭 CSM
  * 笔记本上可能需要开启
* 强制 PCIe 3.0 链路速度
* 如果使用核显（iGPU），再次确认 ig-platform-id 和 device-id 是否有效。
  * 桌面版 UHD 630 可能需要改用 `00009B3E`
* 尝试各种 [WhateverGreen 修复项](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md)
  * `-igfxmlr` 启动参数。此问题也可能表现为 “Divide by Zero” 错误。
* Coffee Lake 核显用户在 10.15.4 及更新版本中可能还需要 `igfxonln=1`

## 笔记本画面错乱（花屏）

在 UEFI 设置中启用 CSM。它可能显示为 “Boot legacy ROMs” 或其他 legacy 设置。

<a id="black-screen-after-ioconsoleusers-gioscreenlock-on-navi"></a>

## 在 Navi 显卡上 `IOConsoleUsers: gIOScreenLock...` 之后黑屏

* 在 boot-args 中添加 `agdpmod=pikera`
* 更换不同的显示输出接口
* 尝试使用 MacPro7,1 SMBIOS 并搭配启动参数 `agdpmod=ignore`

MSI Navi 用户需要应用这里提到的补丁：[Installer not working with 5700XT #901](https://github.com/acidanthera/bugtracker/issues/901)

具体来说，在 `Kernel -> Patch` 下添加以下条目：

::: details MSI Navi 补丁

```
Base:
Comment: Navi VBIOS Bug Patch
Count: 1
Enabled: YES
Find: 4154592C526F6D2300
Identifier: com.apple.kext.AMDRadeonX6000Framebuffer
Limit: 0
Mask:
MinKernel: 19.00.00
MaxKernel: 19.99.99
Replace: 414D442C526F6D2300
ReplaceMask:
Skip: 0
```

:::

注意：macOS 11 Big Sur 中，MSI Navi 不再需要此补丁。

<a id="kernel-panic-cannot-perform-kext-summary"></a>

## 内核崩溃 `Cannot perform kext summary`

通常被视为预链接内核（prelinked kernel）相关的问题，具体来说是 macOS 难以解析我们注入的内核。请验证：

* 你的 kext 顺序正确（主 kext 在前，插件在后，Lilu 始终在插件之前）
* 包含可执行文件的 kext 确实有可执行文件，而仅含 plist 的 kext 没有（例如 USBmap.kext、XHCI-unspported.kext 等不包含可执行文件）
* 不要在 config.plist 中包含多个相同的 kext（例如从多个 kext 中重复包含 VoodooInput；我们建议保留配置数组中第一个 kext 中的那个，禁用其余的）

注意：此错误看起来也可能与[在 `Invalid frame pointer` 上内核崩溃](#kernel-panic-on-invalid-frame-pointer)非常相似

## 内核崩溃 `AppleIntelMCEReporter`

在 macOS Catalina 中，双路（双插槽）支持是坏的，而关于 AMD 固件的一个有趣事实是：某些主板实际上会报告多个插槽的 CPU。要修复此问题，请将 [AppleMCEReporterDisabler](https://github.com/acidanthera/bugtracker/files/3703498/AppleMCEReporterDisabler.kext.zip) 同时添加到 EFI/OC/Kexts 和 config.plist -> Kernel -> Add 中

## 内核崩溃 `AppleIntelCPUPowerManagement`

这很可能是由于 NullCPUPowerManagement 有问题或完全缺失。要解决该问题，请从 `Kernel -> Add` 和 `EFI/OC/Kexts` 中移除 NullCPUPowerManagement，然后在 `Kernel -> Emulate` 下启用 `DummyPowerManagement`

* **注意**：在老款 Intel CPU（例如 Penryn 及更早）上，可能是由于 IRQ 冲突或 HPET 设备被禁用。解决方法有两种：
  * [SSDTTime 的 FixHPET 选项](https://dortania.github.io/Getting-Started-With-ACPI/ssdt-methods/ssdt-easy.html)
  * 强制启用 HPET 设备

::: details 强制启用 HPET 设备

在 ACPI -> Patch 下：

| Comment | String | Force HPET Online |
| :--- | :--- | :--- |
| Enabled | Boolean | YES |
| Count | Number | 0 |
| Limit | Number | 0 |
| Find | Data | `A010934F53464C00` |
| Replace | Data | `A40A0FA3A3A3A3A3` |

:::

## 在 10.13 中内核崩溃 `AppleACPIPlatform`

![](../../images/troubleshooting/troubleshooting-md/KA5UOGV.png)

在 macOS 10.13 High Sierra 中，系统对 ACPI 表的要求严格得多，[特别是对表头处理方式的一个 bug](https://alextjam.es/debugging-appleacpiplatform/)。要解决此问题，请在 config.plist 的 ACPI -> Quirks 下启用 `NormalizeHeaders`

<a id="macos-frozen-right-before-login"></a>

## macOS 在登录前卡死

这是 TSC 出错的常见表现，对大多数系统而言，添加 [CpuTscSync](https://github.com/lvs1974/CpuTscSync) 即可

最常见的 TSC 问题表现：

情况 1    |  情况 2
:-------------------------:|:-------------------------:
![](../../images/troubleshooting/troubleshooting-md/asus-tsc.png)  |  ![](../../images/troubleshooting/troubleshooting-md/asus-tsc-2.png)

## 键盘可用但触控板无法使用

确保在 config.plist 中 VoodooInput 列在 VoodooPS2 和 VoodooI2C kext *之前*。

::: details VoodooI2C 故障排查

检查 kext 的加载顺序——确保与 [收集文件](../../ktext.md) 中所示一致：

1. VoodooGPIO、VoodooInput 和 VoodooI2CServices，顺序任意（位于 VoodooI2C.kext/Contents/PlugIns 下）
2. VoodooI2C
3. 附属/插件 Kext

确保你拥有 SSDT-GPIO，并放在 EFI/OC/ACPI 以及 config.plist 的 ACPI -> Add 中。如果仍有问题，请参考 [Getting Started With ACPI 的 GPIO 页面](https://dortania.github.io/Getting-Started-With-ACPI/Laptops/trackpad.html)。

:::

<a id="kextd-stall-0-appleacpicpu"></a>

## `kextd stall[0]: AppleACPICPU`

这是由于 SMC 模拟器缺失或损坏，请确认以下几点：

* Lilu 和 VirtualSMC 都位于 EFI/OC/kexts 以及你的 config.plist 中
* 在 kext 列表中 Lilu 排在 VirtualSMC 之前
* 最后的办法是改用 [FakeSMC](https://github.com/CloverHackyColor/FakeSMC3_with_plugins)，**不要同时启用 VirtualSMC 和 FakeSMC**

## AppleIntelI210Ethernet 内核崩溃

使用 Comet Lake 主板并配有 I225-V 网卡的用户，可能会因 I210 kext 在启动时遇到内核崩溃。要解决此问题，请确保你的以太网使用正确的 PciRoot。通常为以下之一：

* PciRoot(0x0)/Pci(0x1C,0x1)/Pci(0x0, 0x0)
  * 默认情况下，Asus 和 Gigabyte 主板使用此项
* PciRoot(0x0)/Pci(0x1C,0x4)/Pci(0x0,0x0)
  * 部分 OEM 可能使用此项

对于可以手动查找 PciRoot 的用户，你需要完整安装 macOS，然后使用 [gfxutil](https://github.com/acidanthera/gfxutil/releases) 运行以下命令：

```
/path/to/gfxutil | grep -i "8086:15f3"
```

输出应该类似这样：

```
00:1f.6 8086:15f3 /PC00@0/GBE1@1F,6 = PciRoot(0x0)/Pci(0x1F,0x6)
```

末尾的 `PciRoot(0x0)/Pci(0x1F,0x6)` 就是你要添加到 config.plist 的内容，device-id 为 `F2150000`

## Ice Lake 笔记本出现 “Wrong CD Clock Frequency” 内核崩溃

![](../../images/troubleshooting/troubleshooting-md/cd-clock.jpg)

要解决此内核崩溃，请确保 boot-args 中包含 `-igfxcdc`。

## “cckprng_int_gen” 内核崩溃

完整 panic：

```
"cckprng_int_gen: generator has already been sealed"
```

这很可能是以下两种情况之一：

* 缺少 SMC 模拟器（即 config.plist 或 EFI 中没有 VirtualSMC）
  * 将 [VirtualSMC.kext](https://github.com/acidanthera/VirtualSMC/releases) 添加到你的 config.plist 和 EFI 中
* SSDT-CPUR 使用不当

对于后者，请确保只在 **B550 和 A520** 上使用 SSDT-CPUR。不要在 X570 或更早的硬件（例如 B450 或 A320）上使用。

## 在 Big Sur 中卡在 `Forcing CS_RUNTIME for entitlement`

![图片由 Stompy 提供](../../images/extras/big-sur/readme/cs-stuck.jpg)

这实际上是 macOS 封存系统卷的阶段，看起来像是系统卡住了。**不要以为卡住而重启**，这个过程需要相当长的时间才能完成。

## 卡在 `ramrod`（^^^^^^^^^^^^^）

![图片由 Notiflux 提供](../../images/extras/big-sur/readme/ramrod.jpg)

如果你卡在 `ramrod` 附近（具体表现是：启动、遇到此错误、然后重启又回到这里，形成循环），这暗示你的 SMC 模拟器已损坏。要修复它有两种选择：

* 确保使用 VirtualSMC 和 Lilu 的最新构建，并加上 `vsmcgen=1` 启动参数
* 改用 [Rehabman 的 FakeSMC](https://bitbucket.org/RehabMan/os-x-fakesmc-kozlek/downloads/)（可以用上面提到的 `MinKernel`/`MaxKernel` 技巧把 FakeSMC 限制在 Big Sur 及以上版本

切换 kext 时，确保 config.plist 中不要同时启用 FakeSMC 和 VirtualSMC，否则会导致冲突。

<a id="virtual-machine-issues"></a>

## 虚拟机问题

* 已知 VMWare 15 会卡在 `[EB|#LOG:EXITBS:START]`。VMWare 16 已解决该问题。

## 在 macOS 11.3+ 上出现 “AppleUSBHostPort::createDevice: failed to create device” 时重启

这是由于 [XhciPortLimit 在 macOS 11.3 及更新版本中失效](https://github.com/dortania/bugtracker/issues/162)。要解决此问题，你**必须**在 Kernel -> Quirks 下禁用 XhciPortLimit。在此之前，请确保你已经[正确映射了 USB 端口](https://dortania.github.io/OpenCore-Post-Install/usb/)。
