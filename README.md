<div align="center">

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/icon.svg" alt="OpsGitTrees 图标" width="80" height="80">

<h1>OpsGitTrees</h1>
<h3>GitHub 文件树与路径导航</h3>

<p>浏览仓库目录、查找文件路径，找回上次的阅读位置。</p>

<p>
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/package.json"><img src="https://img.shields.io/github/package-json/v/maxzhang666/OpsGitTrees?label=version&amp;color=blue" alt="Version"></a>
  <a href="https://github.com/maxzhang666/OpsGitTrees"><img src="https://img.shields.io/badge/site-github.com-24292f?logo=github&amp;logoColor=white" alt="Site: github.com"></a>
  <a href="https://scriptcat.org/"><img src="https://img.shields.io/badge/userscript-ScriptCat-0ea5e9" alt="Userscript: ScriptCat"></a>
</p>

<p>
  <strong>简体中文</strong> | <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.en.md">English</a>
</p>

<p>
  <a href="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/dist/opsgittrees.user.js"><strong>安装脚本</strong></a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.md#快速开始">快速开始</a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.md#核心功能">核心功能</a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.md#常见问题">常见问题</a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/issues">问题反馈</a>
</p>

</div>

**脚本负责文件导航，GitHub 负责代码展示。** 在 GitHub 仓库页面添加独立的文件树，默认主动预加载目录索引，不预加载文件内容，也不另做代码编辑器。

## 核心功能

### 浏览与查找

- **目录树导航**：展开、收起目录，点击文件进入 GitHub 原生文件页面；保留 Ctrl / Cmd 点击和中键打开链接的行为。
- **文件名与路径查找**：在仓库目录索引中查找文件名或路径，忽略大小写，以过滤树展示结果，不限于已展开的目录；不搜索代码正文。
- **当前文件定位**：高亮当前文件并自动展开所在路径；点击“定位”可回到当前文件。

### 阅读状态

- **记住阅读位置**：按仓库与分支分别保存目录展开状态和树的滚动位置。
- **跟随站内导航**：随 GitHub 站内导航更新仓库、分支和当前文件状态。

### 界面设置

- **可调整侧栏**：支持收起、拖动调宽并记住设置；可在设置中选择左／右停靠，也可用侧栏底部图标快速换边。底栏收起与换边按钮分居两端，右侧停靠时位置镜像。展开时为对应侧页面预留空间，不遮住代码，保留 GitHub 原生文件树。
- **文件图标主题**：默认图标、Material Icon Theme、Atom Material Icons 三种选择，按文件类型及目录名称显示图标，选择全局保存并跨标签同步。
- **语言与明暗主题**：支持简体中文和 English，默认跟随浏览器语言，也可手动切换；明暗主题跟随 GitHub 页面。

### 仓库访问

- **可选 Token 认证**：公开仓库可匿名使用；配置 Token 后，可读取其授权范围内的仓库目录。

## 界面预览

![OpsGitTrees 文件树导航界面](https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/overview.webp)

浏览目录、过滤文件路径，并定位当前正在阅读的文件。

<details>
<summary>更多截图：侧栏设置与 Token 管理</summary>

**侧栏设置** — 切换语言、快捷键与文件图标主题。

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/settings.webp" alt="OpsGitTrees 侧栏设置" width="320">

**Token 管理** — 配置只读凭据，并单独检查当前仓库的读取权限。

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/token-management.webp" alt="OpsGitTrees Token 管理弹窗" width="640">

</details>

## 安装

