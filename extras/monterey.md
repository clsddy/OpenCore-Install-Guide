---
search: false
---

# macOS 12: Monterey

**提醒：Dortania 以及本指南中提到的任何工具，均不对因本指南而导致的任何损坏、数据丢失或其他不良后果负责，包括由拼写错误造成的后果。作为最终用户的你必须明白，这是在不受支持的机器上运行测试版软件，请不要纠缠开发者要求修复。除拼写错误和/或错误之外，Dortania 不会受理关于这份迷你指南的问题。**
**本指南默认你具备黑苹果的基础知识。如果你不熟悉，我们强烈建议你等到有更简单、更直接的解决方案时再尝试。**

## 目录

[[toc]]

## 先决条件

### 支持的 SMBIOS

Monterey 中已移除的 SMBIOS：

* iMac15,x 及更早机型
* Macmini6,x 及更早机型
* MacBook8,1 及更早机型
* MacBookAir6,x 及更早机型
* MacBookPro11,3 及更早机型
  * MacBookPro11,4 和 11,5 仍然受支持

如果你的 SMBIOS 在 Big Sur 中受支持，并且不在上面的移除列表中，那就没问题！

::: details 支持的 SMBIOS

* iMac16,1 及更新机型
* MacPro6,1 及更新机型
* iMacPro1,1 及更新机型
* Macmini7,1 及更新机型
* MacBook9,1 及更新机型
* MacBookAir7,1 及更新机型
* MacBookPro11,4 及更新机型

[点击这里](./smbios-support.md)查看受支持 SMBIOS 的完整列表。

:::

对于使用 Haswell 或 Ivy Bridge 的用户，以下是一些简单的转换建议：

* 带有 dGPU 的 Ivy Bridge 台式机应使用 MacPro6,1
* 带有 dGPU 的 Haswell 台式机应使用 iMac17,1
* 仅有 iGPU 的 Haswell 台式机应使用 iMac16,2
* Haswell 笔记本应使用 MacBookPro11,4 或 MacBookPro11,5

### 支持的硬件

移除的 GPU 硬件：

