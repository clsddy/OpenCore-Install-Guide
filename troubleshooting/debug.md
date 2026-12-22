# OpenCore 调试

需要弄清楚为什么你会遇到问题或者卡住不动？那么你来对地方了：

[[toc]]

<a id="file-swap"></a>

## 文件替换（File Swaps）

首先，请确保你使用的是 OpenCore 的 `DEBUG` 或 `NOOPT` 版本。它们会比 `RELEASE` 版本提供多得多的信息。具体需要替换的文件如下：

* EFI/BOOT/
  * `BOOTx64.efi`
* EFI/OC/Drivers/
  * `OpenRuntime.efi`
  * `OpenCanopy.efi`（如果你在使用它）
* EFI/OC/
  * `OpenCore.efi`

![](../images/troubleshooting/debug-md/replace.png)

* **注意**：通常最好在不使用 OpenCanopy 的情况下调试系统；如果确实需要，请确保该文件来自 DEBUG 版本，否则几乎不会有任何调试信息。

## 配置修改

接下来，打开你的 config.plist，找到 `Misc` > `Debug` 部分，这里面有几个条目需要调整：

### Misc > Debug

我们需要启用以下选项：

* **AppleDebug**：YES
  * 提供更多调试信息，尤其是与 boot.efi 相关的信息，同时还会把日志保存到磁盘。

* **ApplePanic**：YES
  * 这会允许将内核崩溃（kernel panic）信息保存到磁盘，强烈建议在 boot-args 中保留 `keepsyms=1`，以尽可能保留更多信息。

* **DisableWatchdog**：YES
  * 禁用 UEFI 看门狗，用于 OpenCore 在某个非关键环节卡住时。

* **Target**：`67`（或在下方自行计算）
  * 用于启用不同级别的调试输出

| 值 | 说明 |
| :--- | :--- |
| `0x01` | 启用日志记录 |
| `0x02` | 启用屏幕调试输出 |
| `0x04` | 启用向 Data Hub 记录日志。 |
| `0x08` | 启用串口日志记录。 |
| `0x10` | 启用 UEFI 变量日志记录。 |
| `0x20` | 启用非易失性 UEFI 变量日志记录。 |
| `0x40` | 启用记录到文件。 |

要计算 Target，我们可以使用十六进制计算器，然后再转换成十进制。对我们而言，我们希望把日志值保存到一个 .txt 文件中以便之后查看：

* `0x01` — 启用日志记录
* `0x02` — 启用屏幕调试输出
  * 注意：在 GOP 实现较差的固件上，这会大幅增加启动时间
* `0x40` — 启用记录到文件

`0x01` + `0x02` + `0x40` = `0x43`

`0x43` 转换为十进制即为 `67`

因此我们可以设置 `Misc` -> `Debug` -> `Target` -> `67`

* **DisplayLevel**：`2147483714`（或在下方自行计算）
  * 用于设置记录哪些级别的日志

| 值 | 说明 |
| :--- | :--- |
| `0x00000002` | DEBUG_WARN，适用于 DEBUG、NOOPT、RELEASE。 |
| `0x00000040` | DEBUG_INFO，适用于 DEBUG、NOOPT。 |
| `0x00400000` | DEBUG_VERBOSE，适用于自定义构建版本。 |
| `0x80000000` | DEBUG_ERROR，适用于 DEBUG、NOOPT、RELEASE。 |

  完整列表可在 [DebugLib.h](https://github.com/tianocore/edk2/blob/UDK2018/MdePkg/Include/Library/DebugLib.h) 中找到。

对我们而言，只需要以下几项：

* `0x00000002` — DEBUG_WARN，适用于 DEBUG、NOOPT、RELEASE。
* `0x00000040` — DEBUG_INFO，适用于 DEBUG、NOOPT。
* `0x80000000` — DEBUG_ERROR，适用于 DEBUG、NOOPT、RELEASE。

与 `Target` 一样，我们先用十六进制计算器计算，再转换为十进制：

`0x80000042` 转换为十进制即为 `2147483714`

`Misc` -> `Debug` -> `DisplayLevel` -> `2147483714`

完成之后，你的 config.plist 应该如下所示：

![](../images/troubleshooting/debug-md/debug.png)

## 禁用所有日志

要移除所有文件日志和调试消息，只需像之前[文件替换](#file-swap)小节中那样，把所有 OpenCore 文件换回 RELEASE 版本中的文件即可。

最后，要停止写入磁盘，请设置以下内容：

* AppleDebug = `NO`
* ApplePanic = `NO`
* Target = `0`
