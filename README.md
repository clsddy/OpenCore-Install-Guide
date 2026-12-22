---
home: true
heroImage: /dortania-logo-clear.png
heroText: Dortania 的 OpenCore 安装指南
actionText: 开始入门→
actionLink: prerequisites.md

meta:
- name: description
  content: 当前支持的版本 1.0.6
---

# 什么是 OpenCore，本指南适合谁

> **非官方翻译声明**：本仓库是 [Dortania 的 OpenCore 安装指南](https://github.com/dortania/OpenCore-Install-Guide) 的简体中文翻译，**并非 Dortania 官方版本**。原指南由 Dortania 社区编写；本译文遵循 [CC BY-NC-SA 4.0](LICENSE.md) 许可证。

OpenCore 就是我们所说的“引导加载程序（boot loader）”——它是一段复杂的软件，我们用它来为 macOS 准备系统，具体来说就是向 macOS 注入新的数据，例如 SMBIOS、ACPI 表和 kext。这个工具与 Clover 等工具的不同之处在于，它在设计时就考虑到了安全性和质量，使我们能够使用真 Mac 上才有的许多安全特性，例如[系统完整性保护](https://support.apple.com/en-ca/HT204899)和 [FileVault](https://support.apple.com/en-ca/HT204837)。更深入的介绍可以在这里找到：[为什么选择 OpenCore 而不是 Clover 等工具](why-oc.md)

本指南主要聚焦于两件事：

* 在基于 X86 的 PC 上安装 macOS
* 讲解你的黑苹果为何能正常工作的原理

正因如此，你需要具备阅读、学习和自行搜索（哪怕是求助 Google）的能力。这可不是简单的一键安装。

请记住，OpenCore 仍然较新，目前仍处于 beta 阶段。虽然它相当稳定——可以说在几乎所有方面都比 Clover 稳定得多——但它仍在被频繁更新，因此配置内容也经常变动（例如新的 quirk 取代旧的 quirk）。

最后，遇到问题的用户可以访问 [r/Hackintosh subreddit](https://www.reddit.com/r/hackintosh/) 和 [r/Hackintosh Discord](https://discord.gg/u8V7N5C) 获取更多帮助。
