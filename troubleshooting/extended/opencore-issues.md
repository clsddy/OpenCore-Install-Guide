# OpenCore 启动问题

从首次引导 USB 本身开始，到选择引导 macOS 安装程序之前的各类问题

[[toc]]

## 在进入启动选择器之前卡在黑屏

这很可能是固件或 OpenCore 方面的某种错误，具体来说是加载所有驱动并显示菜单时出了问题。最好的排查方式是通过 [OpenCore 的 DEBUG 版本](./../debug.md)，检查日志看 OpenCore 是否真的加载了，如果加载了，又卡在了哪里。

**OpenCore 没有加载的情况**：

* 如果你把 OpenCore 换成了 DEBUG 版本、并将 Target 设为 67 之后仍然没有任何日志，那么很可能是以下问题：
  * USB 文件夹结构不正确
    * 更多信息请参阅[启动 OpenCore 后重启回到 BIOS](#booting-opencore-reboots-to-bios)
  * 固件不支持 UEFI
    * 你需要配置 DuetPkg，[macOS](../../installer-guide/mac-install.md) 和 [Windows](../../installer-guide/windows-install.md) 安装页面均有介绍

**OpenCore 已加载的情况**：

* 查看日志中最后打印的一行，通常会是某个已加载的 .efi 驱动，或者某种 ASSERT
  * 如果是 ASSERT，请务必在此处向开发者反馈该问题：[Acidanthera 的 Bugtracker](https://github.com/acidanthera/bugtracker)
  * 如果是某个 .efi 驱动卡住，请检查以下各项：
    * **HfsPlus.efi 加载问题：**
      * 尝试改用 [HfsPlusLegacy.efi](https://github.com/acidanthera/OcBinaryData/blob/master/Drivers/HfsPlusLegacy.efi)
      * 推荐用于不支持 RDRAND 的 CPU，主要涉及第三代 Ivy Bridge 的 i3 及更早型号
      * [VBoxHfs.efi](https://github.com/acidanthera/AppleSupportPkg/releases/tag/2.1.7) 是另一个选择，但比 HfsPlus 的版本慢得多
    * **HiiDatabase.efi 加载问题：**
      * 很可能是你的固件本身已支持 HiiDatabase，因此该驱动产生了冲突。直接移除这个驱动即可，你并不需要它。

<a id="stuck-on-no-vault-provided"></a>

## 卡在 `no vault provided!`

在 config.plist 中关闭 Vault 功能，将 `Misc -> Security -> Vault` 设置为：

* `Optional`

如果你已经执行过 `sign.command`，则需要恢复 OpenCore.efi 文件，因为 256 字节的 RSA-2048 签名已经被塞进去了。你可以在这里获取新的 OpenCore.efi：[OpenCorePkg](https://github.com/acidanthera/OpenCorePkg/releases)

**注意**：Vault 和 FileVault 是两回事，详见[安全性与 FileVault](https://dortania.github.io/OpenCore-Post-Install/universal/security.html)

## 卡在 `OC: Invalid Vault mode`

这很可能是拼写错误，OpenCore 中的选项区分大小写，请仔细检查，在 `Misc -> Security -> Vault` 下正确的写法是 **O**ptional

<a id="can-t-see-macos-partitions"></a>

## 看不到 macOS 分区

主要检查以下几点：

* 将 ScanPolicy 设为 `0` 以显示所有驱动器
* 已安装正确的固件驱动，例如 HfsPlus（注意在 0.5.8 中不应使用 ApfsDriverLoader）
* 在 config.plist -> UEFI -> Quirks 中将 UnblockFsConnect 设为 True。部分 HP 机器需要此项
* 在 BIOS 中将 **SATA Mode** 设为：`AHCI`
* 设置 `UEFI -> APFS` 以显示基于 APFS 的驱动器：
  * **EnableJumpstart**：YES
  * **HideVerbose**：NO
  * 如果运行的是较旧版本的 High Sierra（即 10.13.5 或更早），请设置以下内容：
    * **MinDate**：`-1`
    * **MinVersion**：`-1`

## 卡在 `OCB: OcScanForBootEntries failure - Not Found`

这是由于 OpenCore 按当前的 ScanPolicy 找不到任何驱动器，将其设为 `0` 即可显示所有启动选项

* `Misc -> Security -> ScanPolicy -> 0`

## 卡在 `OCB: failed to match a default boot option`

与 `OCB: OcScanForBootEntries failure - Not Found` 的解决方法相同，OpenCore 按当前的 ScanPolicy 找不到任何驱动器，将其设为 `0` 即可显示所有启动选项

* `Misc -> Security -> ScanPolicy -> 0`

## 卡在 `OCB: System has no boot entries`

与上面两种情况的解决方法相同：

* `Misc -> Security -> ScanPolicy -> 0`

## 卡在 `OCS: No schema for DSDT, KernelAndKextPatch, RtVariable, SMBIOS, SystemParameters...`

这是由于把 Clover 的配置用在了 OpenCore 上，或者使用了 Mackie's Clover and OpenCore configurator 之类的配置器。你需要从头开始新建一个配置，或者把配置里所有垃圾项逐一找出来删掉。**这就是我们不支持配置器的原因，它们以这类问题著称**

* 注意：把过时的配置与新版本 OpenCore 混用也会出现同样的问题。请相应地更新配置

## 卡在 `OC: Driver XXX.efi at 0 cannot be found`

这是由于 config.plist 中有某个条目，但 EFI 中并不存在对应的文件。解决方法：

* 确保 EFI/OC/Drivers 与 config.plist -> UEFI -> Drivers 一致
  * 如果不一致，请在 OpenCore 中按 Cmd/Ctrl+R 重新快照 config.plist

注意这些条目区分大小写。

## 出现“Failed to parse real field of type 1”

这是由于某个值被设成了 `real`，但它本不该是 `real`，通常是 Xcode 意外把 `HaltLevel` 转换了：

```xml
<key>HaltLevel</key>
 <real>2147483648</real>
```

解决方法：把 `real` 换成 `integer`：

```xml
<key>HaltLevel</key>
 <integer>2147483648</integer>
```

## 在启动选择器中无法选择任何项目

这可能是由以下几种原因造成的

* 键盘驱动不兼容：
  * 禁用 `PollAppleHotKeys` 并启用 `KeySupport`，然后从 config.plist -> UEFI -> Drivers 中移除 [OpenUsbKbDxe](https://github.com/acidanthera/OpenCorePkg/releases)
  * 如果上面无效，则反过来：禁用 `KeySupport`，然后把 [OpenUsbKbDxe](https://github.com/acidanthera/OpenCorePkg/releases) 添加到 config.plist -> UEFI -> Drivers

* 缺少 PS2 键盘驱动（使用 USB 键盘可忽略）：
  * 虽然大多数固件默认已包含它，但有些笔记本和较老的 PC 仍可能需要 [Ps2KeyboardDxe.efi](https://github.com/acidanthera/OpenCorePkg/releases) 才能正常工作。记得同时把它添加到 config.plist 中

## SSDT 没有被添加

在 OpenCore 中，对 ACPI 文件增加了额外的安全检查，具体来说是表头中的长度必须与文件大小一致。这其实是编译时所用 iASL 的问题。以下是如何查看的示例：

```c
* Original Table Header:
*     Signature        "SSDT"
*     Length           0x0000015D (349)
*     Revision         0x02
*     Checksum         0xCF
*     OEM ID           "ACDT"
*     OEM Table ID     "SsdtEC"
*     OEM Revision     0x00001000 (4096)
*     Compiler ID      "INTL"
*     Compiler Version 0x20190509 (538510601)
```

我们关心的是 `Length` 和 `checksum` 的值，所以如果我们的 SSDT 实际是 347 字节，就要把 `Length` 改为 `0x0000015B (347)`（其中 `015B` 是十六进制）

真正解决这个问题的最好办法是获取较新版本的 iASL，或者 Acidanthera 版的 [MaciASL](https://github.com/acidanthera/MaciASL/releases)，然后重新制作 SSDT

* 注意：Rehabman 分发的 MaciASL 容易出现 ACPI 损坏，请避免使用，因为他们的仓库已不再维护

<a id="booting-opencore-reboots-to-bios"></a>

## 启动 OpenCore 后重启回到 BIOS

* EFI 文件夹结构不正确，请确保所有 OC 文件都位于 EFI 分区（ESP，EFI system partition）上的 EFI 文件夹内

::: details 文件夹结构示例

![OpenCore 文档中的目录结构](../../images/troubleshooting/troubleshooting-md/oc-structure.png)

:::

## OCABC: Incompatible OpenRuntime r4, require r10

OpenRuntime.efi 版本过旧，请确保 BOOTx64.efi、OpenCore.efi 和 OpenRuntime **全部来自完全相同的一次构建**。任何不匹配都会导致无法启动

* **注意**：从 0.5.7 及更新版本开始，FwRuntimeServices 已更名为 OpenRuntime

## Failed to open OpenCore image - Access Denied

在较新的 Microsoft Surface 设备固件上，即使关闭了 Secure Boot，加载 OpenCore 也会触发安全违规。要解决这个问题，请在 config.plist 中启用 `UEFI -> Quirks -> DisableSecurityPolicy`。更多信息见这里：[Failed to open OpenCore image - Access Denied #1446](https://github.com/acidanthera/bugtracker/issues/1446)

## OC: Failed to find SB model disable halting on critical error

这是拼写错误，请确保 config.plist 中 `Misc -> Security -> SecureBootModel` 被设为 Disable**d**（注意末尾的 d）

## Legacy 启动卡在 `BOOT FAIL!`

这个错误意味着在任何分区上都找不到 EFI/OC/OpenCore.efi。
请再次确认 EFI 文件夹结构是否正确。

::: details 文件夹结构示例

![OpenCore 文档中的目录结构](../../images/troubleshooting/troubleshooting-md/oc-structure.png)

:::
