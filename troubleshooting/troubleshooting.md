# 常见故障排查

本节面向在启动 OpenCore、macOS 时遇到问题，或在 macOS 系统内部遇到问题的用户。如果你不清楚自己究竟卡在 macOS 启动过程的哪个位置，阅读 [macOS 启动过程](../troubleshooting/boot.md) 页面可以帮助你理清思路。

**如果你的问题没有在下面列出，请阅读 OpenCore 官方文档：[Configuration.pdf](https://github.com/acidanthera/OpenCorePkg/blob/master/Docs/Configuration.pdf)**。该文档更深入地讲解了 OpenCore 的工作原理，并包含关于所有受支持 Quirks 的更详细信息。

## 目录

如果你不确定当前卡在哪里，请参见：[理解 macOS 启动过程](../troubleshooting/boot.md)

* [OpenCore 启动问题](./extended/opencore-issues.md)
  * 本节涉及启动实际的 USB 并进入 OpenCore 选择器的过程。选择器之后的任何内容，比如启动 macOS，请见下文
* [内核空间问题](./extended/kernel-issues.md)
  * 涵盖从你在 OpenCore 菜单中选择 macOS 开始，到 Apple 标志和安装程序图形界面加载之前，早期启动阶段可能出现的各种问题
* [用户空间问题](./extended/userspace-issues.md)
  * 涵盖从加载 macOS 图形界面到将 macOS 安装到磁盘上的整个过程
* [安装后问题](./extended/post-issues.md)
  * 涵盖 macOS 已安装完成并完全启动之后遇到的问题
* [其他杂项问题](./extended/misc-issues.md)
  * 涵盖 macOS 安装之后的问题，或与其他操作系统相关的问题
