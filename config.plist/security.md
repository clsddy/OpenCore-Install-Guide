# Apple Secure Boot（Apple 安全启动）

config.plist 中的这些设置会限制 OpenCore 可以引导哪些 macOS 版本。在引导你的 USB 启动盘之前，最好快速检查一下。

## Misc

### 安全设置（Security）-> SecureBootModel

OpenCore 默认启用了 [Apple Secure Boot](https://dortania.github.io/OpenCore-Post-Install/universal/security/applesecureboot.html#what-is-apple-secure-boot)。
这会启用一些安全特性，例如校验 macOS 的 `boot.efi`，其副作用是限制 OpenCore 能够引导的 macOS 版本。

* Sonoma 到 Tahoe（14.4 - 26.x）：为了能够更新，请设为 `Disabled`。更多信息请查看 [Tahoe](../extras/tahoe.md) 的 `OTA Updates` 小节。
* Big Sur 到 Sonoma（11.0 - 14.3）：推荐值为 `Default`。
* High Sierra 到 Catalina（10.13-10.15）：
  * 如果你的机型不在下表中，请设为 `Disabled`。
  * 如果使用 NVIDIA Web 驱动，请设为 `Disabled`。
  * 如果你的机型在表中，请把最低版本与你正在安装的版本进行比较。如果你的安装程序版本低于你的 SMBIOS 所对应的最低版本，请禁用此项。
* Sierra 及更低版本（10.4-10.12）：此设置不起作用。
* 如果要引导多个版本，你可能需要把值设为 `Disabled`。
  * 例如，一台非 T2 的 SMBIOS 要同时引导 High Sierra 和 Big Sur，就需要禁用此项。
  * 而 T2 的 SMBIOS 则会受限于下表所列的最低版本。

::: details T2 Mac 机型

| SMBIOS                                              | 最低 macOS 版本 |
| :---                                                | :---                  |
| iMacPro1,1 (December 2017)                          | 10.13.2 (17C2111)     |
| MacBookPro15,1 (July 2018)                          | 10.13.6 (17G2112)     |
| MacBookPro15,2 (July 2018)                          | 10.13.6 (17G2112)     |
| Macmini8,1 (October 2018)                           | 10.14 (18A2063)       |
| MacBookAir8,1 (October 2018)                        | 10.14.1 (18B2084)     |
| MacBookPro15,3 (May 2019)                           | 10.14.5 (18F132)      |
| MacBookPro15,4 (July 2019)                          | 10.14.5 (18F2058)     |
| MacBookAir8,2 (July 2019)                           | 10.14.5 (18F2058)     |
| MacBookPro16,1 (November 2019)                      | 10.15.1 (19B2093)     |
| MacPro7,1 (December 2019)                           | 10.15.1 (19B88)       |
| MacBookAir9,1 (March 2020)                          | 10.15.3 (19D2064)     |
| MacBookPro16,2 (May 2020)                           | 10.15.4 (19E2269)     |
| MacBookPro16,3 (May 2020)                           | 10.15.4 (19E2265)     |
| MacBookPro16,4 (June 2020)                          | 10.15.5 (19F96)       |
| iMac20,1 (August 2020)                              | 10.15.6 (19G2005)     |
| iMac20,2 (August 2020)                              | 10.15.6 (19G2005)     |

:::

# 完成以上所有步骤后，前往 [安装页面](../installation/installation-process.md)
