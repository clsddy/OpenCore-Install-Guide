# 台式机 Haswell 和 Broadwell

| 支持 | 版本 |
| :--- | :--- |
| 初始 macOS 支持 | OS X 10.8，Mountain Lion |
| 注意 1 | Haswell 的 iGPU 最高只支持到 macOS 12 |

## 起点

制作 config.plist 看起来可能很难，其实并不难。只是需要花点时间，而本指南会告诉你如何配置每一项，不会把你晾在一边。这也意味着，如果你遇到问题，请回头检查你的配置项是否正确。使用 OpenCore 时主要需要注意：

* **所有属性都必须明确写出**，OpenCore 不会回退到任何默认值，所以**除非明确告知，否则不要删除任何小节**。如果指南没有提到某个选项，就保持默认。
* **Sample.plist 不能直接拿来用**，必须根据你的系统进行配置
* **千万不要使用配置器（configurator）**，它们很少会遵循 OpenCore 的配置规范，甚至像 Mackie's 这样的配置器还会塞入 Clover 的属性并损坏 plist！

说完了这些，先快速回顾一下我们需要的工具

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据
* [Sample/config.plist](https://github.com/acidanthera/OpenCorePkg/releases)
  * 获取方法见上一节：[config.plist 设置](../config.plist/README.md)

::: warning

在设置 OpenCore 之前请把这本指南多读几遍，并确保配置正确。请注意，截图并不总是最新的，所以请阅读图片下方的文字；如果文字中没有提到，就保持默认。

:::

## ACPI

![ACPI](../images/config/config-universal/aptio-iv-acpi.png)

### 添加（Add）

::: tip 信息

这里用来为你的系统添加 SSDT，它们对**引导 macOS** 非常重要，有很多用途，例如 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)、[屏蔽不支持的 GPU](../extras/spoof.md) 等等。而对于我们的平台，**这些甚至是启动所必需的**。制作方法见这里：[**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/)

对我们来说，需要用几个 SSDT 来恢复 Clover 原本提供的功能：

