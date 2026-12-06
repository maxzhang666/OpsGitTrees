# 文件图标脚本库

图标库和 OpsGitTrees 主脚本在同一 Git 仓库内维护。`src/file-icon-themes/` 的 JSON、来源记录和许可证是唯一资源来源；JS 入口是生成产物，不手工修改，不另建仓库或维护另一套映射。

## 构建与产物

运行 `pnpm build`，先生成主用户脚本，再运行 `scripts/build-file-icon-libraries.mjs`。也可以单独运行该生成工具；可选的目录参数用于将产物写到指定目录，不删除目录内的其他文件。

| 文件 | 内容 |
| --- | --- |
| [material.js](../dist/file-icon-themes/material.js) | 只注册 Material 主题的数据型经典 JS 入口 |
| [atom.js](../dist/file-icon-themes/atom.js) | 只注册 Atom 主题的数据型经典 JS 入口 |
| [manifest.json](../dist/file-icon-themes/manifest.json) | JS 文件长度、SHA-384 完整性值、对应原始数据摘要及来源提交 |
| [LICENSES.txt](../dist/file-icon-themes/LICENSES.txt) | 完整资源许可证；每份 JS 文件头也附有完整声明 |

生成前必须通过现有资源清单的 UTF-8 长度和 SHA-256 校验。产物没有生成时间戳，相同源数据和清单重复构建得到相同字节。

## 引用接口

这是供 `@require` 使用的经典脚本，不是 ES 模块。每份入口扩展当前脚本作用域中的 `OpsGitTreesIconThemes` 命名空间：

- Material 注册 `OpsGitTreesIconThemes.material`。
- Atom 注册 `OpsGitTreesIconThemes.atom`。
- 两份可以按任意顺序加载；只引用一份不会携带另一套主题。

每个主题条目有三个字段：

| 字段 | 含义 |
| --- | --- |
| `sourceRevision` | 原始主题 JSON 所在的固定 Git 提交，不是生成 JS 入口的发布提交 |
| `dataSha256` | 原始主题 JSON 的 SHA-256，不是 JS 文件的完整性值 |
| `data` | 与对应原始 JSON 完全相同的图标、文件名、扩展名、目录及明暗映射 |

库被加载后，消费脚本可以读取已有映射，例如：

```js
const material = OpsGitTreesIconThemes.material.data;
const iconId = material.fileNames['package.json'] ?? material.file;
const svg = material.icons[iconId];
```

入口只提供数据，不请求网络、不调用 GM、不读写存储、不操作 DOM；也不复制 OpsGitTrees 的匹配、渲染和缓存实现。消费方负责自己的匹配与渲染逻辑。

## 发布与校验

将生成的 JS、库清单和许可证一起发布。脚本猫社区库和当前 GitHub 仓库的 jsDelivr 分发均使用这份产物，不另外维护内容。GitHub 分发要固定到**实际包含 JS 产物的完整提交**，不能直接拿 `sourceRevision` 拼接库 URL，也不使用浮动的 `main` 或 `latest`。

引用时使用库清单中对应 JS 的 `integrity`，不要拿 `dataSha256` 代替。远程引用地址必须来自真实发布结果，并先验证文件可下载且摘要匹配；本地构建不会自动上传社区、生成社区库 ID、提交或推送 Git。

### 已发布的 GitHub／jsDelivr 版本

库产物已发布到提交 `c703e7a889ec7ca1821a2d98d1abe99707b59f0c`，两份 CDN 文件均已验证长度与 SHA-384。此为本仓库的 GitHub 分发，不代表已经上传脚本猫社区。

消费脚本在元数据块中按需要选择一条或两条引用：

```js
// @require https://cdn.jsdelivr.net/gh/maxzhang666/OpsGitTrees@c703e7a889ec7ca1821a2d98d1abe99707b59f0c/dist/file-icon-themes/material.js#sha384-SxTz1JzfBTfl89PNbkBOvIuSDa0a0PY4X69bo07faT3NGJN1lw6DyOuub5EvqStr
// @require https://cdn.jsdelivr.net/gh/maxzhang666/OpsGitTrees@c703e7a889ec7ca1821a2d98d1abe99707b59f0c/dist/file-icon-themes/atom.js#sha384-VP5gLxRZOzswmGOb9PkC961A1ioelbdnoyk+XHgwU/MbbGbYIQo3+A6YJXMb5iZD
```

### 已验证的管理器组合

已在 Chrome 158／ScriptCat 1.5.2 中，通过临时本地消费脚本真实引用上述两个带 SHA-384 的 `@require` 地址，未向页面注入库副本或 GM 模拟实现。两套数据均可用，Material 注册 1,188 个、Atom 注册 2,032 个运行时 SVG，来源提交与数据摘要字段匹配。

已检查 `package.json`、TypeScript、Vercel、`src` 目录及通用文件样例的明暗显示，图标为 14px。临时消费脚本验收后已删除，原 OpsGitTrees 脚本未更新；该结果只证明这组经典 JS 库引用可用，不代表其他管理器兼容性或主脚本的 JSON 请求链已完成实机验收。

## 与主脚本的边界

OpsGitTrees 自身仍按选择下载并校验 JSON，不增加 `@require`。因此主脚本仍可在主题资源不可用时立即使用内置默认图标，不依赖这两个 JS 入口才能启动。外部消费方若选择静态 `@require`，不能据此假设它也具有同样的下载失败回退行为。

主题来源、覆盖范围和上游修复见 [资源来源](../src/file-icon-themes/SOURCES.md)。
