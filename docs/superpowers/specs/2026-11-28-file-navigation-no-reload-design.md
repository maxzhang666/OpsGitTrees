# GitHub 文件点击无刷新设计

## 目标

文件树中的普通左键点击应交给 GitHub 当前页面的同文档 History 路由处理，避免因为文件链接位于 Shadow DOM 而触发整页刷新；侧栏搜索、展开状态和滚动位置继续由 OpsGitTrees 保存。

## 方案

侧栏文件行继续使用真实链接，保证 URL、复制链接和浏览器语义不变。普通无修饰左键点击时，侧栏先保存阅读状态并阻止 Shadow DOM 锚点的默认导航，再通过 `history.pushState` 写入同 URL 并派发 `popstate`，让 GitHub 当前页面的路由监听器处理目标页面。GitHub 完成页面更新后，现有 `popstate`、`turbo:load`、`pjax:end` 和 MutationObserver 链路负责重新解析当前文件。

Ctrl/Cmd、Shift、Alt、中键及其他非普通左键不转发，保留浏览器打开新标签页或其他原生行为。若 History API 不可用，回退到浏览器正常 URL 导航，不让页面停留在半更新状态。

## 非目标

不调用未公开的 `window.Turbo` API；不自行 fetch 并替换 GitHub 页面；不改变仓库、分支、文件 URL 格式；不改变侧栏状态持久化协议。

## 验证

新增回归测试模拟 History API 路由：普通文件点击必须创建同文档历史记录并派发 `popstate`，修改键点击不应触发同页转发。通过现有完整测试、类型检查、用户脚本构建和真实 ScriptCat／GitHub 页面点击验证。
