# config.plist 设置

现在我们已经准备好了所有的 kext（.kext）、SSDT（.aml）和固件驱动（.efi），你的 USB 应该看起来大致如下：

![Populated EFI folder](../images/installer-guide/opencore-efi-md/populated-efi.png)

* **注意**：你的 USB **看起来会不一样**，每个系统的需求都不同。

## 创建 config.plist

首先，我们从 [OpenCorePkg](https://github.com/acidanthera/OpenCorePkg/releases) 获取 `Sample.plist`，它位于 `Docs` 文件夹下：

![](../images/config/config-universal/sample-location.png)

接下来把它移动到 USB 的 EFI 分区（在 Windows 下会显示为 BOOT）的 `EFI/OC/` 目录下，并重命名为 config.plist：

![](../images/config/config-universal/renamed.png)

## 添加 SSDT、kext 和固件驱动

本指南余下的内容都需要编辑 plist。我们将使用 ProperTree 和 GenSMBIOS 来帮助自动化一些繁琐的工作：

* [ProperTree](https://github.com/corpnewt/ProperTree)
  * 通用 plist 编辑器
* [GenSMBIOS](https://github.com/corpnewt/GenSMBIOS)
  * 用于生成我们的 SMBIOS 数据

接下来，打开 ProperTree 并编辑 config.plist：

* `ProperTree.command`
  * 用于 macOS
  * 小技巧：`Scripts` 文件夹中有一个 `buildapp.command` 工具，可以让你在 macOS 中把 ProperTree 变成独立应用
* `ProperTree.bat`
  * 用于 Windows

ProperTree 运行后，按 **Cmd/Ctrl + O** 并选择 USB 上的 `config.plist` 文件来打开它。

配置打开后，按 **Cmd/Ctrl + Shift + R**，指向你的 EFI/OC 文件夹执行一次“Clean Snapshot”（清理快照）：

* 这会先清除 config.plist 中所有条目，然后把你的所有 SSDT、kext 和固件驱动重新添加到配置中
* **Cmd/Ctrl + R** 是另一种选择，同样会添加所有文件，但如果之前某些条目被设为禁用，它们会保持禁用状态；这在排查问题时很有用，但我们目前不需要

![](../images/config/config-universal/before-snapshot.png)

完成后，你会看到 SSDT、kext 和固件驱动已填充到 config.plist 中：

![](../images/config/config-universal/after-snapshot.png)

* **注意：** 如果弹出“Disable the following kexts with Duplicate CFBundleIdentifiers?”对话框，请点击“Yes”。这是为了确保不会注入重复的 kext，因为有些 kext 可能包含相同的插件（例如 VoodooInput 同时存在于 VoodooPS2 和 VoodooI2C 的插件文件夹中）

![](../images/config/config-universal/duplicate.png)

如果你想让文件整洁一些，可以删除 `#WARNING` 条目。不过它们留着也不会造成任何问题，全凭个人喜好。

::: danger
config.plist 的内容**必须**与 EFI 文件夹中的实际内容一致。如果你删除了某个文件却仍在 config.plist 中保留其条目，OpenCore 会报错并停止启动。

如果做了任何修改，可以使用 ProperTree 中的 OC 快照工具（**Cmd/Ctrl + R**）来更新 config.plist。
:::

## 选择你的平台

现在是重要的部分：选择配置路径。每个平台都有各自特有的 Quirks 需要你去考虑，因此了解自己的硬件非常重要。请根据下面的分类选择：

### Intel 台式机

* 注意：Intel 的 NUC 系列被视为移动硬件，这种情况建议按照 [Intel 笔记本部分](#intel-laptop) 进行配置

| 代号 | 系列 | 发布年代 |
| :--- | :--- | :--- |
| [Yonah、Conroe 与 Penryn](../config.plist/penryn.md) | E8XXX, Q9XXX, [等等 1](https://en.wikipedia.org/wiki/Yonah_(microprocessor)), [等等 2](https://en.wikipedia.org/wiki/Penryn_(microarchitecture)) | 2006-2009 年代 |
| [Lynnfield 与 Clarkdale](../config.plist/clarkdale.md) | 5XX-8XX | 2010 年代 |
| [Sandy Bridge](../config.plist/sandy-bridge.md) | 2XXX | 2011 年代 |
| [Ivy Bridge](../config.plist/ivy-bridge.md) | 3XXX | 2012 年代 |
| [Haswell](../config.plist/haswell.md) | 4XXX | 2013-2014 年代 |
| [Skylake](../config.plist/skylake.md) | 6XXX | 2015-2016 年代 |
| [Kaby Lake](../config.plist/kaby-lake.md) | 7XXX | 2017 年代 |
| [Coffee Lake](../config.plist/coffee-lake.md) | 8XXX-9XXX | 2017-2019 年代 |
| [Comet Lake](../config.plist/comet-lake.md) | 10XXX | 2020 年代 |

<a id="intel-laptop"></a>

### Intel 笔记本

| 代号 | 系列 | 发布年代 |
| :--- | :--- | :--- |
| [Clarksfield 与 Arrandale](../config-laptop.plist/arrandale.md) | 3XX-9XX | 2010 年代 |
| [Sandy Bridge](../config-laptop.plist/sandy-bridge.md) | 2XXX | 2011 年代 |
| [Ivy Bridge](../config-laptop.plist/ivy-bridge.md) | 3XXX | 2012 年代 |
| [Haswell](../config-laptop.plist/haswell.md) | 4XXX | 2013-2014 年代 |
| [Broadwell](../config-laptop.plist/broadwell.md) | 5XXX | 2014-2015 年代 |
| [Skylake](../config-laptop.plist/skylake.md) | 6XXX | 2015-2016 年代 |
| [Kaby Lake 与 Amber Lake](../config-laptop.plist/kaby-lake.md) | 7XXX | 2017 年代 |
| [Coffee Lake 与 Whiskey Lake](../config-laptop.plist/coffee-lake.md) | 8XXX | 2017-2018 年代 |
| [Coffee Lake Plus 与 Comet Lake](../config-laptop.plist/coffee-lake-plus.md) | 9XXX-10XXX | 2019-2020 年代 |
| [Ice Lake](../config-laptop.plist/icelake.md) | 10XXX | 2019-2020 年代 |

### Intel HEDT

本节包括发烧级和服务器级硬件。

| 代号 | 系列 | 发布年代 |
| :--- | :--- | :--- |
| [Nehalem 与 Westmere](../config-HEDT/nehalem.md) | 9XX, X3XXX, X5XXX, [等等 1](https://en.wikipedia.org/wiki/Nehalem_(microarchitecture)), [2](https://en.wikipedia.org/wiki/Westmere_(microarchitecture)) | 2008-2010 年代 |
| [Sandy/Ivy Bridge-E](../config-HEDT/ivy-bridge-e.md) | 3XXX, 4XXX | 2011-2013 年代 |
| [Haswell-E](../config-HEDT/haswell-e.md) | 5XXX | 2014 年代 |
| [Broadwell-E](../config-HEDT/broadwell-e.md) | 6XXX | 2016 年代 |
| [Skylake/Cascade Lake-X/W](../config-HEDT/skylake-x.md) | 7XXX, 9XXX, 10XXX | 2017-2019 年代 |

### AMD

| 代号 | 系列 | 发布年代 |
| :--- | :--- | :--- |
| [Bulldozer/Jaguar](../AMD/fx.md) | [这名字挺奇葩的](https://en.wikipedia.org/wiki/List_of_AMD_processors#Bulldozer_architecture;_Bulldozer,_Piledriver,_Steamroller,_Excavator_(2011%E2%80%932017)) | [当年 AMD 的命名真的很糟糕](https://en.wikipedia.org/wiki/List_of_AMD_processors#Bulldozer_architecture;_Bulldozer,_Piledriver,_Steamroller,_Excavator_(2011%E2%80%932017)) |
| [Zen](../AMD/zen.md) | 1XXX, 2XXX, 3XXX, 5XXX | 2017-2020 年代 |

* 注意：~~Threadripper 第三代（39XX）不受支持，不过第一代和第二代是受支持的~~
  * 最新的 BIOS 和 OpenCore 版本已经解决了这个问题，所有 Threadripper 平台现在都受支持
