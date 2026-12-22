# macOS 26: Tahoe

## 目录

[[toc]]

## 前提条件

### 模拟音频

AppleHDA.kext 在 macOS 26 中已不再存在，导致 AppleALC 无法工作。这意味着通过 Realtek、Conexant 及类似声卡芯片输出的模拟声音，将无法从内置扬声器和耳机插孔发出。

如果你之前使用的是数字音频源（如 HDMI、DP 或 USB 适配器），它们将继续正常工作，无需对你的配置做任何改动。

要让模拟音频重新工作，需要注入依赖降低 SIP 限制的 kext。可以修改根卷以重新注入 AppleHDA，但这与在黑苹果上使用 OCLP 时的注意事项相同。你也可以使用 [VoodooHDA](https://github.com/CloverHackyColor/VoodooHDA/releases)，不过与 AppleHDA 相比，其音频质量可能会有所下降。

#### 安装 VoodooHDA

在 config.plist 中将 `csr-active-config` 设为 `03000000`。然后，在终端中使用 `cp -R` 将 VoodooHDA.kext 复制到 `/Library/Extensions`，将 VoodooHDA.prefpane 复制到 `$HOME/Library/PreferencePanes`。确保在“系统设置”<“安全”中允许加载 VoodooHDA。

### 支持的 SMBIOS

* MacBook Pro 16-inch (2019)
* Mac Pro (2019)
* MacBook Pro 13-inch, Four Thunderbolt 3 Ports (2020)
* iMac (2020)

[点击此处](./smbios-support.md) 了解支持哪些 SMBIOS 机型的更多详情，以便为你的机器挑选最合适的机型。

### Broadcom WiFi

由于自 macOS Sonoma 起已移除对 Broadcom 的支持，之前需要根补丁（root patch）才能恢复。不过，[AppleBCMWLANCompanion](https://github.com/0xFireWolf/AppleBCMWLANCompanion) 无需根补丁即可恢复对 macOS 15 和 26 的支持。它尚未完全稳定，功能也未完全齐备，请自行斟酌使用。支持讨论帖见[此处](https://www.insanelymac.com/forum/topic/361710-broadcom-fullmac-wi-fi-support-on-macos-sonoma-sequoia-and-tahoe-without-root-patches/)。

请注意，使用此 kext 必须启用 VT-d，因此 AMD 机器无法使用此 kext。

### Intel 蓝牙

在 macOS 26 上，使用启动参数 `-ibtcompatbeta` 即可使用 Intel 蓝牙。

### OTA 更新

在 macOS 14.4 及更高版本上，OTA 更新只能通过配合使用 [RestrictEvents](https://github.com/acidanthera/RestrictEvents/releases) 与启动参数 `revpatch=sbvmm` 来实现。此外，config.plist 中的 `SecureBootModel` 必须设为 `Disabled`。如果你想保持安全启动启用，请将 [iBridged](https://github.com/Carnations-Botanica/iBridged) 添加到你的 kext 中。

### WhateverGreen

WhateverGreen 在 macOS 26 上存在 AMD 接口（connector）修补问题。如果你遇到与 WhateverGreen 或 AMD GPU kext 相关的内核崩溃，很可能就是这个原因。由于目前尚无可行的解决办法，你唯一的选择是完全移除 WhateverGreen.kext。如果你启动需要 `agdpmod=pikera`，请手动将此[补丁](https://pikeralpha.wordpress.com/2015/11/23/patching-applegraphicsdevicepolicy-kext/)应用到你的配置中。注意，像这样的 kext 补丁需要放在 config.plist 的 `Kernel -> Patch` 下。
