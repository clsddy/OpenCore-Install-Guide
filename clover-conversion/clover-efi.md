---
search: false
---

# Clover 的 kext 与固件驱动转换(.kext, .efi)

最需要注意的是，你必须在 config.plist 中指定你的 kext 和固件驱动，否则它们不会加载。目前 Clover 支持的所有 kext 都能在 OpenCore 上使用，不过其中许多已被弃用，更好的替代版本已集成到 OpenCore 中。固件驱动则略有不同，因为它们确实有可能导致无法启动。

* [kext](#kexts)
* [固件驱动](#firmware-drivers)

<a id="kexts"></a>

## kext

绝大部分 kext 在 OpenCore 中都受支持。不过有几个已经集成：

**已集成的 kext：**

* NullCPUPowerManagement.kext
  * 已集成到 `Kernel -> Emulate` 下的 `DummyPowerManagement`
* BT4LEContinuityFixup.kext
  * 已集成到 `Kernel -> Quirks` 下的 `ExtendBTFeatureFlags`

<a id="firmware-drivers"></a>

## 固件驱动

**受支持的驱动：**

* AudioDxe.efi（请确保它来自 [OpenCorePkg](https://github.com/acidanthera/OpenCorePkg)，而**不是** Goldfish64 或 Clover 的仓库）
* CsmVideoDxe.efi（注意可能更推荐使用 [BiosVideo.efi](https://github.com/acidanthera/DuetPkg)）
* EnhancedFatDxe.efi
* ExFatDxeLegacy.efi
* ExFatDxe.efi
* GrubEXFAT.efi
* GrubISO9660.efi
* GrubNTFS.efi
* GrubUDF.efi
* HiiDatabase.efi
* HfsPlus.efi
* HfsPlusLegacy.efi
* NTFS.efi
* NvmExpressDxe.efi
* OpenRuntime.efi
* OpenUsbKbDxe.efi
* OsxFatBinaryDrv.efi
* Ps2MouseDxe.efi
* TbtForcePower.efi
* UsbMouseDxe.efi
* VBoxExt2.efi
* VBoxExt4.efi
* VBoxHfs.efi
* VBoxIso9600.efi
* XhciDxe.efi

**由 OpenCore 提供/合并、因此不再需要的驱动：**

* APFS.efi
* ApfsDriverLoader.efi
* AppleEvent.efi
* AppleGenericInput.efi
* AppleImageCodec.efi
* AppleKeyMapAggregator.efi
* AppleUiSupport.efi
* AppleUITheme.efi
* AptioInputFix.efi
* AptioMemoryFix.efi
* AudioDxe.efi（嗯，算是吧，请查看 [OpenCorePkg](https://github.com/acidanthera/OpenCorePkg) 附带的 AudioDxe）
* BootChimeDxe.efi
* DataHubDxe.efi
* EmuVariableUEFI.efi
* EnglishDxe.efi
* FirmwareVolume.efi
* HashServiceFix.efi
* SMCHelper.efi
* OcQuirks.efi
* VirtualSMC.efi

**明确不受支持的驱动：**

* AppleUsbKbDxe.efi（已由 OpenUsbKbDxe.efi 取代）
* FSInject.efi
* FwRuntimeServices.efi（已由 OpenRuntime.efi 取代）
* osxaptiofix2drv-free2000.efi
* osxaptiofix2drv.efi
* osxaptiofix3drv.efi
* osxaptiofixdrv.efi
* OsxFatBinaryDrv.efi
* OsxLowMemFixDrv.efi
* UsbKbDxe.efi（已由 OpenUsbKbDxe.efi 取代）

### AptioMemoryFix 说明

在我们真正开始转换 Clover 配置之前，必须先谈谈从 AptioMemoryFix 的迁移。需要注意的关键点是：它已经内置于 OpenCore 中，OpenRuntime 是其扩展；这意味着 AptioMemoryFix 的功能已包含在内，而且还有更多设置可供选择。请参阅 OpenCore 指南中针对具体硬件的章节，了解你的系统可能需要哪些 Booter 设置（像 X99 和 X299 这样的 HEDT 平台应参考最接近的 CPU，例如 Skylake-X 应参考 Skylake 指南，并且**务必阅读注释**，因为其中提到了针对你系统的具体说明）。