* Ivy Bridge（HD 4000 和 HD 2500）
* NVIDIA Kepler（GTX 6xx/7xx 显卡）
* 你可以使用 [OpenCore-Legacy-Patcher](https://github.com/dortania/OpenCore-Legacy-Patcher/) 恢复支持
  * 不提供对使用 OCLP 的黑苹果的支持！
  * 你将无法获取非完整更新（1-3GB 的小更新）
  * 需要禁用 SIP、Apple Secure Boot 和 AMFI。

Monterey 仍然支持 Haswell 核显

* Macmini7,1 使用的就是这些驱动

### AMD 补丁

使用 AMD CPU 的用户，请确保为 Monterey 更新你的[内核补丁](https://github.com/AMD-OSX/AMD_Vanilla)。
别忘了同时根据 CPU 的核心数更新补丁。
需要编辑的补丁名称都是 `algrey - Force cpuid_cores_per_package`，你只需要修改 `Replace` 的值。应当把：

* `B8000000 0000` => `B8 <core count> 0000 0000`
* `BA000000 0000` => `BA <core count> 0000 0000`
* `BA000000 0090` => `BA <core count> 0000 0090`

其中 `<core count>` 需替换为你 CPU 物理核心数的十六进制表示。例如，8 核的 5800X 对应的新 Replace 值为：

* `B8 08 0000 0000`
* `BA 08 0000 0000`
* `BA 08 0000 0090`

::: details 核心数 => 十六进制对照表

| 核心数 | 十六进制 |
| :--------- | :---------- |
| 4 核 | `04` |
| 6 核 | `06` |
| 8 核 | `08` |
| 12 核 | `0C` |
| 16 核 | `10` |
| 24 核 | `18` |
| 32 核 | `20` |
| 64 核 | `40` |

:::

### 蓝牙

::: warning

请注意并非所有网卡都已被修复，蓝牙支持仍在开发中。

如果你的网卡不能用，请不要惊讶，并请耐心等待！

:::

在 Monterey 中，Apple 完全重写了蓝牙协议栈。截至目前，许多蓝牙设备无法使用（旧的 Broadcom 和 Intel）。由于这次重写，注入器 kext 会破坏 Monterey 中的蓝牙支持，不过固件上传 kext 仍然是必需的。请确保你：

* 禁用注入器 kext
  * Intel 网卡使用 IntelBluetoothInjector.kext
  * Broadcom 网卡使用 BrcmBluetoothInjector.kext
  * 如果你仍然需要引导 Big Sur 或更早版本，可以改为在 config.plist 中将注入器 kext 的 `MaxKernel` 字段设为 `20.99.9`。
* 保留固件上传 kext
  * Intel 使用 IntelBluetoothFirmware.kext
  * Broadcom 使用 BrcmPatchRAM2/3.kext + BrcmFirmwareData.kext
* 添加 [BlueToolFixup](https://github.com/acidanthera/BrcmPatchRAM/releases)
  * 所有非原生蓝牙设备都需要（包括 Intel）
  * 如果你仍然需要引导 Big Sur 或更早版本，可以把 `MinKernel` 字段设为 `21.00.0`，以防止 BlueToolFixup 在旧系统上加载。

更多详情请参见以下 issue：

* [BlueToolFixup PR](https://github.com/acidanthera/BrcmPatchRAM/pull/12)
* [Monterey Beta 5+ issues](https://github.com/acidanthera/bugtracker/issues/1821)

<a id="ethernet"></a>

### 以太网

Intel I211 芯片组（常见于某些 AMD 主板，例如 B450）不再能配合 SmallTreeIntel82576 kext 工作（网络状态会一直停留在 `Cable Unplugged`，即“网线未插入”）。

[AppleIGB](https://github.com/donatengit/AppleIGB/releases) 已确认在 I211 @ B450 上可用，但其他主板上的网卡可能仍会遇到问题（如有问题请[反馈](https://github.com/donatengit/AppleIGB/issues)）

更多详情请参见以下 issue：

* [Kext no longer working with MacOS 12.0](https://github.com/khronokernel/SmallTree-I211-AT-patch/issues/3)

启用 Intel I225-V 以太网控制器的 boot-arg 自 macOS Monterey 12.3 起已发生变化。请使用 `e1000=0` 而不是 `dk.e1000=0`。

### OTA 更新

从 Monterey 开始，未启用安全启动的 T2 Mac 将无法收到更新，并且如果你的 SecureBootModel 与机器不匹配（例如非 T2 的 SMBIOS 使用 j137，或 iMacPro1,1 使用 j160），更新也无法正常安装。使用 T2 SMBIOS 的黑苹果**必须**使用 OpenCore 0.7.4+，并将 SecureBootModel 设为 `Default`。如果你的 SMBIOS 没有 T2 芯片，那么 `Default` 或 `Disabled` 都可以。更多信息请参考 [Apple 安全启动页面](https://dortania.github.io/OpenCore-Post-Install/universal/security/applesecureboot.html)。

::: tip T2 SMBIOS 列表

| SMBIOS                                              | 最低 macOS 版本 |
| :---                                                | :---                  |
| iMacPro1,1（2017 年 12 月）                          | 10.13.2 (17C2111)     |
| MacBookPro15,1（2018 年 7 月）                          | 10.13.6 (17G2112)     |
| MacBookPro15,2（2018 年 7 月）                          | 10.13.6 (17G2112)     |
| Macmini8,1（2018 年 10 月）                           | 10.14 (18A2063)       |
| MacBookAir8,1（2018 年 10 月）                        | 10.14.1 (18B2084)     |
| MacBookPro15,3（2019 年 5 月）                           | 10.14.5 (18F132)      |
| MacBookPro15,4（2019 年 7 月）                          | 10.14.5 (18F2058)     |
| MacBookAir8,2（2019 年 7 月）                          | 10.14.5 (18F2058)     |
| MacBookPro16,1（2019 年 11 月）                      | 10.15.1 (19B2093)     |
| MacPro7,1（2019 年 12 月）                           | 10.15.1 (19B88)       |
| MacBookAir9,1（2020 年 3 月）                          | 10.15.3 (19D2064)     |
| MacBookPro16,2（2020 年 5 月）                           | 10.15.4 (19E2269)     |
| MacBookPro16,3（2020 年 5 月）                           | 10.15.4 (19E2265)     |
| MacBookPro16,4（2020 年 6 月）                           | 10.15.5 (19F96)       |
| iMac20,1（2020 年 8 月）                              | 10.15.6 (19G2005)     |
| iMac20,2（2020 年 8 月）                              | 10.15.6 (19G2005)     |

:::

注意：你不需要 RestrictEvents 提供的 `-revsbvmm` 启动参数。请使用 OpenCore 0.7.4 或更新版本。

### 故障排查

#### 没有更新

请确保 SIP 已启用。SIP 中有两个位尤其会引起问题：

* CSR_ALLOW_APPLE_INTERNAL（位 4 = 0x10）
  * 会导致更新根本不出现
* CSR_ALLOW_UNAUTHENTICATED_ROOT（位 11 = 0x800）
  * 会导致增量 OTA 更新无法进行

如果你仍然希望保持 SIP 禁用，可以使用：

* 在恢复模式下运行 `csrutil disable --no-internal`
* 使用不包含上述两个标志的 SIP 值

启用 SIP 的方法：

* 在 config.plist 中将 `csr-active-config` 设为 `<00 00 00 00>`
* 在恢复模式下运行 `csrutil clear`
  * 或者把 `csr-active-config` 添加到 NVRAM->Delete，或者重置 NVRAM
