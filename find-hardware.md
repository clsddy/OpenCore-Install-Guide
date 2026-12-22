# 查找你的硬件

本节主要是关于如何查看你当前使用的硬件的简明指南；这主要针对笔记本和品牌整机用户，因为它们的硬件规格稍微更难获取。如果你已经知道自己的硬件型号，可以跳过本页，直接前往 [创建 USB 启动盘](./installer-guide/)。

以下内容假设你已安装 Windows 或 Linux：

[[toc]]

## 在 Windows 中查找硬件

在 Windows 下，我们主要有 2 种方式：

* Windows 内置的设备管理器
* [AIDA64](https://www.aida64.com/downloads)

由于图形界面更易用，我们建议下载并运行 AIDA64，因为用它可以更轻松地获取硬件规格。不过，下面两种查看硬件规格的方法都会介绍。

### CPU 型号

| AIDA64                                                 | 设备管理器                                                |
|:-------------------------------------------------------|:--------------------------------------------------------------|
| ![](./images/finding-hardware-md/cpu-model-aida64.png) | ![](./images/finding-hardware-md/cpu-model-devicemanager.png) |

### GPU 型号

| AIDA64                                                 | 设备管理器                                                 |
|:-------------------------------------------------------|:--------------------------------------------------------------|
| ![](./images/finding-hardware-md/GPU-model-aida64.png) | ![](./images/finding-hardware-md/GPU-model-devicemanager.png) |

### 芯片组型号

| AIDA64                                                     | 设备管理器                                                     |
|:-----------------------------------------------------------|:------------------------------------------------------------------|
| ![](./images/finding-hardware-md/chipset-model-aida64.png) | ![](./images/finding-hardware-md/chipset-model-devicemanager.png) |

* 注意：基于 Intel SoC 的 CPU 会将芯片组及其他功能集成在同一块芯片中，而不是使用独立芯片。这意味着要检测出确切的芯片组会稍微困难一些。

### 键盘、触控板和触摸屏的连接类型

| 设备管理器                                                      |
|:-------------------------------------------------------------------|
| ![](./images/finding-hardware-md/trackpad-model-devicemanager.png) |

遗憾的是，AIDA64 不会提供关于指针设备的任何有用信息，因此我们建议使用设备管理器来查看。

* 你可以在以下项目下找到这些设备：
  * `Human Interface Devices`
  * `Keyboards`
  * `Mice and other Pointer Devices`

* 要查看设备的确切连接类型，请选择指针设备，然后进入 `View -> Device by Connection`。这样就能看清它是通过 PS2、I2C、SMBus、USB 还是其他方式连接的。

根据设备不同，它可能会以多个名称和连接类型出现。需要重点留意的是：

::: details SMBus

这些设备会显示为普通的 PCI 设备，例如 `Synaptics SMBus Driver` 或 `ELAN SMBus Driver`

* Synaptics 设备会同时出现在 PS2 下（显示为 `Synaptics PS2 device`/`Synaptics Pointing Device`）以及 PCI 下（显示为 `Synaptics SMBus Driver`）

![](./images/finding-hardware-md/Windows-SMBus-Device.png)

如你所见，左图中出现了 2 个 Synaptics 设备；但仔细看就会发现，上面的设备是 PS2，下面的则是 SMBus。虽然两种模式下都可以使用触控板，但 SMBus 通常能提供更好的手势支持和更高的精度。

:::

::: details USB

| 按类型列出的设备 | 按连接列出的设备 |
| :--- | :--- |
| ![](./images/finding-hardware-md/USB-trackpad-normal.png) | ![](./images/finding-hardware-md/USB-trackpad-by-connection.png)

这些设备会显示为 `PS2 Compliant Trackpad`；当我们将视图切换为 `Device by Connection` 后，它们也会出现在 USB 下。

:::

::: details I2C

![](./images/finding-hardware-md/i2c-trackpad.png)
这些设备几乎总是显示为 Microsoft HID 设备，但也可能显示为其他触控板。不过，它们始终会出现在 I2C 下。

:::

### 音频编解码器

| AIDA64                                                        | 设备管理器                                                     |
|:--------------------------------------------------------------|:------------------------------------------------------------------|
| ![](./images/finding-hardware-md/audio-controller-aida64.png) | ![](./images/finding-hardware-md/audio-controller-aida64.png.png) |

由于某些 OEM 呈现设备名称的方式，使用设备管理器能获得的最准确信息是 PCI ID（例如 pci 14F1,50F4）。这意味着你需要用 Google 搜索该 ID，才能确定确切的设备 ID；而 AIDA64 能正确显示设备名称，对最终用户来说要方便得多。

### 网络控制器型号

| AIDA64                                                 | 设备管理器                                                |
|:-------------------------------------------------------|:--------------------------------------------------------------|
| ![](./images/finding-hardware-md/nic-model-aida64.png) | ![](./images/finding-hardware-md/nic-model-devicemanager.png) |

由于某些 OEM 呈现设备名称的方式，使用设备管理器能获得的最准确信息是 PCI ID（例如 `PCI\VEN_14E4&DEV_43A0` 对应供应商 ID `14E4` 和设备 ID `43A0`）。这意味着你需要用 Google 搜索该 ID，才能确定确切的设备 ID；不过，AIDA64 能正确显示设备名称，用起来会方便得多。

### 硬盘型号

| AIDA64                                                  | 设备管理器                                                 |
|:--------------------------------------------------------|:---------------------------------------------------------------|
| ![](./images/finding-hardware-md/disk-model-aida64.png) | ![](./images/finding-hardware-md/disk-model-devicemanager.png) |

由于 OEM 没有提供太多硬盘详细信息，你需要用 Google 查一下哪个磁盘型号与所显示的名称相对应。

## 在 Linux 中查找硬件

在 Linux 下查找硬件时，我们会使用几个工具：

* `pciutils`
* `dmidecode`

下面列出了可在终端中运行的命令。幸运的是，大多数 Linux 发行版都预装了这些工具；如果没有，通常可以在发行版的软件包管理器中找到它们。

### CPU 型号

```sh
grep -i "model name" /proc/cpuinfo
```

### GPU 型号

```sh
lspci | grep -i --color "vga\|3d\|2d"
```

### 芯片组型号

```sh
dmidecode -t baseboard
```

### 键盘、触控板和触摸屏的连接类型

```sh
dmesg | grep -i input
```

### 音频编解码器

```sh
aplay -l
```

### 网络控制器型号

基本信息：

```sh
lspci | grep -i network
```

更详细的信息：

```sh
lshw -class network
```

### 硬盘型号

```sh
lshw -class disk -class storage
```

## 使用 OCSysInfo 查找硬件

获取并运行 OCSysInfo 有 2 种方式：

* [预编译的二进制文件](https://github.com/KernelWanderers/OCSysInfo/releases)
* 手动克隆 [仓库](https://github.com/KernelWanderers/OCSysInfo)

::: tip
我们建议你下载 [二进制文件](https://github.com/KernelWanderers/OCSysInfo/releases)，这是最简单、最方便的方式。

如果你想了解如何手动克隆仓库，可以查看 OCSysInfo 的 [简明指南](https://github.com/KernelWanderers/OCSysInfo/tree/main/mini-guide)。
:::

### 发现硬件

::: warning
笔记本用户：在开始之前，建议你断开所有外接 USB 设备，否则可能会收集到含糊或不必要的信息，从而让你产生困惑。
:::

成功安装并运行该应用程序后，你应该会看到以下界面：

![](./images/finding-hardware-md/ocsysinfo-example.png)

到这里，你可以输入 `d` 并按 `ENTER`/`RETURN`；随后，你应该会看到一个类似的界面：

![](./images/finding-hardware-md/ocsysinfo-hwdisc.png)

### CPU 型号

![](./images/finding-hardware-md/cpu-model-ocsysinfo.png)

除了 CPU 型号之外，它还会列出 CPU 的代号、支持的最高 SSE 版本以及是否支持 SSSE3。

### GPU 型号

![](./images/finding-hardware-md/gpu-model-ocsysinfo.png)

在本例中，这台机器有两块 GPU：

* iGPU（Intel UHD Graphics 630）
* dGPU（AMD Radeon R9 390X）

除了型号名称之外，它还会列出 GPU 的代号、ACPI 与 PCI 路径；随着你的黑苹果探索不断深入，这些信息很快就会派上用场。

### 键盘与触控板的连接类型

::: details SMBus 触控板
![](./images/finding-hardware-md/id-smbus-ocsysinfo.png)
触控板：`SMBus` <br /> 键盘：`PS/2`

图片提供者：[ThatCopy](https://github.com/ThatCopy)
:::

::: details I2C 触控板
![](./images/finding-hardware-md/id-i2c-ocsysinfo.png)
触控板：`I2C` <br /> 键盘：`PS/2`

图片提供者：[Mahas](https://github.com/Mahas1)
:::

::: details PS/2 触控板
![](./images/finding-hardware-md/id-ps2-ocsysinfo.png)
触控板：`PS/2` <br /> 键盘：`PS/2`

图片提供者：[Tasty0](https://github.com/Tasty0)
:::

### 音频编解码器

![](./images/finding-hardware-md/audio-codec-ocsysinfo.png)

### 网络型号

![](./images/finding-hardware-md/network-model-ocsysinfo.png)

### 硬盘型号

![](./images/finding-hardware-md/drive-model-ocsysinfo.png)