1. 安装并启用 [ScriptCat（脚本猫）](https://scriptcat.org/) 浏览器扩展。
2. 点击 [安装脚本](https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/dist/opsgittrees.user.js)，按脚本管理器提示安装。若浏览器只显示脚本文本，可复制完整内容，在脚本猫中新建脚本并保存。
3. 打开或刷新 GitHub 仓库首页、目录页或文件页，即可看到默认停靠左侧的文件导航；之后可在设置中选择右侧，也可使用底部图标快速换边。
4. 若脚本管理器询问跨域请求权限，允许访问 `api.github.com` 以加载目录索引；选择彩色图标主题时还需允许 `cdn.jsdelivr.net`。

公开仓库无需先配置 Token。适用站点为 `github.com`，暂不包含 GitHub Enterprise 自建实例及其他代码托管平台。

## 快速开始

- **浏览文件**：点击目录展开或收起，点击文件在 GitHub 中打开；Ctrl / Cmd 点击或中键可在新标签页打开文件。
- **查找路径**：在顶部输入框输入文件名或路径片段，例如 `package.json`、`src/`；清空输入可返回原来的目录浏览状态。
- **回到当前文件**：点击“定位”，清除查找并展开当前文件所在路径。
- **调整侧栏**：可在设置中选择左侧或右侧，也可点击底部换边图标；收起按钮贴浏览器外沿，换边按钮贴近页面内容，右侧停靠时两者位置镜像。收起入口和调宽边缘也跟随停靠侧。
- **切换语言**：进入“设置 → 语言”，选择“跟随浏览器 / 简体中文 / English”，无需刷新。语言等一般设置会在同一脚本管理器实例的标签页之间同步。
- **切换文件图标**：进入“设置 → 文件图标主题”，选择默认图标、Material Icon Theme 或 Atom Material Icons。选择会全局保存并跨标签同步。
- **管理目录缓存**：在“设置”中查看缓存项数量并手动清除目录缓存；阅读位置、一般设置、Token 和图标主题会保留。

### 快捷键

| 快捷键 | 操作 |
| --- | --- |
| `Alt+Shift+O` | 打开或收起侧栏 |
| `Alt+Shift+F` | 打开侧栏并聚焦文件查找框 |

快捷键默认启用，可在侧栏“设置”中关闭；在输入框或可编辑区域内输入时不会触发。

## Token 配置与隐私

公开仓库无需先配置 Token。需要读取私有仓库，或希望使用认证后的 GitHub API 请求额度时，可配置细粒度个人访问令牌（fine-grained PAT）。

未保存 Token 时匿名请求；**验证并保存后，全部 GitHub API 请求都会使用该 Token，包括公开仓库**，无需另外开启开关。API 使用的账户可以与 GitHub 网页登录账户不同。

> **安全提示：弹窗与 GitHub 页面共享 DOM，页面脚本可能读取输入或回填的 Token；密码遮罩和 Shadow DOM 不构成安全隔离。** 请仅授予所需仓库的只读权限，并设置合理的有效期。

<details>
<summary>创建并配置细粒度 Token（只读）</summary>

1. 打开 GitHub [细粒度 Token 创建页](https://github.com/settings/personal-access-tokens/new)。
2. 在 GitHub 表单中设置 Token 名称和有效期；**Resource owner** 选择目标仓库所属的个人账户或组织。
3. 在 **Repository access** 中选择 **Only select repositories**，并选中需要读取的仓库。
4. 在 **Permissions → Repository permissions** 中将 **Contents** 和 **Metadata** 设为 **Read-only**；其他权限保持 **No access**。无需授予写入、Pull requests 或组织管理权限。
5. 点击 **Generate token** 生成 Token 并复制。把它当作密码妥善保管，不要分享给他人。
6. 返回当前 GitHub 页面，打开侧栏“设置 → GitHub API 认证 → 管理 Token…”，粘贴 Token 并点击“验证并保存”。也可从脚本管理器的“OpsGitTrees：管理 Token…”菜单打开。
7. 保存后点击“检查当前仓库”确认该仓库的读取权限；保存时的身份验证本身不代表当前仓库已获授权。

组织仓库可能要求管理员批准或 SSO 授权。细粒度 Token 一次只能选择一个资源所有者。

</details>

### 凭据与网络请求

**本项目没有服务器，也没有后端。** Token 从浏览器直接发送给 GitHub 官方 API。

- **本地存储**：通过脚本管理器的 GM 存储 API 保存原始 Token 值，不写入 GitHub 页面的 `localStorage` 或 Cookie。页内配置弹窗打开时自动回填已保存的 Token，默认密码遮罩；输入框右侧的眼睛按钮可切换显隐。
- **使用去向**：本脚本仅在验证身份和发起仓库 API 请求时，通过 HTTPS 的 `Authorization` 请求头将 Token 发送给 `api.github.com`。
- **清除与撤销**：“清除本地 Token”会清除本地凭据并使私有缓存失效，**不会在 GitHub 撤销 Token**。如需撤销，请前往 [GitHub Token 管理页](https://github.com/settings/personal-access-tokens)。
- **备份与同步**：脚本管理器的备份／同步功能可能包含已保存的 Token，具体取决于管理器及你的配置，不受本脚本控制。如需只保留在本机，请检查并调整这些设置。
- **主题 CDN**：两套彩色图标主题分别从 jsDelivr 按需下载、校验并缓存。仅在选择彩色主题且无匹配缓存时，匿名请求固定版本的主题 JSON；不向 CDN 发送 Token 或携带仓库信息的业务参数。CDN 可获知网络连接信息和所请求的主题；主包校验内容长度与 SHA-256，不执行远程 JavaScript。

## 常见问题

<details>
<summary>安装后没有出现侧栏？</summary>

确认脚本和脚本管理器已启用，并刷新 GitHub 仓库首页、目录页或文件页。若只是收起了侧栏，点击当前停靠侧的“文件”入口，或使用脚本菜单“OpsGitTrees：打开文件导航”。非代码浏览页面不会显示文件树。

</details>

<details>
<summary>查找不到文件，是否说明文件不存在？</summary>

不一定。大仓库、网络失败或 GitHub API 限流可能导致索引尚未加载完整，请先查看侧栏状态。已加载的路径仍可浏览；出现“继续加载”按钮时，可按状态提示继续。**索引不完整时，查找结果也可能不完整。** 查找只匹配文件名和路径，不搜索代码正文。

</details>

<details>
<summary>网页能打开私有仓库，脚本却提示无权访问？</summary>

脚本通过 GitHub API 读取目录，不直接使用网页登录态代替 API 授权。请检查 Token 的资源所有者、仓库范围、有效期、只读权限以及组织审批或 SSO 状态，并用“检查当前仓库”确认访问权限。

</details>

<details>
<summary>提示执行环境不支持 Token 输入？</summary>

请重新安装本项目提供的完整脚本，保留其中的 content / DOM 隔离配置，再刷新 GitHub 页面；不要自行移除隔离声明。

</details>

<details>
<summary>彩色图标主题加载失败怎么办？</summary>

默认图标始终内置。彩色主题加载期间或失败时使用默认图标，不改变已保存的选择，也不影响文件导航。请检查脚本管理器是否允许连接 `cdn.jsdelivr.net`；切换主题或刷新页面可重试。

</details>

## 当前状态与兼容性

项目仍处于早期阶段。已在真实 ScriptCat 环境验证部分交互；有效 Token 的完整保存／清除流程、真实私有仓库授权，以及其他浏览器和脚本管理器组合尚未完成完整实测，不作全面兼容承诺。

## Roadmap

- [ ] 侧栏内切换分支
- [x] 文件图标风格切换
- [ ] 最近访问文件
- [ ] 固定文件／轻量收藏
- [ ] 更完整的键盘导航
- [ ] 跳转到在线 VS Code
- [ ] PR 导航增强
- [ ] GitHub 连接授权
- [ ] 代码全文搜索／索引
- [ ] 独立代码阅读器
- [ ] 多标签工作区
- [ ] 提交历史与 Blame 增强
- [ ] 更多主题与动画
- [ ] AI 代码解释与总结
- [ ] GitLab、Gitee 等其他平台

## 反馈与参与

遇到问题或有功能建议，欢迎到 [GitHub Issues](https://github.com/maxzhang666/OpsGitTrees/issues) 提交。反馈时请附上脚本版本、浏览器和脚本管理器版本、复现步骤，以及相关截图或错误提示。

欢迎通过 [Pull Request](https://github.com/maxzhang666/OpsGitTrees/pulls) 提交修复或改进。
