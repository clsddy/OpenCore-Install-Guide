---
search: false
---

# Clover Boot Arg 转换

本节主要用于说明哪些 boot-args 已经不再适用。很常见的情况是，用户仍然带着一些遗留参数，这些参数在较新版本的 macOS 中几乎没有实际作用，或者在 OpenCore 中也没什么用处。

这份清单是凭记忆整理的，原作者本人也被这些标志反复出现所困扰。如果你有其他要补充的标志，建议[提交一个 issue](https://github.com/khronokernel/OpenCore-Vanilla-Desktop-Guide/issues)。欢迎一切帮助！

## macOS 标志

**dart=0**：

* 用于禁用 VT-D 支持
* 在 Clover 中，当存在此标志时，它还会从 ACPI 中去掉你的 DMAR 表
* 此标志在 macOS 10.15 Catalina 中还要求禁用 SIP，因此在 OpenCore 中不再推荐使用该标志，取而代之的是 `Kernel -> Quirks -> DisableIoMapper`

**kext-dev-mode=1**：

* 用于允许加载未签名的 kext，该标志仅存在于 Yosemite
* 在较新版本中，需要在 `csr-active-config` NVRAM 变量中翻转 `CSR_ALLOW_UNSIGNED_KEXTS` 位
* 由于 OpenCore 采用的内核注入方式（挂接到预链接内核，prelinked kernel），因此不需要此标志

## Kext 标志

**nvda_drv=1**：用于启用 NVIDIA 的 Web 驱动，在 macOS 10.12 中已不再有效

* 在 Sierra 和 High Sierra 中，此标志实际上变成了 `nvda_drv_vrl=1`

## Chameleon 标志

出于某种原因，人们一直把这些标志沿用到 Clover 中，但它们毫无效果，所以在 OpenCore 中我们真的必须叫停这种做法。

**PCIRootUID=Value**

* 它会把 `Device (PCI0)` 的 `_UID` 设为指定的值，据说在老旧的 AMD GPU 上需要，但是否真的如此还有争议。讽刺的是 Clover 至今仍在使用这个标志，但大多数用户是从 Chameleon 认识它的。[来源](https://github.com/CloverHackyColor/CloverBootloader/blob/81f2b91b1552a4387abaa2c48a210c63d5b6233c/rEFIt_UEFI/Platform/FixBiosDsdt.cpp#L1630-L1674)

**GraphicsEnabler=Yes/No**

* Clover 中的等价功能是 InjectAMD/NVIDIA，但在 OpenCore 中没有同等功能，只能改为使用 [WhateverGreen](https://github.com/acidanthera/WhateverGreen)

**IGPEnabler=Yes/No**

* 思路与 GraphicsEnabler 相同，Clover 的等价项是 InjectIntel，因此要实现同等功能，应使用 [WhateverGreen 的帧缓冲（Framebuffer）补丁](https://github.com/acidanthera/WhateverGreen/blob/master/Manual/FAQ.IntelHD.en.md)

**-f**

* 在 Chameleon 和 Clover 上启用无缓存启动，OpenCore 在 `Kernel -> Scheme -> KernelCache` 下有略微不同的选项，将其设为 `Cacheless`
  * 目前无缓存启动仅支持 OS X 10.6 至 10.9 的 64 位内核
