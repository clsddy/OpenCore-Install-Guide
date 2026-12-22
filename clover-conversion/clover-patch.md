---
search: false
---

# 转换常见的内核与 kext 补丁

## 手动转换补丁

将内核/kext 补丁转换为 OpenCore 版本时，需要记住以下几点

* `InfoPlistPatch` 没有对应的同功能选项
* `MatchOS` 被 `MinKernel` 和 `MaxKernel` 取代
* 内核补丁和 kext 补丁都放在 `Kernel -> Patch` 下，通过 `Identifier` 指定你要修补的是内核还是某个具体的 kext

现在来看这个例子：

**KernelToPatch**：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| Comment | String | cpuid_set_cpufamily - force CPUFAMILY_INTEL_PENRYN |
| Disabled | Boolean | False |
| MatchBuild | String | 18G95,18G103 |
| MatchOS | String | 10.14.6 |
| Find | Data | `31db803d4869980006755c` |
| Replace | Data | `bbbc4fea78e95d00000090` |

要转换这个补丁，请看下面：

* `Comment`：Clover 和 OpenCore 都有
* `Disabled`：OpenCore 改用 `Enabled`
* `MatchBuild`：OpenCore 使用 `MinKernel` 和 `MaxKernel`，详见下文
* `MatchOS`：OpenCore 使用 `MinKernel` 和 `MaxKernel`，详见下文
* `Find`：Clover 和 OpenCore 都有
* `Replace`：Clover 和 OpenCore 都有
* `MaskFind`：OpenCore 改用 `Mask`
* `MaskReplace`：Clover 和 OpenCore 都有

因此上面的补丁会变成：

**Kernel -> Patch**：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| Comment | String | cpuid_set_cpufamily - force CPUFAMILY_INTEL_PENRYN |
| Enabled | Boolean | True |
| MinKernel | String | 18.7.0 |
| MaxKernel | String | 18.7.0 |
| Find | Data | `31db803d4869980006755c` |
| Replace | Data | `bbbc4fea78e95d00000090` |
| Identifier | String | kernel |
| Limit | Number | 0 |
| Count | Number | 0 |
| Skip | Number | 0 |
| Mask | Data | |
| ReplaceMask | Data | |

关于 MinKernel 和 MaxKernel，可以参考下面的资料：18G95 的内核版本是 `18.7.0`，18G103 的内核版本也是 `18.7.0`（两者是同一个内核）：

* [macOS Mojave：版本发布历史（Release history）](https://en.wikipedia.org/wiki/MacOS_Mojave#Release_history)

关于 Identifier，你要么填 `kernel`，要么填你想修补的 kext（例如 `com.apple.iokit.IOGraphicsFamily`）

关于 Limit、Count 和 Skip，它们都设为 `0`，这样会应用到所有实例。`Mask` 和 `ReplaceMask` 可以留空，因为 Clover 不支持掩码（直到最近才支持，但这里不涉及）。

## OpenCore 及其生态中已内置的常见补丁

这一小节列出一些已经被 OpenCore 或其他 kext 吸收的常见内核与 kext 补丁。这个列表并不完整，如果你发现遗漏的，可以通过新建 [issue](https://github.com/khronokernel/OpenCore-Vanilla-Desktop-Guide/issues) 提出。非常感谢任何帮助

### 内核补丁

OpenCore 支持的完整补丁列表请见 [/Library/OcAppleKernelLib/CommonPatches.c](https://github.com/acidanthera/OpenCorePkg/blob/master/Library/OcAppleKernelLib/CommonPatches.c)

**通用补丁**：

* `MSR 0xE2 _xcpm_idle instant reboot` (c) Pike R. Alpha
  * `Kernel -> Quirks -> AppleXcpmCfgLock`

**HEDT 专用补丁**：

以下所有补丁都包含在 `Kernel -> Quirk -> AppleXcpmExtraMsrs` 中

* `_xcpm_bootstrap` © Pike R. Alpha
* `xcpm_pkg_scope_msrs` © Pike R. Alpha
* `_xcpm_SMT_scope_msrs` 1 © Pike R. Alpha
* `_xcpm_SMT_scope_msrs` #2 (c) Pike R. Alpha
* `_xcpm_core_scope_msrs` © Pike R. Alpha
* `_xcpm_ performance_patch` © Pike R. Alpha
* xcpm MSR Patch 1 and 2 @Pike R. Alpha
* `/0x82D390/MSR_PP0_POLICY 0x63a xcpm support` patch 1 and 2 Pike R. Alpha

### Kext 补丁

* `Disable Panic Kext logging`
  * `Kernel -> Quirks -> PanicNoKextDump`
* AppleAHCIPort External Icon Patch1
  * `Kernel -> Quirks -> ExternalDiskIcons`
* SSD Trim Enabler
  * `Kernel -> Quirks -> ThirdPartyDrives`
* USB Port Limit Patches
  * `Kernel -> Quirks -> XhciPortLimit`
* FredWst DP/HDMI patch
  * [AppleALC](https://github.com/acidanthera/AppleALC/releases) + [WhateverGreen](https://github.com/acidanthera/whatevergreen/releases)
* IOPCIFamily Patch
  * `Kernel -> Quirks -> IncreasePciBarSize`
* Disable board-ID check
  * [WhateverGreen](https://github.com/acidanthera/whatevergreen/releases)
* AppleHDA Patch
  * [AppleALC](https://github.com/acidanthera/AppleALC/releases)
* IONVMe Patches
  * 在 High Sierra 及更新版本上已不再需要
  * 如需 Mojave 及更新版本的电源管理功能：[NVMeFix](https://github.com/acidanthera/NVMeFix/releases)
