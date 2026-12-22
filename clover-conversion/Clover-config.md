---
search: false
---

# 把 Clover 中的常用属性转换到 OpenCore

所以这一页（嗯，重读一遍后发现并不算小……）是写给那些从 Clover 迁移到 OpenCore 时遇到困难的用户：他们的一些旧式 quirks 仍然必需，而 Configuration.pdf 对笔记本用户来说又不太友好。

# Kext 与固件驱动

参见 [Kext 与固件驱动](https://github.com/dortania/OpenCore-Install-Guide/blob/master/clover-conversion/clover-efi.md)。

# Acpi

**ACPI 重命名（ACPI Renames）**：

从 Clover 迁移到 OpenCore 后，我们应当着手移除那些你可能沿用已久的、不再需要的补丁：

* EHCI 补丁：建议使用 [SSDT-EHCx_OFF](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-EHCx_OFF.dsl) 关闭控制器。Skylake 及更新平台的用户没有 EHCI 控制器，因此无需此项。
  * 将 EHC1 改为 EH01
  * 将 EHC2 改为 EH02
* XHCI 补丁：制作好[注入器 kext](https://github.com/corpnewt/USBMap) 后就不再需要
  * 将 XHCI 改为 XHC
  * 将 XHC1 改为 XHC
* SATA 补丁：在现在的 macOS 中纯属装饰性改动
  * 将 SAT0 改为 SATA
  * 将 SAT1 改为 SATA
* IMEI 补丁：由 [WhateverGreen](https://github.com/acidanthera/whatevergreen/releases) 处理
  * 将 HECI 改为 IMEI
  * 将 HEC1 改为 IMEI
  * 将 MEI 改为 IMEI
  * 将 IDER 改为 MEID
* GFX 补丁：由 [WhateverGreen](https://github.com/acidanthera/whatevergreen/releases) 处理
  * 将 GFX0 改为 IGPU
  * 将 PEG0 改为 GFX0
  * 将 PEGP 改为 GFX0
  * 将 SL01 改为 PEGP
* EC 补丁：最佳方案请看这里：[ACPI 入门](https://dortania.github.io/Getting-Started-With-ACPI/)
  * 将 EC0 改为 EC
  * 将 H_EC 改为 EC
  * 将 ECDV 改为 EC
  * 将 PGEC 改为 EC
* 音频重命名：由 [AppleALC](https://github.com/acidanthera/AppleALC) 处理
  * 将 HDAS 改为 HDEF
  * 将 CAVS 改为 HDEF
  * 将 AZAL 改为 HDEF
  * 将 ALZA 改为 HDEF
  * 将 B0D3 改为 HDAU
* Z390 BIOS RTC bug 修复：最佳方案请看这里：[ACPI 入门](https://dortania.github.io/Getting-Started-With-ACPI/)（SSDT-AWAC）
  * 将 STAS 改为 [Blank]
  * 修复 Z390 BIOS DSDT Device(RTC) bug
  * 修复 300 系列 RTC bug
* NVMe 补丁：[NVMeFix](https://github.com/acidanthera/NVMeFix) 可修复电源管理
  * 将 PXSX 改为 ANS1
  * 将 PXSX 改为 ANS2
* Airport/WiFi 补丁：[AirportBrcmFixup](https://github.com/acidanthera/AirportBrcmFixup)
  * 将 PXSX 改为 ARPT
* 其他纯装饰性的补丁：
  * 将 LPC0 改为 LPCB（可用 [SSDT-SBUS-MCHC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-SBUS-MCHC.dsl) 修复 SMBUS 支持）
  * 将 PC00 改为 PCIO
  * 将 FPU 改为 MATH
  * 将 TMR 改为 TIMR
  * 将 PIC 改为 IPIC
  * 将 GBE1 改为 ETH0

**补丁（Patches）**

* TgtBridge 补丁：
  * `ACPI -> Patch -> ... -> Base`

* DisableASPM：
  * `DeviceProperties -> Add -> PciRoot... -> pci-aspm-default | Data | <00>`

* HaltEnabler：
  * `ACPI -> Quirks -> FadtEnableReset -> YES`

**修复项（Fixes）**：

* **FixAirport**：
  * [AirportBrcmFixup](https://github.com/acidanthera/AirportBrcmFixup)
* **FixIPIC**：
  * 使用 CorpNewt 的 [SSDTTime](https://github.com/corpnewt/SSDTTime) 生成合适的 SSDT：`FixHPET - Patch out IRQ Conflicts`

* **FixSBUS**：
  * [SSDT-SBUS-MCHC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-SBUS-MCHC.dsl)

* **FixShutdown**：
  * [FixShutdown-USB-SSDT](https://github.com/dortania/OpenCore-Post-Install/blob/master/extra-files/FixShutdown-USB-SSDT.dsl)
  * [`_PTS` 改为 `ZPTS` 的补丁](https://github.com/dortania/OpenCore-Post-Install/blob/master/extra-files/FixShutdown-Patch.plist)
  * 这不会影响 Windows 或 Linux 的安装，因为它只是补上了本来一开始就应该存在的缺失方法。*要怪就怪写固件的人*

* **FixDisplay**：
  * 手动修补帧缓冲，WhateverGreen 已经完成了大部分工作

* **FixHDA**：
  * 由 AppleALC 处理
* **FixHPET**：
  * 使用 CorpNewt 的 [SSDTTime](https://github.com/corpnewt/SSDTTime) 生成合适的 SSDT：`FixHPET - Patch out IRQ Conflicts`
* **FixSATA**：
  * `Kernel -> Quirks -> ExternalDiskIcons -> YES`

* **FixADP1**：
  * 把设备 `AC0_` 重命名为 `ADP1`，示例见 [Rename-SSDT](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/Rename-SSDT.dsl)
  * 如果设备中没有 `Name (_PRW, Package (0x02) {0x1C,0x03})`，还会把它注入进去。[源码](https://github.com/CloverHackyColor/CloverBootloader/blob/81f2b91b1552a4387abaa2c48a210c63d5b6233c/rEFIt_UEFI/Platform/FixBiosDsdt.cpp#L1677-L1692)

* **FixRTC**：
  * 使用 CorpNewt 的 [SSDTTime](https://github.com/corpnewt/SSDTTime) 生成合适的 SSDT：`FixHPET - Patch out IRQ Conflicts`
* **FixTMR**：
  * 使用 CorpNewt 的 [SSDTTime](https://github.com/corpnewt/SSDTTime) 生成合适的 SSDT：`FixHPET - Patch out IRQ Conflicts`

* **AddPNLF**：
  * 参见 [SSDT-PNLF](https://dortania.github.io/Getting-Started-With-ACPI/Laptops/backlight.html)
* **AddMCHC**：
  * [SSDT-SBUS-MCHC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-SBUS-MCHC.dsl)
* **AddIMEI**：
  * [SSDT-SBUS-MCHC](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-SBUS-MCHC.dsl)
  * WhateverGreen 也会负责修正 IMEI 的命名
  * 对于 Z77 上的 Sandy Bridge 或 Z67 上的 Ivy Bridge，需要伪造 IMEI：[SSDT-IMEI](https://github.com/acidanthera/OpenCorePkg/tree/master/Docs/AcpiSamples/Source/SSDT-IMEI.dsl)
* **FakeLPC**：
  * `DeviceProperties -> Add -> PciRoot... -> device-id`
  * 你需要把它伪造成 AppleLPC 中已支持的 LPC 控制器

* **FixIntelGfx**：
  * WhateverGreen 可处理此项

* **AddHDMI**：
  * WhateverGreen 可处理此项

**DropTables**：

* `ACPI -> Delete`

**SSDT**：

* **PluginType**：
  * [SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/Universal/plug.html)
  * 更多细节见 [ACPI 入门](https://dortania.github.io/Getting-Started-With-ACPI/)

* **Generate P States**：[ssdtPRGen.sh](https://github.com/Piker-Alpha/ssdtPRGen.sh)（适用于 Sandy Bridge 和 Ivy Bridge）
* **Generate C States**：[ssdtPRGen.sh](https://github.com/Piker-Alpha/ssdtPRGen.sh)（适用于 Sandy Bridge 和 Ivy Bridge）

# 启动（Boot）

**启动参数（Boot Argument）**：

* `NVRAM -> Add -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> boot-args`

**NeverHibernate**：

* `Misc -> Boot -> HibernateMode -> None`

**默认启动卷（Default Boot Volume）**：

* `Misc -> Security -> AllowSetDefault -> True`
  * 在选择器中按 Ctrl+Enter 即可设置默认启动设备
* 另一种方式是在 macOS 的“系统偏好设置”中使用启动磁盘，和真 Mac 一样

# 启动界面（Boot Graphics）

**DefaultBackgroundColor**：

* `NVRAM -> Add -> 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14 -> DefaultBackgroundColor`
  * `00000000`：Syrah Black（深空黑）
  * `BFBFBF00`：Light Gray（浅灰）
  * 要计算自己的颜色值，把 `RGB` 值转换为 `HEX` 即可

**EFILoginHiDPI**：

* 这是 Clover 独有的标志；OpenCore 的界面缩放请参见 UIScale 与 `UEFI -> Output`

**flagstate**：

* `NVRAM -> Add -> 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14 -> flagstate | Data | <>`
  * 0 -> `<00000000 00000000 00000000 00000000 00000000 00000000 00000000 00000000`（从 Mac 上转储得到）
  * 这一项的 NVRAM 位置需要再次确认

**UIScale**：

* `UEFI -> Quirks -> UIScale | Integer |`
  * `1` —> 1 倍缩放，对应普通显示器。
  * `2` —> 2 倍缩放，对应 HiDPI 显示器。
  * `-1` —> 保持当前变量不变。
  * `0` —> 根据当前分辨率自动选择缩放比例。

# CPU

**Type**：

* `PlatformInfo -> Generic -> ProcessorType`
* 所有支持的取值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

**HWPEnable**：更好的替代方案是借助 [HWPEnable](https://github.com/headkaze/HWPEnable) 正确管理 `MSR 0x770`

**QEMU**：OpenCore 已实现完善的 VM/KVM 支持

**TurboDisable**：更好的替代方案是使用 [CPUFriend](https://github.com/acidanthera/CPUFriend) 或 [ssdtPRGen](https://github.com/Piker-Alpha/ssdtPRGen.sh) 控制频率

# 设备（Devices）

**USB**：

* FixOwnership：`UEFI -> Quirk -> ReleaseUsbOwnership`
  * 你还应在 BIOS 中启用 `XHCI Hand-off`
* ClockID：`DeviceProperties -> Add -> PciRoot... -> AAPL,clock-id`
* HighCurrent：`DeviceProperties -> Add -> PciRoot... -> AAPL, HighCurrent`
  * 对 OS X 10.11 及更新版本已无意义
  * 新的做法是在 `IOUSBHostFamily.kext -> AppleUSBHostPlatformProperties` 中定义 PowerProperties，或者为 Skylake 及更新平台的 SMBIOS 通过 USBX SSDT 添加

**音频（Audio）**：

以下内容需要你知道音频控制器的 PciRoot 路径和它的名称（通常叫 HDEF，也可能是 HDAS、HDAU 等），可以用 [gfxutil](https://github.com/acidanthera/gfxutil/releases) 查找：

```
path/to/gfxutil -f HDEF
```

* Inject：`DeviceProperties -> Add -> PciRoot... -> layout-id`
* AFGLowPowerState：`DeviceProperties -> Add -> PciRoot... -> AFGLowPowerState -> <01000000>`
* ResetHDA：`UEFI -> Audio -> ResetTrafficClass`
  * 另外也可以使用 AppleALC 的 `alctsel=1` 启动参数或 [JackFix](https://github.com/fewtarius/jackfix)

**Add Properties**：

* 没有对应项，需要通过 PciRoot 路径自行指定

**Properties**：

* `DeviceProperties -> Add`

**FakeID**：
以下内容需要你知道设备的 PciRoot，并通过 `DeviceProperties -> Add` 应用相应属性，PciRoot 可以用 [gfxutil](https://github.com/acidanthera/gfxutil/releases) 查找

* **USB**
  * `device-id`
  * `device_type`
  * `device_type`
* **IMEI**
  * `device-id`
  * `vendor-id`

* **WIFI**

  * `name`
  * `compatible`

* **LAN**

  * `device-id`
  * `compatible`
  * `vendor-id`

* **XHCI**

  * `device-id`
  * `device_type: UHCI`
  * `device_type: OHCI`

device_type: EHCI

* `device-id`
* `AAPL,current-available`
* `AAPL,current-extra`
* `AAPL,current-available`
* `AAPL,current-extra`
* `AAPL,current-in-sleep`
* `built-in`

device_type: XHCI

* `device-id`
* `AAPL,current-available`
* `AAPL,current-extra`
* `AAPL,current-available`
* `AAPL,current-in-sleep`
* `built-in`

**ForceHPET**：

* `UEFI -> Quirks -> ActivateHpetSupport`

# 禁用驱动（Disable Drivers）

只要不把你的驱动加入 `UEFI -> Drivers` 即可；另一种做法是在 config.plist 中该驱动前面加上 `#`，OpenCore 会跳过它。

# Gui

# 显卡（Graphics）

* 注意：PciRoot... 应替换为实际路径

**InjectIntel**：

* [GMA 修补](https://dortania.github.io/OpenCore-Post-Install/gpu-patching/)

**InjectAti**：

* `DeviceProperties -> Add -> PciRoot... -> device-id`
  * 例如：R9 390X 使用 `<B0670000>`
* `DeviceProperties -> Add -> PciRoot... -> @0,connector-type`
  * 根据你的接口数量，可能还需要添加更多连接器（例如 @1,connector-type、@2,connector-type）。连接器类型列表见下：

```
LVDS                    <02 00 00 00>
DVI (Dual Link)         <04 00 00 00>
DVI (Single Link)       <00 02 00 00>
VGA                     <10 00 00 00>
S-Video                 <80 00 00 00>
DP                      <00 04 00 00>
HDMI                    <00 08 00 00>
DUMMY                   <01 00 00 00>
```

**InjectNVIDIA**：

* [NVIDIA 修补](https://dortania.github.io/OpenCore-Post-Install/gpu-patching/)

**FakeIntel**：

* `DeviceProperties -> Add -> PciRoot(0x0)/Pci(0x2,0x0) -> device-id`
  * 例如：HD 4000 使用 `66010003`
* `DeviceProperties -> Add -> PciRoot(0x0)/Pci(0x2,0x0) -> vendor-id -> <86800000>`

**FakeAti**：

* `DeviceProperties -> Add -> PciRoot... -> device-id`
  * 例如：R9 390X 使用 `<B0670000>`
* `DeviceProperties -> Add -> PciRoot... -> ATY,DeviceID`
  * 例如：R9 390X 使用 `<B067>`
* `DeviceProperties -> Add -> PciRoot... -> @0,compatible`
  * 例如：HD 6970M 使用 `ATY,Elodea`
* `DeviceProperties -> Add -> PciRoot... -> vendor-id-> <02100000>`
* `DeviceProperties -> Add -> PciRoot... -> ATY,VendorID -> <0210>`

**注意**：关于如何制作 GPU 伪装的 SSDT，请看这里——在尝试伪造 GPU 时，通过 OpenCore 的 DeviceProperties 注入有时会失败：[重命名 GPU](https://dortania.github.io/Getting-Started-With-ACPI/Universal/spoof.html)
其他类似 InjectAti 的情况，请参见 WhateverGreen 文档中的 [Sample.dsl](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/Sample.dsl)

**自定义 EDID（Custom EDID）**

* [WhateverGreen 的 EDID 文档](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md#edid)

**Dual Link**：

* `DeviceProperties -> Add -> PciRoot... -> AAPL00,DualLink`
  * 1 -> `<01000000>`
  * 0 -> `<00000000>`

**NVCAP**

* [NVIDIA 修补](https://dortania.github.io/OpenCore-Post-Install/gpu-patching/)

**display-cfg**：

* `DeviceProperties -> Add -> PciRoot... -> @0,display-cfg`
* 相关内容见 fassl 的帖子：[NVIDIA 注入](https://www.insanelymac.com/forum/topic/215236-nvidia-injection/)

**LoadVBios**：

* 关于自定义 VBIOS 注入的更多信息，见 [sample.dsl](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/Sample.dsl)

**PatchVBios**：参见 LoadVBIOS

**NVIDIAGeneric**：

* `DeviceProperties -> Add -> PciRoot... -> model | string | Add the GPU name`

**NVIDIASingle**：参见[屏蔽不受支持的 GPU](https://dortania.github.io/OpenCore-Post-Install/)

**NVIDIANoEFI**：

* `DeviceProperties -> Add -> PciRoot... -> NVDA,noEFI | Boolean | True`
* 更多信息见 FredWst 的评论：[GT 640 花屏](https://www.insanelymac.com/forum/topic/306156-clover-problems-and-solutions/?do=findComment&comment=2443062)

**ig-platform-id**：

* `DeviceProperties -> Add -> PciRoot(0x0)/Pci(0x2,0x0) -> APPL,ig-platform-id`

**BootDisplay**：

* `DeviceProperties -> Add -> PciRoot... ->  @0,AAPL,boot-display`

**RadeonDeInit**：

大多数情况下建议使用 WhateverGreen，它会自动处理这一点。如果使用了 WhateverGreen，就不再需要这个 SSDT。

* [Radeon-DeInit-SSDT](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/Radeon-DeInit-SSDT.dsl)
  * 请注意这是针对 GFX0 的，请根据你的系统进行调整

# 内核与 Kext 补丁（Kernel and Kext Patches）

**KernelPm**：

* `Kernel -> Quirks -> AppleXcpmCfgLock -> YES`
* 注意，如果 MSR E2 被锁定，Clover 即使不设置也会自动应用该补丁，所以即使 Clover 没有设置，你可能实际上仍需要 AppleXcpmCfgLock

**AppleIntelCPUPM**：

* `Kernel -> Quirks -> AppleCpuPmCfgLock -> YES`

**DellSMBIOSPatch**：

这是面向运行 APTIO V 的戴尔系统的一个特殊 quirk

* `Kernel -> Quirks -> CustomSMBIOSGuid -> YES`
* `PlatformInfo -> UpdateSMBIOSMode -> Custom`

**KextsToPatch**：

* `Kernel -> Patch`
* 常见补丁的转换请参见[常见的内核与 Kext 补丁转换](../clover-conversion/clover-patch.md)

**KernelToPatch**：

* `Kernel -> Patch`
* 常见补丁的转换请参见[常见的内核与 Kext 补丁转换](../clover-conversion/clover-patch.md)

**ForceKextsToLoad**：

* `Kernel -> Force`

**Kernel LAPIC**：

* `Kernel -> Quirks -> LapicKernelPanic -> YES`

**KernelXCPM**：

* `Kernel -> Quirks -> AppleXcpmExtraMsrs -> YES`

如需详尽的补丁列表，请对照 [OpenCore 的 `CommonPatches.c`](https://github.com/acidanthera/OpenCorePkg/blob/master/Library/OcAppleKernelLib/CommonPatches.c) 与 [Clover 的 kernel_patcher.c](https://github.com/CloverHackyColor/CloverBootloader/blob/master/rEFIt_UEFI/Platform/kernel_patcher.cpp)。有些补丁并没有被移植过来，如果你遇到问题，这里就是需要检查的部分。例如把 Clover 的 [`KernelIvyBridgeXCPM()`](https://github.com/CloverHackyColor/CloverBootloader/tree/1a02f530db91fdfa6880295b6a8b3f096c29e7cc/rEFIt_UEFI/Platform/kernel_patcher.cpp#L1617-L1719) 转换到 OpenCore：

```
Base: _xcpm_bootstrap
Comment: _xcpm_bootstrap (Ivy Bridge) 10.15
Count: 1
Enabled: YES
Find: 8D43C43C22
Identifier: kernel
Limit: 0
Mask: FFFF00FFFF
MinKernel: 19.
MaxKernel: 19.99.99
Replace: 8D43C63C22
ReplaceMask: 0000FF0000
Skip: 0
```

[来源](https://github.com/khronokernel/OpenCore-Vanilla-Desktop-Guide/issues/32)

对于 Celeron 之类的低端 Haswell 及更新平台 CPU，推荐补丁请参见这里：[Bugtracker Issues 365](https://github.com/acidanthera/bugtracker/issues/365)

**USB 端口数量限制补丁（USB Port Limit Patches）**：

* `Kernel -> Quirks -> XhciPortLimit -> YES`

**外置磁盘图标补丁（External Icons Patch）**：

* `Kernel -> Quirks -> ExternalDiskIcons -> YES`
* 用于内部磁盘在 macOS 中被识别为外置磁盘的情况

**AppleRTC**

AppleRTC 的问题，修复起来相当简单：

* config.plist -> Kernel -> Quirks -> DisableRtcChecksum -> true

在某些版本的 macOS（例如 Catalina）中，boot.efi 可能会写入 RTC。为了防止这种情况，还需要添加以下内容：

* config.plist -> NVRAM -> Add -> 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102:rtc-blacklist  = `<58 59>`

**注意**：如果你仍然有问题，就需要使用 [RTCMemoryFixup](https://github.com/acidanthera/RTCMemoryFixup/releases) 并排除相应范围。更多信息见[这里](https://github.com/acidanthera/bugtracker/issues/788#issuecomment-604608329)，完整指南见[这里](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html)。

**FakeCPUID**：

* `Kernel -> Emulate`：
  * `Cpuid1Mask`: `<Clover_FCPUID_Extended_to_4_bytes_Swapped_Bytes> | 00 00 00 00 | 00 00 00 00 | 00 00 00 00`
    * 例如（`0x0306A9`）：`A9060300 00000000 00000000 00000000`
  * `Cpuid1Data`（如果需要与更长的值交换，请把 `00` 换成 `FF`）
    * 例如：`FFFFFFFF 00000000 00000000 00000000`

注意：查找 Intel 的 CPUID 可能比直接看 Intel ARK 稍微麻烦一些，最简单的方法是通过微软的 [Intel 微码更新说明](https://support.microsoft.com/en-ca/help/4093836/summary-of-intel-microcode-updates)

# Rt 变量（Rt Variables）

**ROM**：

* `UseMacAddr0` 没有直接对应的项，因为你需要提供硬件的 ROM，可在 `System Preferences -> Network -> Advanced -> Hardware`（系统偏好设置 -> 网络 -> 高级 -> 硬件）中查看
* 同时请确认在运行 OpenCore 时你的 En0 仍然是内置（built-in）的；如果没有 `built-in` 属性，iMessage 和 iCloud 可能会失效。

**MLB**：

* `PlatformInfo -> Generic -> MLB`

**BooterConfig**：

* `UEFI -> Quirks -> UIScale | Integer |`
  * `1` —> 1 倍缩放，对应普通显示器。
  * `2` —> 2 倍缩放，对应 HiDPI 显示器。
  * `-1` —> 保持当前变量不变。
  * `0` —> 根据当前分辨率自动选择缩放比例。

**CsrActiveConfig**：

* `NVRAM -> Add -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> csr-active-config`：

  * 0x0: `00000000`
  * 0x3: `03000000`
  * 0x67: `67000000`
  * 0x3E7: `E7030000`

# SMBIOS

**机型名称（Product Name）**：

* `PlatformInfo -> Generic -> SystemProductName`

**序列号（Serial Number）**：

* `PlatformInfo -> Generic -> SystemSerialNumber`

**主板序列号（Board Serial Number）**：

* `PlatformInfo -> Generic -> MLB`

**SmUUID**：

* `PlatformInfo -> Generic -> SystemUUID`

**内存（Memory）**：

* `PlatformInfo -> CustomMemory -> True`
* `PlatformInfo -> Memory`
  * 更多信息见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf)

**Slots AAPL 注入（Slots AAPL Injection）**：

* `DeviceProperties -> Add -> PciRoot... -> APPL,slot-name | string | Add slot`

# 系统参数（System Parameters）

**CustomUUID**：

* 已被严重废弃，即使在 Clover 上也不推荐，OpenCore 中没有对应项
* 原因详见：[OpenCore 的硬件 UUID 注入 #711](https://github.com/acidanthera/bugtracker/issues/711)

**InjectSystemID**：

* 同样是遗留项，它用于复制 Chameleon 用户的 UUID

**BacklightLevel**：

* 在 NVRAM 中设置的属性
* `NVRAM -> Add -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> backlight-level | Data | <Insert value>`
  * 0x0101 -> `<0101>`

**InjectKexts**：

* 没有对应项，但你实在没有理由继续把 FakeSMC 留在 macOS 系统里

**NoCaches**：

* 在 Clover 上这也只支持到 10.7，而 OpenCore 要求操作系统支持 prelinked（10.7），因此不可能有对应项

**ExposeSysVariables**：

* 只需把你的 SMBIOS 属性填在 `PlatformInfo` 下即可
* 说实话这是个令人困惑的 quirk，AppleLife 上较新版本的 Clover 文档里甚至都没提到它

**NVIDIAWeb**：

* 它的作用是在每次启动时执行 ```sudo nvram nvda_drv=1```。要获得类似效果，可以在以下路径设置：
* `NVRAM -> Add -> 7C436110-AB2A-4BBB-A880-FE41995C9F82 -> nvda_drv: <31>`

# 状态（Status）

**本节已完成 100%**：

* 启动界面（Boot Graphics）
* 禁用驱动（Disable Drivers）
* KernelAndKextPatches
* RTVariables
* SMBIOS
* SystemParameters

**本节基本完成**：

* Acpi
* Boot
* CPU
* Device

**本节缺失**：

* GUI
