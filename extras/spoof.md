# 屏蔽 GPU

所以你需要隐藏不受支持的 GPU？在 OpenCore 中情况略有不同，具体来说，我们需要明确指定要伪装的是哪一个设备。有三种方式可以实现：

* 启动参数
  * 禁用除核显之外的所有 GPU
* DeviceProperties
  * 按插槽逐个禁用 GPU
* SSDT
  * 按插槽逐个禁用 GPU

**要在 BIOS 中关闭 CSM，伪装才能正常工作，尤其是在基于 AMD CPU 的系统上。**

### 启动参数

这是目前最简单的方法，只需添加以下启动参数：

`-wegnoegpu`

请注意，这会禁用除核显之外的所有 GPU。

### DeviceProperties 方法

这里也很简单：用 [gfxutil](https://github.com/acidanthera/gfxutil/releases) 查找 PCI 路径，然后新建一个 DeviceProperties 小节并写入你的伪装设置：

```
path/to/gfxutil -f GFX0
```

输出结果大致如下：

```
DevicePath = PciRoot(0x0)/Pci(0x1,0x0)/Pci(0x0,0x0)/Pci(0x0,0x0)/Pci(0x0,0x0)
```

据此进入 `Root -> DeviceProperties -> Add`，添加你的 PCI 路径并设置以下属性：

| 键 | 类型 | 值 |
| :--- | :--- | :--- |
| disable-gpu | Boolean | `True` |

![](../images/extras/spoof-md/config-gpu.png)

### SSDT 方法

查找路径的方法有很多，但通常最简单的做法是在 Windows 的设备管理器中找到 PCI 路径。

`\_SB.PCI0.PEG0.PEGP` 的设备路径示例如下：

```

    DefinitionBlock ("", "SSDT", 2, "DRTNIA", "spoof", 0x00000000)
    {
       External (_SB_.PCI0.PEG0.PEGP, DeviceObj)

       Method (_SB.PCI0.PEG0.PEGP._DSM, 4, NotSerialized)
       {
          If ((!Arg2 || !(_OSI ("Darwin"))))
          {
             Return (Buffer (One)
             {
                0x03
             })
          }

          Return (Package (0x0A)
          {
             "name",
             Buffer (0x09)
             {
                "#display"
             },

             "IOName",
             "#display",
             "class-code",
             Buffer (0x04)
             {
                0xFF, 0xFF, 0xFF, 0xFF
             },
          })
       }
    }

```

这个 SSDT 的副本可以在这里找到：[Spoof-SSDT.dsl](https://github.com/dortania/OpenCore-Install-Guide/blob/master/extra-files/Spoof-SSDT.dsl)。你需要用 [MaciASL](https://github.com/acidanthera/MaciASL/releases) 来编译它。请记住 `.aml` 是编译后的汇编，`.dsl` 是源代码。在 MaciASL 中选择 File -> Save As -> ACPI Machine Language 即可编译。

来源：CorpNewt

## Windows 中的 GPU 选择

取决于你的硬件配置，你可能会发现 Windows 用了一块并非你想要的 GPU 来渲染游戏或应用程序。

许多用户只有两块 GPU：NVIDIA 显卡和 Intel HD/UHD 核显。由于 NVIDIA 显卡在 macOS 上已经失效，他们为了省事可能把显示器插在主板的 HDMI/DP 接口上。这样一来，Windows 就会用核显渲染所有游戏和应用程序。你可以通过以下路径把特定的游戏或应用程序重新指定到另一块 GPU：设置 > 系统 > 显示 > 图形设置

![图片由 CorpNewt 提供](../images/extras/spoof-md/corp-windows.png)

被渲染的游戏或应用程序的缓冲区会被复制到核显，再由核显输出给你。这样做确实有几个缺点：

* GSync 将不再工作。
* 无法打开 NVIDIA 设置面板。这要求显示器连接在该显卡上
* 帧率下降。
* 输入延迟增加。
* 刷新率受限。

如果你的主板为核显提供的只是 HDMI 接口，那么按 2.1 规范，最高刷新率为 [120Hz](https://www.hdmi.org/spec21Sub/EightK60_FourK120)。这假设你的主板和显示器都符合该规范。这意味着你的 144Hz 显示器受硬件所限，最高只能看到 120Hz。如果你的主板为核显提供的是 DP 接口，则*不受*此限制。

如果你有两块以上 GPU（AMD、NVIDIA 和 Intel），这个设置是有局限的。当显示器连接在 AMD 显卡上时，Windows 只允许你选择 AMD 显卡或 Intel 核显，NVIDIA 显卡不会出现在列表中。在未来的 Windows 版本中，这一[限制将会取消](https://pureinfotech.com/windows-10-21h1-new-features/#:~:text=Graphics%20settings)。

作为建议：如果你两个操作系统使用频率差不多，又不想承受任何缺点，最好的方案是使用 HDMI 或 DP 切换器。
