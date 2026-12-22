# 支持本指南

**注意**：本指南由社区维护，并未获得 Acidanthera 的官方认可。请不要拿本指南的问题去打扰 Acidanthera。

想帮助支持本指南？那么有几种方式可以出一份力！

[[toc]]

注意：对于想在经济上给予支持的朋友，我们非常感激，但我们是非营利组织。我们做这件事是为了教学，而不是为了赚钱。如果你有富余的钱，我们强烈建议你捐给慈善机构。如果你一时想不到捐给谁，我们推荐 [Crohn's and Colitis Canada](https://crohnsandcolitis.donorportal.ca/Donation/DonationDetails.aspx?L=en-CA&G=159&F=1097&T=GENER)。

## 通过 Issues 贡献

通过 Issues 贡献非常简单，但有一些规则：

* Issues 标签页只用于讨论指南本身的问题，**不要提交个人的黑苹果问题**。这里不是讨论安装问题的地方。
* 如果是错别字或需要更清楚的说明，请注明是哪个页面。希望不要让我们像寻宝一样到处找你所说的问题在哪。

你可以在下面找到 bug 追踪器：[Bugtracker](https://github.com/dortania/bugtracker)

## 通过 PR 贡献

通过 PR 贡献时的一些准则：

* 请动动脑子。
* 校对一下你提交的内容。
* 如果我们认为内容不合适或信息不准确，可以拒绝 Pull Request。不过我们一般会告知拒绝原因，或者要求你修改。
  * 对于较大的提交，我们也希望你能提供信息来源，这样我们更容易验证你提供的信息是否有效
* 图片必须托管在仓库本地，放在 `../images/` 文件夹下
* 你的 PR 必须通过 markdown lint 检查，并修复所有问题。
* 总的来说，请尽量避免使用“非 Acidanthera”的工具。我们通常希望避免使用第三方工具——如果真的没有别的办法，才可以给出链接。
  * 明确禁止的工具：
    * UniBeast、MultiBeast 和 KextBeast
      * 更多信息见：[Tonymacx86-stance](https://github.com/khronokernel/Tonymcx86-stance)
    * TransMac
      * 以把 USB 盘做坏而闻名
    * Niresh 安装程序
      * 我们希望指南远离盗版

### 如何贡献

测试你的提交并确保格式正确的最佳方式，是下载 Node.js，然后运行 `npm install` 安装依赖。运行 `npm run dev` 时，它会启动一个本地 Web 服务器，你可以访问它查看所做的修改。`npm test` 也会把格式和拼写检查的错误抛给你。如果你想让 `markdownlint` 自动尝试修复 lint 问题，请运行 `npm run fix-lint`。

简单的分步说明：

* [Fork 本仓库](https://github.com/dortania/OpenCore-Install-Guide/fork/)
* 安装所需的工具：
  * [Node.js](https://nodejs.org/)
* 做出你的修改。
* 构建站点：
  * `npm install`（安装所有必需的插件）
  * `npm run dev`（预览站点）
    * 可在 `http://localhost:8080` 访问
* 检查 lint 和拼写：
  * `npm test`
  * `npm run lint` 和 `npm run spellcheck`（分别运行各项检查）
  * `npm run fix-lint`（自动修复潜在问题）
  * 对于默认拼写检查不认识的词，请将它们添加到 [dictionary.txt](./dictionary/dictionary.txt) 并运行 `npm run sort-dict`

### 小技巧

一些能让贡献更轻松的工具：

* [Visual Studio Code](https://code.visualstudio.com)
* [Typora](https://typora.io)，用于实时渲染 Markdown。
* [TextMate](https://macromates.com)，用于轻松而强大的批量查找/替换。
* [GitHub Desktop](https://desktop.github.com)，提供更友好的图形界面。

## 通过翻译贡献

虽然 Dortania 的指南主要基于英文，但我们知道世界上还有很多其他语言，并不是所有人都精通英语。如果你想帮助把我们的指南翻译成其他语言，我们非常乐意支持你。

主要需要记住的几点：

* 翻译必须是独立的 fork，不会被合并进 Dortania 的指南
* fork 必须表明它们是 Dortania 指南的翻译，而非官方版本
* fork 还必须遵守我们的 [许可证](LICENSE.md)

只要满足以上几点，你就可以自由地托管你的翻译，完全没有问题！Dortania 的站点使用 [VuePress](https://vuepress.vuejs.org) 构建，借助 [GitHub Actions](https://github.com/features/actions) 完成部署，最终托管在 [GitHub Pages](https://pages.github.com) 上，因此托管你自己的翻译不会产生任何费用。

如果你对翻译或托管有任何疑问或顾虑，欢迎在 [Bugtracker](https://github.com/dortania/bugtracker) 上联系我们。

目前已知的翻译：

* [InyextcionES](https://github.com/InyextcionES/OpenCore-Install-Guide)（西班牙语）
* [macOS86](https://macos86.gitbook.io/guida-opencore/)（意大利语，已不再维护）
* [Technopat](https://www.technopat.net/sosyal/konu/opencore-ile-macos-kurulum-rehberi.963661/)（土耳其语）
* [ThrRip](https://github.com/ThrRip/OpenCore-Install-Guide)（中文，已不再维护）
* [sumingyd](https://github.com/sumingyd/OpenCore-Install-Guide)（中文）
* [Shijuro](https://github.com/shijuro/OpenCore-Install-Guide)（俄语）
* [viOpenCore](https://github.com/viOpenCore/OpenCore-Install-Guide)（越南语）

另外请注意，这些翻译受译者个人偏好、翻译改动以及人为错误的影响。阅读时请记住，它们已不再是 Dortania 的官方指南。
