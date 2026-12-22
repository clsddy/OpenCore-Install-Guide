# macOS 13: Ventura

## 目录

[[toc]]

## 前提条件

<a id="dropped-cpu-support"></a>

### 已移除的 CPU 支持

macOS Ventura 移除了对 Haswell 之前 CPU 的支持。现在大部分用户空间都要求支持 AVX2，同时 AMD Polaris GPU 驱动以及部分 kext 中的一些 AVX2 指令实例也依赖它。虽然这些 kext 可以被[打补丁](https://forums.macrumors.com/threads/monterand-probably-the-start-of-an-ongoing-saga.2320479/post-31125212)或[降级](https://github.com/dortania/OpenCore-Legacy-Patcher/blob/92ff4244ae78de715977d9f8d054cdf9bdce4011/payloads/Kexts/Misc/NoAVXFSCompressionTypeZlib-AVXpel-v12.6.zip)，但 Polaris GPU 驱动和大部分用户空间对 AVX2 的依赖过重，无法通过打补丁解决。

Apple 在 Ventura 中保留了一个不使用 AVX2 指令的 dyld 缓存，用于在 Apple Silicon 机器上支持 Rosetta，但这个缓存默认不会被安装。你可以使用 [CryptexFixup](https://github.com/acidanthera/CryptexFixup) 强制安装该 dyld 缓存，但是：

* 如果 Apple 未来为 Rosetta 添加了 AVX2 支持，可能会随时移除这个缓存
* 增量更新（1-3GB 的小更新）将不再可用，你必须安装完整更新（12GB），因为在 Apple Silicon 机器上增量更新只包含非 AVX2 缓存
* 在不支持 AVX2 的机器上，Polaris GPU 仍然不受支持

由于存在这些限制，Dortania 指南将不再支持在 Ventura 及更高版本上使用 Haswell 之前的 CPU。这些 CPU 对应的页面将继续针对 Monterey 更新。

<a id="supported-smbios"></a>

### 支持的 SMBIOS

Ventura 中移除支持的 SMBIOS：

* iMac17,x 及更早机型
* Macmini7,1 及更早机型
* MacBook9,1 及更早机型
* MacBookAir7,x 及更早机型
* MacBookPro13,x 及更早机型
* MacPro6,1 及更早机型

如果你的 SMBIOS 在 Monterey 中受支持且不在上面的列表中，那就可以放心继续了！

::: details 支持的 SMBIOS

* iMac18,x 及更新机型
* MacPro7,1 及更新机型
* iMacPro1,1 及更新机型
* Macmini8,1
* MacBook10,1
* MacBookAir8,1 及更新机型
* MacBookPro14,x 及更新机型

[点击这里](./smbios-support.md)查看受支持 SMBIOS 的完整列表。

:::

对于架构已不再受 Ventura 支持的用户：

* 所有配备独立显卡（dGPU）的台式机都应使用 iMac18,2、MacPro7,1 或 iMacPro1,1。不受支持的 GPU 仍然需要 OCLP，而受支持的 GPU 则不需要。
* 所有配备不受支持核显（iGPU）的台式机都应使用 iMac18,1。
* 所有不受支持的笔记本（Haswell、Broadwell、Skylake）都应使用 MacBookPro14,1。

<a id="supported-hardware"></a>

### 支持的硬件

移除支持的 GPU 硬件：

* Haswell（HD 4200/4400/4600/5000/P4600/P4700、Iris 5100、Iris Pro 5200）
* Broadwell（HD 5300/5500/5600/6000/P5700、Iris 6100、Iris Pro 6200/P6300）
* Skylake（HD 5xx/P5xx、Iris 5xx、Iris Pro 5xx/P5xx）
  * 使用 WhateverGreen v1.6.1 及以上版本，可以将 Skylake 伪装（spoof）成 Kaby Lake
  * 将你的 `device-id` 和 `AAPL,ig-platform-id` 改为最接近的 Kaby Lake 机型的值
  * 如果使用同一份 EFI 启动 Monterey 及更低版本，请在 boot-args 中添加 `-igfxsklaskbl`

* 你可以使用 [OpenCore-Legacy-Patcher](https://github.com/dortania/OpenCore-Legacy-Patcher/) 恢复支持
  * 对使用 OCLP 的黑苹果（Hackintosh）不提供任何支持！
  * 你将无法获得非完整更新（1-3GB 的小更新）
  * 需要禁用 SIP、Apple Secure Boot 和 AMFI。

### AMD 补丁

使用 AMD CPU 的用户，请确保为 Ventura 更新你的[内核补丁](https://github.com/AMD-OSX/AMD_Vanilla)。
别忘了同时按照 CPU 的核心数更新补丁。
需要修改的补丁全部名为 `algrey - Force cpuid_cores_per_package`，你只需要修改 `Replace` 的值。你应当修改：

* `B8000000 0000` => `B8 <core count> 0000 0000`
* `BA000000 0000` => `BA <core count> 0000 0000`
* `BA000000 0090` => `BA <core count> 0000 0090`

其中 `<core count>` 替换为你 CPU 的物理核心数（十六进制）。例如，一颗 8 核的 5800X 的新 Replace 值应为：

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