| 必需的 SSDT | 说明 |
| :--- | :--- |
| **[SSDT-PLUG](https://dortania.github.io/Getting-Started-With-ACPI/)** | 让 Haswell 及更新平台可以使用原生的 CPU 电源管理，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |
| **[SSDT-EC](https://dortania.github.io/Getting-Started-With-ACPI/)** | 修复嵌入式控制器，详情见 [ACPI 入门指南](https://dortania.github.io/Getting-Started-With-ACPI/)。 |

请注意，你**不应该**把你生成的 `DSDT.aml` 加到这里，它已经在你的固件中了。所以如果存在，请从 `config.plist` 中以及 EFI/OC/ACPI 下删除它的条目。

如果你想深入了解如何转储 DSDT、如何制作这些 SSDT 以及如何编译它们，请参阅 [**ACPI 入门**](https://dortania.github.io/Getting-Started-With-ACPI/) **页面**。编译好的 SSDT 扩展名为 **.aml**（已汇编），需要放到 `EFI/OC/ACPI` 文件夹中，并且**必须**同时在你的 config 的 `ACPI -> Add` 下指定。

:::

### 删除（Delete）

用于阻止某些 ACPI 表加载，对我们来说可以忽略。

### 补丁（Patch）

这个小节允许我们通过 OpenCore 动态修改 ACPI（DSDT、SSDT 等）的部分内容。对我们来说，补丁都由 SSDT 来处理。这是更干净的方案，因为这样可以让我们用 OpenCore 引导 Windows 和其他操作系统

### Quirks

与 ACPI 相关的设置，这里全部保持默认，因为我们用不到这些 Quirks。

## Booter

![Booter](../images/config/config-universal/aptio-iv-booter.png)

这个小节专门用于设置与 boot.efi 打补丁相关的 Quirks，由 OpenRuntime（AptioMemoryFix.efi 的替代品）负责处理

### MmioWhitelist

这个小节允许把通常会被忽略的内存空间透传给 macOS，与 `DevirtualiseMmio` 搭配使用时很有用

### Quirks

::: tip 信息
与 boot.efi 打补丁和固件修复相关的设置，对我们来说保持默认即可
:::
::: details 更多深入信息

* **AvoidRuntimeDefrag**：YES
  * 修复日期、时间、NVRAM、电源控制等 UEFI 运行时服务。
* **EnableSafeModeSlide**：YES
  * 允许在安全模式下使用 slide 变量，不过这个 Quirk 仅适用于 UEFI 平台。
* **EnableWriteUnprotector**：YES
  * 用于移除 CR0 寄存器的写保护。
* **ProvideCustomSlide**：YES
  * 用于计算 Slide 变量。不过是否需要这个 Quirk 取决于调试日志中的 `OCABC: Only N/256 slide values are usable!` 消息。如果日志中出现了 `OCABC: All slides are usable! You can disable ProvideCustomSlide!`，那么你可以禁用 `ProvideCustomSlide`。
* **SetupVirtualMap**：YES
  * 修复 SetVirtualAddresses 对虚拟地址的调用，Gigabyte（技嘉）主板需要它来解决早期内核崩溃（kernel panic）。

:::

## DeviceProperties

![DeviceProperties](../images/config/config.plist/haswell/DeviceProperties.png)

### 添加（Add）

从映射表中设置设备属性。

::: tip PciRoot(0x0)/Pci(0x2,0x0)

这一小节依据 WhateverGreen 的 [Framebuffer 修补指南](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md) 来设置，用于配置重要的 iGPU 属性。

config.plist 里默认没有这一项，所以你需要手动创建。

`AAPL,ig-platform-id` 是 macOS 用来决定 iGPU 驱动如何与我们的系统交互的值，可供选择的两个值如下：

| AAPL,ig-platform-id | 备注 |
| :--- | :--- |
| **`0300220D`** | 用于台式机 Haswell 的 iGPU 负责输出显示时 |
| **`04001204`** | 用于台式机 Haswell 的 iGPU 仅用于计算任务、不输出显示时 |
| **`07002216`** | 用于台式机 Broadwell 的 iGPU 负责输出显示时 |

我还额外加了一段 `device-id` 伪造，以备你的显卡是 macOS 不支持的 HD 4400。

device-id 伪造的设置方式如下：

* `12040000` - 这是 HD 4600 的设备 ID，macOS 支持该型号

我们还添加了另外 3 个属性：`framebuffer-patch-enable`、`framebuffer-stolenmem` 和 `framebuffer-fbmem`。第一个启用通过 WhateverGreen.kext 进行修补，第二个把最小 stolen 显存设为 19MB，第三个把帧缓冲（Framebuffer）显存设为 9MB。这些通常不是必需的，因为可以在 BIOS 中配置（推荐 64MB），但当 BIOS 不提供该选项时就需要它们。

* **注意**：无头帧缓冲（Headless，即由 dGPU 负责输出显示）不需要 `framebuffer-patch-enable`、`framebuffer-stolenmem` 和 `framebuffer-fbmem`

| 键（Key） | 类型（Type） | 值（Value） |
| :--- | :--- | :--- |
| AAPL,ig-platform-id | Data | `0300220D` |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |
| device-id | Data | `12040000` |

（这是没有 dGPU、且 BIOS 中没有 iGPU 显存选项的台式机 HD 4400 的示例）

| 键（Key） | 类型（Type） | 值（Value） |
| :--- | :--- | :--- |
| AAPL,ig-platform-id | Data | `07002216` |
| framebuffer-patch-enable | Data | `01000000` |
| framebuffer-stolenmem | Data | `00003001` |
| framebuffer-fbmem | Data | `00009000` |

（这是台式机 Iris Pro 6200 且 BIOS 中没有 iGPU 显存选项的示例）

:::

::: tip PciRoot(0x0)/Pci(0x1b,0x0)

`layout-id`

* 应用 AppleALC 音频注入，你需要自行查询你的主板使用哪种声卡芯片，并与 AppleALC 的 layout 对应。[AppleALC 支持的编解码器](https://github.com/acidanthera/AppleALC/wiki/Supported-codecs)。
* 你可以直接删除这个属性，因为目前对我们来说它用不上

对我们来说，我们改用启动参数 `alcid=xxx` 来实现这一点。`alcid` 会覆盖所有其他 layout-id。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。

:::

### 删除（Delete）

从映射表中移除设备属性，对我们来说可以忽略

## Kernel

![Kernel](../images/config/config-universal/kernel-legacy-XCPM.png)

### 添加（Add）

这里用来指定要加载哪些 kext、按什么顺序加载，以及每个 kext 面向哪些架构。默认情况下，我们建议保持 ProperTree 处理后的结果；不过对于 32 位 CPU，请看下面的说明：

::: details 更多深入信息

你需要记住的主要是：

* 加载顺序
  * 记住，任何插件都应该在它的依赖项*之后*加载
  * 也就是说，像 Lilu 这样的 kext **必须**排在 VirtualSMC、AppleALC、WhateverGreen 等之前

提醒一下，[ProperTree](https://github.com/corpnewt/ProperTree) 用户可以按 **Cmd/Ctrl + Shift + R**，自动按正确顺序添加所有 kext，无需手动逐个输入。

* **Arch**
  * 该 kext 支持的架构
  * 当前支持的值为 `Any`、`i386`（32 位）和 `x86_64`（64 位）
* **BundlePath**
  * kext 的名称
  * 例如：`Lilu.kext`
* **Enabled**
  * 不言自明，启用或禁用该 kext
* **ExecutablePath**
  * kext 内部实际可执行文件的路径，你可以右键点击并选择 `Show Package Contents`（显示包内容）来查看你的 kext 路径。通常为 `Contents/MacOS/Kext`，但有些 kext 隐藏在 `Plugin` 文件夹下。请注意，仅包含 plist 的 kext 不需要填写此项。
  * 例如：`Contents/MacOS/Lilu`
* **MinKernel**
  * 你的 kext 会被注入的最低内核版本，可能的值见下表
  * 例如 OS X 10.8 对应 `12.00.00`
* **MaxKernel**
  * 你的 kext 会被注入的最高内核版本，可能的值见下表
  * 例如 OS X 10.7 对应 `11.99.99`
* **PlistPath**
  * kext 内部 `info.plist` 的路径
  * 例如：`Contents/Info.plist`

::: details 内核支持表

| OS X 版本 | MinKernel | MaxKernel |
| :--- | :--- | :--- |
| 10.4 | 8.0.0 | 8.99.99 |
| 10.5 | 9.0.0 | 9.99.99 |
| 10.6 | 10.0.0 | 10.99.99 |
| 10.7 | 11.0.0 | 11.99.99 |
| 10.8 | 12.0.0 | 12.99.99 |
| 10.9 | 13.0.0 | 13.99.99 |
| 10.10 | 14.0.0 | 14.99.99 |
| 10.11 | 15.0.0 | 15.99.99 |
| 10.12 | 16.0.0 | 16.99.99 |
| 10.13 | 17.0.0 | 17.99.99 |
| 10.14 | 18.0.0 | 18.99.99 |
| 10.15 | 19.0.0 | 19.99.99 |
| 11 | 20.0.0 | 20.99.99 |
| 12 | 21.0.0 | 21.99.99 |
| 13 | 22.0.0 | 22.99.99 |
| 14 | 23.0.0 | 23.99.99 |
| 15 | 24.0.0 | 24.99.99 |

:::

### 仿真（Emulate）

在伪造不受支持的 CPU（如 Pentium 和 Celeron）时需要。

* **Cpuid1Mask**：留空
* **Cpuid1Data**：留空

### 强制加载（Force）

用于从系统卷加载 kext，只对某些 kext 不在缓存中的较老操作系统有意义（例如 10.6 中的 IONetworkingFamily）。

对我们来说可以忽略。

### 阻止（Block）

阻止某些 kext 加载。与我们无关。

### 补丁（Patch）

同时为内核和 kext 打补丁。

### Quirks

::: tip 信息

与内核相关的设置，我们需要修改以下各项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AppleCpuPmCfgLock | NO | 运行 10.10 或更早版本且无法在 BIOS 中禁用 `CFG-Lock` 时需要 |
| AppleXcpmCfgLock | YES | 如果 BIOS 中已禁用 `CFG-Lock` 则不需要 |
| DisableIoMapper | YES | 如果 BIOS 中已禁用 `VT-D` 则不需要 |
| LapicKernelPanic | NO | HP 机器需要此 Quirk |
| PanicNoKextDump | YES | |
| PowerTimeoutKernelPanic | YES | |
| XhciPortLimit | YES | 运行 macOS 11.3+ 时请禁用 |

:::

::: details 更多深入信息

* **AppleCpuPmCfgLock**：NO
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Ivy Bridge 及更早平台
    * 注意：Broadwell 及更早平台在运行 10.10 或更早版本时需要它
* **AppleXcpmCfgLock**：YES
  * 仅在 BIOS 中无法禁用 CFG-Lock 时需要
  * 仅适用于 Haswell 及更新平台
    * 注意：Ivy Bridge-E 也包含在内，因为它支持 XCPM
* **CustomSMBIOSGuid**：NO
  * 为 `UpdateSMBIOSMode` 设为 `Custom` 时执行 GUID 修补。通常与 Dell 笔记本有关
  * 在 `UpdateSMBIOSMode` 为 `Custom` 模式下启用此 Quirk，也可禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种做法，因为它会破坏 Bootcamp 兼容性。使用风险自负
* **DisableIoMapper**：YES
  * 当无法在 BIOS 中禁用 VT-D，或因其他操作系统需要 VT-D 时，用它来绕过 VT-D。相比 `dart=0` 是更好的替代方案，因为在 Catalina 中 SIP 可以继续保持开启
* **DisableIoMapperMapping**：NO
  * 当启用 VT-D 且安装内存超过 16GB 时，如果遇到 Wi-Fi/以太网/Thunderbolt 问题则需要它。此 Quirk 需要一张移除了 Reserved Memory Regions 的[修补过的 DMAR 表](https://dortania.github.io/Getting-Started-With-ACPI/Universal/dmar.html)
  * 我们推荐禁用 VT-D，因此不需要启用它
  * 13.2.1 及更低版本不需要
* **DisableLinkeditJettison**：YES
  * 让 Lilu 等 kext 在不加 `keepsyms=1` 的情况下也能有更稳定的表现
* **DisableRtcChecksum**：NO
  * 阻止 AppleRTC 写入主校验和（0x58-0x59），适用于重启/关机后 BIOS 被重置或进入安全模式的用户
* **ExtendBTFeatureFlags**：NO
  * 对使用非 Apple/非 Fenvi 网卡时出现连续互通（Continuity）问题的情况有帮助
* **LapicKernelPanic**：NO
  * 禁用 AP 核心 LAPIC 中断引发的内核崩溃（kernel panic），通常 HP 系统需要。Clover 中的等价项是 `Kernel LAPIC`
* **LegacyCommpage**：NO
  * 解决 macOS 对 64 位 CPU 的 SSSE3 要求，主要与 64 位 Pentium 4 CPU（如 Prescott）有关
* **PanicNoKextDump**：YES
  * 发生内核崩溃时允许读取内核崩溃日志
* **PowerTimeoutKernelPanic**：YES
  * 有助于修复 macOS Catalina 中与 Apple 驱动电源状态变化相关的内核崩溃，最典型的是数字音频。
* **SetApfsTrimTimeout**：`-1`
  * 为 SSD 上的 APFS 文件系统设置 trim 超时（单位微秒），仅适用于 macOS 10.14 及更新版本且有问题的 SSD。
* **XhciPortLimit**：YES
  * 这其实是 15 个端口限制的补丁，不要依赖它，它不是解决 USB 问题的可靠方案。条件允许时请务必制作 [USB 映射](https://dortania.github.io/OpenCore-Post-Install/usb/)。
  * 在 macOS 11.3+ 中，[XhciPortLimit 可能无法按预期工作。](https://github.com/dortania/bugtracker/issues/162) 我们建议用户在升级之前禁用此 Quirk 并做好映射，或者[在 Windows 下进行映射](https://github.com/USBToolBox/tool)。你也可以安装 macOS 11.2.3 或更早版本。

:::

### Scheme

与旧版启动（即 10.4-10.6）相关的设置，大多数人可以跳过；不过如果你打算引导旧版系统，可以看看下面的说明：

::: details 更多深入信息

* **FuzzyMatch**：True
  * 用于忽略 kernelcache 的校验和，转而使用可用的最新缓存。在 10.6 中有助于提升许多机器的启动速度
* **KernelArch**：x86_64
  * 设置内核的架构类型，可选 `Auto`、`i386`（32 位）和 `x86_64`（64 位）。
  * 如果你要引导需要 32 位内核的旧系统（即 10.4 和 10.5），我们建议设为 `Auto`，让 macOS 根据你的 SMBIOS 决定。支持的值见下表：
    * 10.4-10.5 — `x86_64`、`i386` 或 `i386-user32`
      * `i386-user32` 指 32 位用户空间，因此 32 位 CPU（或缺少 SSSE3 的 CPU）必须使用它
      * `x86_64` 仍然使用 32 位内核空间，但可确保 10.4/5 中是 64 位用户空间
    * 10.6 — `i386`、`i386-user32` 或 `x86_64`
    * 10.7 — `i386` 或 `x86_64`
    * 10.8 或更新版本 — `x86_64`

* **KernelCache**：Auto
  * 设置内核缓存类型，主要用于调试，因此我们推荐使用 `Auto` 以获得最佳支持

:::

## Misc

![Misc](../images/config/config-universal/misc.png)

### 启动（Boot）

::: tip 信息

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| HideAuxiliary | YES | 按空格键可显示 macOS 恢复模式和辅助条目 |

:::

::: details 更多深入信息

* **HideAuxiliary**：YES
  * 此选项会在启动选择器中隐藏辅助条目，例如 macOS 恢复模式和工具。隐藏辅助条目可能会提升多硬盘系统的启动速度。你可以在启动选择器中按空格键显示这些条目

:::

### 调试（Debug）

::: tip 信息

有助于排查 OpenCore 启动问题（我们会修改除 `DisplayDelay` 之外的所有选项）：

| Quirk | 启用 |
| :--- | :--- |
| AppleDebug | YES |
| ApplePanic | YES |
| DisableWatchDog | YES |
| Target | 67 |

:::

::: details 更多深入信息

* **AppleDebug**：YES
  * 启用 boot.efi 日志记录，便于调试。注意仅 10.15.4 及更新版本支持
* **ApplePanic**：YES
  * 尝试把内核崩溃日志写入磁盘
* **DisableWatchDog**：YES
  * 禁用 UEFI 看门狗，有助于解决早期启动问题
* **DisplayLevel**：`2147483650`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **SysReport**：NO
  * 有助于调试，例如转储 ACPI 表
  * 注意这仅限 OpenCore 的 DEBUG 版本
* **Target**：`67`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本

这些数值是基于 [OpenCore 调试](../troubleshooting/debug.md) 中的计算得出的

:::

### 安全（Security）

::: tip 信息

安全性这一块基本不言自明，**绝不可跳过**。我们需要修改以下各项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| AllowSetDefault | YES | |
| BlacklistAppleUpdate | YES | |
| ScanPolicy | 0 | |
| SecureBootModel | Default | 保持为 `Default`，OpenCore 会自动设置与你的 SMBIOS 对应的正确值。下一页对此有更详细的介绍。 |
| Vault | Optional | 这是一个单词，并不是可选项——这项设置不能省略。如果不设为 Optional，你会后悔的，注意它区分大小写 |

:::

::: details 更多深入信息

* **AllowSetDefault**：YES
  * 允许在启动选择器中用 `CTRL+Enter` 和 `CTRL+Index` 设置默认启动设备
* **ApECID**：0
  * 用于生成个性化的安全启动标识符，目前由于 macOS 安装程序中的一个 bug，这个 Quirk 并不可靠，因此我们强烈建议保持默认。
* **AuthRestart**：NO
  * 为 FileVault 2 启用需要验证的重启，重启时无需输入密码。这会被视为安全风险，所以是可选的
* **BlacklistAppleUpdate**：YES
  * 用于阻止固件更新，作为额外一层保护，因为 macOS Big Sur 已不再使用 `run-efi-updater` 变量

* **DmgLoading**：Signed
  * 确保只加载已签名的 DMG
* **ExposeSensitiveData**：`6`
  * 显示更多调试信息，需要 OpenCore 的 debug 版本
* **Vault**：`Optional`
  * 我们不会涉及 Vault 功能，所以可以忽略，**把它设为 Secure 将无法启动**
  * 这是一个单词，并不是可选项——这项设置不能省略。如果不设为 `Optional`，你会后悔的，注意它区分大小写
* **ScanPolicy**：`0`
  * `0` 允许你看到所有可用的驱动器，详情请参阅[安全性](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。**保持默认值将无法引导 USB 设备**
* **SecureBootModel**：Default
  * 控制 macOS 中 Apple 的安全启动功能，详情请参阅[安全性](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)小节。
  * 注意：在已经安装好的系统上升级 OpenCore 可能会导致早期启动失败。解决方法见此：[卡在 OCB: LoadImage failed - Security Violation](/troubleshooting/extended/kernel-issues.md#stuck-on-ocb-loadimage-failed-security-violation)

:::

### 串口（Serial）

用于串口调试（全部保持默认）。

### 工具（Tools）

用于运行 OC 调试工具，例如 shell。ProperTree 的快照功能会自动为你添加这些内容。

### 启动项（Entries）

用于指定 OpenCore 无法自动发现的不规则启动路径。

这里不展开介绍，更多信息见 [Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf) 第 8.6 节

## NVRAM

![NVRAM](../images/config/config-universal/nvram.png)

### 添加（Add）

::: tip 4D1EDE05-38C7-4A6A-9CC6-4BCCA8B38C14

用于 OpenCore 的界面缩放，默认值对我们来说就够用。详情见下方深入小节

:::

::: details 更多深入信息

Booter 路径，主要用于界面修改

* **DefaultBackgroundColor**：boot.efi 使用的背景颜色
  * `00000000`：Syrah Black
  * `BFBFBF00`：Light Gray

:::

::: tip 4D1FDA02-38C7-4A6A-9CC6-4BCCA8B30102

OpenCore 的 NVRAM GUID，主要与 RTCMemoryFixup 用户有关

:::

::: details 更多深入信息

* **rtc-blacklist**：<>
  * 与 RTCMemoryFixup 配合使用，更多信息见：[修复 RTC 写入问题](https://dortania.github.io/OpenCore-Post-Install/misc/rtc.html#finding-our-bad-rtc-region)
  * 大多数用户可以忽略这一小节

:::

::: tip 7C436110-AB2A-4BBB-A880-FE41995C9F82

系统完整性保护（SIP）位掩码

* **通用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **-v** | 启用啰嗦模式（Verbose），启动时滚动显示所有幕后文字，而不是 Apple 标志和进度条。对任何黑苹果玩家来说都价值无比，它能让你看到启动过程的内部细节，帮助你定位问题、找出有问题的 kext 等。 |
| **debug=0x100** | 禁用 macOS 的看门狗，有助于在内核崩溃时避免自动重启。这样你就可以*有望*从中获得一些有用的信息，顺着线索找出问题所在。 |
| **keepsyms=1** | 与 debug=0x100 配套使用，告诉系统在内核崩溃时同时打印符号信息。这对弄清崩溃本身的原因能提供更多有用的线索。 |
| **alcid=1** | 用于为 AppleALC 设置 layout-id，请查看[支持的编解码器](https://github.com/acidanthera/applealc/wiki/supported-codecs)以确定你的具体系统该用哪个 layout。更多信息见[安装后页面](https://dortania.github.io/OpenCore-Post-Install/)。 |

* **GPU 专用 boot-args**：

| boot-args | 说明 |
| :--- | :--- |
| **agdpmod=pikera** | 用于在部分 Navi 显卡（RX 5000 和 6000 系列）上禁用 board ID 检查，没有它会出现黑屏。**没有 Navi 显卡就不要用**（即 Polaris 和 Vega 显卡不应使用） |
| **-radcodec** | 用于让官方不支持的 AMD 显卡（通过伪造）使用硬件视频编码器 |
| **radpg=15** | 用于禁用部分电源门控模式，有助于正确初始化基于 AMD Cape Verde 的显卡 |
| **unfairgva=1** | 用于修复受支持的 AMD 显卡上的硬件 DRM 支持 |
| **nvda_drv_vrl=1** | 用于在 macOS Sierra 和 High Sierra 中为 Maxwell 和 Pascal 显卡启用 NVIDIA Web Drivers |
| **-wegnoegpu** | 用于禁用除 Intel 集成 iGPU 以外的所有其他显卡，适合想运行较新 macOS 版本但 dGPU 不受支持的用户 |

* **csr-active-config**：`00000000`
  * “系统完整性保护”（SIP）的设置。一般建议在恢复模式下用 `csrutil` 修改它。
  * csr-active-config 默认为 `00000000`，即启用系统完整性保护。你可以选择多种不同的值，但总体而言我们建议保持启用，以获得最佳安全性。更多信息见我们的故障排查页面：[禁用 SIP](../troubleshooting/extended/post-issues.md#disabling-sip)

* **run-efi-updater**：`No`
  * 用于阻止 Apple 的固件更新包被安装并打乱启动顺序；这很重要，因为这些（原本为真 Mac 设计的）固件更新在这里是无法工作的。

* **prev-lang:kbd**：<>
  * 非拉丁键盘需要，格式为 `lang-COUNTRY:keyboard`，建议留空，不过你也可以自行指定（**Sample 配置中的默认值是俄语**）：
  * 英语（美国）：`en-US:0`（十六进制为 `656e2d55533a30`）
  * 完整列表见 [AppleKeyboardLayouts.txt](https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/AppleKeyboardLayouts/AppleKeyboardLayouts.txt)
  * 提示：`prev-lang:kbd` 可以改成 String 类型，这样就能直接输入 `en-US:0`，而不必转换成十六进制
  * 提示 2：`prev-lang:kbd` 可以设为空变量（例如 `<>`），这样首次启动时会强制显示语言选择器。

| 键（Key） | 类型（Type） | 值（Value） |
| :--- | :--- | :--- |
| prev-lang:kbd | String | en-US:0 |

:::

### 删除（Delete）

::: tip 信息

强制重写 NVRAM 变量。请注意，`Add` **不会覆盖** NVRAM 中已存在的值，所以像 `boot-args` 这样的值应保持不动。我们需要修改以下各项：

| Quirk | 启用 |
| :--- | :--- |
| WriteFlash | YES |

:::

::: details 更多深入信息

* **LegacySchema**
  * 用于指定 NVRAM 变量，配合 `OpenVariableRuntimeDxe.efi` 使用。仅对没有原生 NVRAM 的系统需要

* **WriteFlash**：YES
  * 允许为所有添加的变量写入闪存。

:::

## PlatformInfo

![PlatformInfo](../images/config/config.plist/haswell/smbios.png)

::: tip 信息

为了设置 SMBIOS 信息，我们会使用 CorpNewt 的 [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS) 应用。

在这个 Haswell 示例中，我们选择了 iMac15,1 这个 SMBIOS。常见的对应关系如下：

| SMBIOS | 硬件 |
| :--- | :--- |
| iMac14,4 | 仅有 iGPU 的 Haswell |
| iMac15,1 | 带 dGPU 的 Haswell |
| iMac16,2 | Broadwell |

**注意**：以下 SMBIOS 最高只支持到 macOS 11 Big Sur。如果你必须引导 Monterey，请看下面：

::: details Monterey SMBIOS 表

注意：为 Big Sur 或更早版本选择下表中的 SMBIOS 并不推荐，因为使用未经优化的 SMBIOS 时电源管理等功能可能会出问题。

Monterey 表格：

| SMBIOS | 硬件 |
| :--- | :--- |
| iMac16,2 | 仅有 iGPU 的 Broadwell |
| iMac17,1 | 带 dGPU 的 Broadwell |

:::

**注意 2**：所有这些 SMBIOS 在 macOS Ventura 中都已被移除。如果运行 macOS Ventura，请[使用 Kaby Lake 的 SMBIOS](../extras/ventura.md#supported-smbios)。

运行 GenSMBIOS，选择选项 1 下载 MacSerial，选择选项 3 生成 SMBIOS。它会给出类似下面的输出：

```sh
  #######################################################
 #               iMac15,1 SMBIOS Info                  #
#######################################################

Type:         iMac15,1
Serial:       C02M9SYJFY10
Board Serial: C02408101J9G2Y7A8
SmUUID:       7B227BEC-660D-405F-8E60-411B3E4EF055
```

其中 `Type` 部分复制到 Generic -> SystemProductName。

`Serial` 部分复制到 Generic -> SystemSerialNumber。

`Board Serial` 部分复制到 Generic -> MLB。

`SmUUID` 部分复制到 Generic -> SystemUUID。

Generic -> ROM 可以设为 Apple 的 ROM（从真 Mac 转储得到）、你网卡的 MAC 地址，或者任意随机 MAC 地址（6 个随机字节即可，本指南使用 `11223300 0000`）。安装完成后请参考[修复 iServices](https://dortania.github.io/OpenCore-Post-Install/universal/iservices.html) 页面了解如何查看你真实的 MAC 地址。

**再次提醒：序列号必须是无效的！把序列号输入 [Apple 的保修查询页面](https://checkcoverage.apple.com)时，应该会看到类似“Unable to check coverage for this serial number.”的提示。**

**Automatic**：YES

* 根据 Generic 小节生成 PlatformInfo，而不是使用 DataHub、NVRAM 和 SMBIOS 小节

:::

### Generic

::: details 更多深入信息

* **AdviseFeatures**：NO
  * 用于 Windows 驱动器上 EFI 分区不是第一个分区的情况

* **MaxBIOSVersion**：NO
  * 将 BIOS 版本设为最大值，以避免 Big Sur+ 中的固件更新，主要适用于真正的 Mac。

* **ProcessorType**：`0`
  * 设为 `0` 表示自动检测类型，不过如有需要也可以覆盖此值。可能的值见 [AppleSmBios.h](https://github.com/acidanthera/OpenCorePkg/blob/master/Include/Apple/IndustryStandard/AppleSmBios.h)

* **SpoofVendor**：YES
  * 把厂商字段替换为 Acidanthera，大多数情况下把 Apple 作为厂商并不安全

* **SystemMemoryStatus**：Auto
  * 设置 SMBIOS 信息中内存是否为焊接（不可更换），纯属外观性质，因此我们推荐 `Auto`

* **UpdateDataHub**：YES
  * 更新 Data Hub 字段

* **UpdateNVRAM**：YES
  * 更新 NVRAM 字段

* **UpdateSMBIOS**：YES
  * 更新 SMBIOS 字段

* **UpdateSMBIOSMode**：Create
  * 用新分配的 EfiReservedMemoryType 替换这些表；在需要 `CustomSMBIOSGuid` Quirk 的 Dell 笔记本上使用 `Custom`
  * 在 `UpdateSMBIOSMode` 设为 `Custom` 且启用 `CustomSMBIOSGuid` Quirk 时，也可禁止向“非 Apple”操作系统注入 SMBIOS，不过我们不推荐这种方法，因为它会破坏 Bootcamp 兼容性。使用风险自负

:::

## UEFI

![UEFI](../images/config/config-universal/aptio-iv-uefi.png)

**ConnectDrivers**：YES

* 强制加载 .efi 驱动，改为 NO 则会自动连接已添加的 UEFI 驱动。这可以让启动略快一些，但并非所有驱动都能自行连接，例如某些文件系统驱动可能无法加载。

### 驱动（Drivers）

在这里添加你的 .efi 驱动。

这里只应保留以下驱动：

* HfsPlus.efi
* OpenRuntime.efi

::: details 更多深入信息

| 键（Key） | 类型（Type） | 说明 |
| :--- | :--- | :--- |
| Path | String | 文件相对于 `OC/Drivers` 目录的路径 |
| LoadEarly | Boolean | 在 NVRAM 设置之前提前加载驱动，仅当使用旧式 NVRAM 时才应针对 `OpenRuntime.efi` 和 `OpenVariableRuntimeDxe.efi` 启用 |
| Arguments | String | 部分驱动支持在此指定额外的参数。 |

:::

### APFS

默认情况下，OpenCore 只从 macOS Big Sur 及更新版本中加载 APFS 驱动。如果你要引导 macOS Catalina 或更早版本，可能需要设置新的最低版本/日期。
不设置可能会导致 OpenCore 找不到你的 macOS 分区！

macOS Sierra 及更早版本使用 HFS 而不是 APFS。如果你引导的是较旧的 macOS 版本，可以跳过这一小节。

::: tip APFS Versions

如果修改最低版本，MinVersion 和 MinDate 两者都必须设置。

| macOS 版本 | 最低版本（Min Version） | 最低日期（Min Date） |
| :------------ | :---------- | :------- |
| High Sierra (`10.13.6`) | `748077008000000` | `20180621` |
| Mojave (`10.14.6`) | `945275007000000` | `20190820` |
| Catalina (`10.15.4`) | `1412101001000000` | `20200306` |
| 不做限制 | `-1` | `-1` |

:::

### 音频（Audio）

与 AudioDxe 设置相关，对我们来说可以忽略（保持默认）。这与 macOS 中的音频支持无关。

* 关于 AudioDxe 及 Audio 小节的进一步用法，请参阅安装后页面：[添加图形界面和启动提示音](https://dortania.github.io/OpenCore-Post-Install/)

### 输入（Input）

与 boot.efi 的键盘透传相关，用于 FileVault 和热键支持，这里全部保持默认，因为我们用不到这些 Quirks。详情见：[安全性与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### 输出（Output）

与 OpenCore 的显示输出相关，这里全部保持默认，因为我们用不到这些 Quirks。

::: details 更多深入信息

| 输出 | 值 | 备注 |
| :--- | :--- | :--- |
| UIScale | `0` | `0` 会根据分辨率自动设置<br/>`-1` 保持原样不做更改<br/>`1` 表示 1x 缩放，适用于普通显示器<br/>`2` 表示 2x 缩放，适用于 HiDPI 显示器 |

:::

### ProtocolOverrides

主要与虚拟机、旧款 Mac 以及 FileVault 用户有关。详情见：[安全性与 FileVault](https://dortania.github.io/OpenCore-Post-Install/)

### Quirks

::: tip 信息
与 UEFI 环境相关的 Quirks，我们需要修改以下各项：

| Quirk | 启用 | 备注 |
| :--- | :--- | :--- |
| IgnoreInvalidFlexRatio | YES | |
| UnblockFsConnect | NO | 主要 HP 主板需要 |

:::

::: details 更多深入信息

* **IgnoreInvalidFlexRatio**：YES
  * 用于 BIOS 中无法禁用 MSR_FLEX_RATIO（0x194）的情况，所有 Skylake 之前的平台都需要

* **DisableSecurityPolicy**：NO
  * 禁用固件中的平台安全策略，推荐用于有 bug 的固件——这类固件即使关闭了 Secure Boot 也不允许加载第三方驱动。
  * 如果你运行在 Microsoft Surface 设备上，建议启用此选项

* **RequestBootVarRouting**：YES
  * 将 AptioMemoryFix 从 `EFI_GLOBAL_VARIABLE_GUID` 重定向到 `OC_VENDOR_VARIABLE_GUID`。当固件试图删除启动项时需要它，并且建议在所有系统上启用，以保证更新正常安装、启动磁盘控制面板正常工作等。

* **UnblockFsConnect**：NO
  * 某些固件以 By Driver 模式打开分区句柄，导致文件系统协议无法安装，从而被阻止。主要与不显示任何驱动器的 HP 系统有关

:::

### 保留内存（ReservedMemory）

用于保留某些内存区域不让操作系统使用，主要与 Sandy Bridge 的 iGPU 或内存有故障的系统有关。本指南不涉及此 Quirk 的用法。

## 收尾清理

现在你可以保存它，并放到你 EFI 分区的 EFI/OC 目录下了。

如果你遇到启动问题，请先阅读[故障排查部分](../troubleshooting/troubleshooting.md)，如果仍有疑问，我们还有大量资源可供参考：

* [r/Hackintosh Subreddit](https://www.reddit.com/r/hackintosh/)
* [r/Hackintosh Discord](https://discord.gg/2QYd7ZT)

## Intel BIOS 设置

* 注意：这些选项中大部分在你的固件里可能并不存在，我们建议尽可能对照设置，但如果 BIOS 中没有很多这些选项，也不必过于担心

### 禁用

* Fast Boot（快速启动）
* Secure Boot（安全启动）
* Serial/COM Port（串口/COM 口）
* Parallel Port（并口）
* VT-d（如果已将 `DisableIoMapper` 设为 YES，则可以开启）
* Compatibility Support Module（CSM，兼容性支持模块）（**大多数情况下必须关闭，开启此项时常见 GPU 错误/卡顿，例如 `gIO`**）
* Thunderbolt（首次安装时关闭，因为 Thunderbolt 配置不当时可能引发问题）
* Intel SGX
* Intel Platform Trust
* CFG Lock（MSR 0xE2 写保护）（**必须关闭；如果找不到该选项，请在 Kernel -> Quirks 下启用 `AppleXcpmCfgLock`。CFG-Lock 开启时你的黑苹果将无法启动**）
  * 对于 10.10 及更早版本，你还需要同时启用 AppleCpuPmCfgLock

### 启用

* VT-x
* Above 4G Decoding
* Hyper-Threading（超线程）
* Execute Disable Bit
* EHCI/XHCI Hand-off
* OS type：Windows 8.1/10 UEFI Mode（某些主板可能需要改为“Other OS”）
* DVMT Pre-Allocated（iGPU 显存）：64MB 或更高
* SATA Mode：AHCI

# 到这里完成后，我们还需要修改几个额外的值。请前往 [Apple 安全启动页面](../config.plist/security.md)
