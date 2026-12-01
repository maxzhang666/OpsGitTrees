# 技术选型

状态：首版已有 TypeScript 实现、pnpm 锁文件及自包含生产脚本。逻辑检查、生产构建和下述浏览器表面验证已运行；已在真实 ScriptCat 安装并验证部分行为，私有仓库和原定兼容矩阵仍待验收，不能将单一环境结果解释为所有组合受支持。

产品范围见 [产品需求](requirements.md)，授权边界见 [仓库授权](authentication.md)。
模块边界、数据流程与工程初值见 [技术设计](architecture.md)，实施顺序见 [开发计划](development-plan.md)。

## 技术基线

| 领域 | 选型 | 原因与边界 |
|---|---|---|
| 语言 | TypeScript，开启严格检查 | 明确仓库上下文、目录索引、加载与错误状态，减少上下文混用 |
| 构建 | Vite + vite-plugin-monkey | 复用油猴开发、元信息生成和用户脚本打包能力，不自建构建体系 |
| 包管理 | pnpm + pnpm-lock.yaml | 使用用户级共享 store，保持项目依赖声明与安装可复现 |
| 界面 | 原生 DOM + TypeScript | 当前界面集中在文件导航，不默认引入 UI 框架或组件库 |
| 样式 | 原生 CSS + CSS 变量 | 实现布局和明暗主题，不引入 Tailwind 或皮肤系统 |
| 样式隔离 | Shadow DOM | 减少与 GitHub 样式相互干扰；不是凭据安全边界 |
| 请求 | GM.xmlHttpRequest + GitHub REST API | 使用脚本管理器的请求能力，支持显式 PAT、响应头读取及取消请求 |
| 设置与凭据 | GM.getValue / GM.setValue 等 GM 存储 API | 使用脚本管理器存储，不放进 GitHub 页面的 localStorage |
| 目录缓存 | 内存索引 + 有容量边界的 GM 持久化缓存 | 先保持存储方案简单，性能和容量需要实测 |
| 状态组织 | 普通 TypeScript 对象与模块 | 分开组织数据获取、树索引、页面适配和界面更新，不引入状态管理框架 |
| 逻辑验证 | Vitest | 覆盖关键行为与不确定边界，不用模拟环境冒充真实脚本管理器 |
| 分发 | 单个自包含 .user.js | 打包代码和样式，不依赖运行时 CDN、远程 @require 或产品后端 |

## 包管理约定

- 统一使用 pnpm 管理项目依赖与运行开发、构建和测试命令，不继续采用此前建议的 npm。
- 沿用开发环境现有的用户级共享 pnpm store；项目不另建下载缓存，也不单独覆盖 store 路径。
- 不为包缓存创建项目级 store-dir 配置，不将开发者机器上的绝对缓存路径写进仓库。
- 实施时由项目的 package.json 声明依赖，并提交生成的 pnpm-lock.yaml；不并存其他包管理器的锁文件。
- 共享 store 不等于全局安装依赖；TypeScript、Vite、vite-plugin-monkey、Vitest 仍作为项目开发依赖管理，不依赖机器上全局安装的工具版本。
- 项目仍会正常生成 node_modules 及 pnpm 的链接／虚拟 store 结构；不为“使用全局缓存”而手工复制包、跳过项目安装或改变依赖解析方式。
- pnpm 依据文件系统能力从共享 store 链接、克隆或复制文件，不能将共享 store 理解为任何环境下都保证零复制。

## 构建与运行

开发依赖和用户运行时依赖分开评估：完善的本地构建工具不等于发布脚本包含整套构建工具。

- 开发阶段可运行 Vite 本地开发服务器；它不是用户使用产品时需要部署的后端。
- 发布产物为一个可由脚本管理器安装的 .user.js，正常运行不需要开发服务器。
- 生产脚本不通过远程 @require 加载库，也不依赖运行时 CDN。
- 不在脚本中硬编码用户 PAT、应用 secret 或开发机器的路径。
- 具体依赖版本需按 Vite 与插件等工具的兼容关系选定并锁定，不无条件追随各依赖的最新版本。

## 界面与数据

选择原生 DOM 是为了控制依赖和节点更新，不是把全部逻辑堆在一个脚本文件中。

- 数据获取、目录索引、页面适配、界面更新按职责组织，不建设通用插件系统或组件框架。
- 目录树与文件名／路径查找复用同一份索引；加载规则见 [目录预加载](directory-preloading.md)。
- 预加载整个目录索引，不等于一次创建整仓库的 DOM；只渲染当前展开、需要展示的部分。
- 页面适配集中处理 GitHub 站内导航和主题变化，避免把页面结构依赖散落在业务模块中。
- Shadow DOM 只隔离样式。Token 配置使用页内弹窗，新输入及回填的已存 Token 与 GitHub 共享 DOM，页面脚本可读取；默认遮罩，输入框内右侧眼睛按钮切换显隐。提交／关闭时清空，不写入页面存储、侧栏状态或日志。

## 请求与存储

- GitHub 读取接口通过一个小型请求模块调用，不引入 Axios、Octokit 或通用网络框架。
- 只申请实际使用的 GM 能力和目标域名权限，不使用 @connect * 扩大网络权限。
- 目录请求直接发往 GitHub，授权与凭据使用遵循 [仓库授权](authentication.md)；不引入项目授权后端。
- 目录索引按仓库和实际版本缓存，不在每次展开目录时重写整份持久化索引。
- GM 存储不是加密保险箱，仍需明确凭据保存、清除、过期和错误提示的具体行为。
- 当前逻辑预算为总计 16 MiB，无单记录大小门槛；超出时完整内存索引继续可用。真实 GM 存储序列化／传输成本尚未测得，JSON 成本单列在下方，不冒充 GM 成本。
- 当前不引入 IndexedDB、Dexie 或压缩库。只有实际数据证明现有方案无法满足需求时，才重新评估存储复杂度，而不是提前引入第二套方案。

## 验证与兼容

- 使用 Vitest 验证树索引、路径处理和缓存完整性等关键逻辑；用例围绕消费者可见行为与不确定边界设计。
- 在真实脚本管理器中验证安装权限、PAT 请求、站内导航和侧栏行为，不能仅在普通网页中模拟 GM API 就宣称兼容。
- 桌面 Chrome、Edge、Firefox 为兼容目标，优先验证 Tampermonkey 与 Violentmonkey；这些是目标，不是已通过验证的支持声明。
- 最低浏览器／脚本管理器版本、具体兼容矩阵、性能指标和大仓库渲染策略需要在实现验证中确定。

## 本次实现与验证记录

### 可恢复目录缓存（本轮）

- 任务 1–4 的窄检查：任务 1 为 `storage.test.ts`、`github.test.ts`、`navigation.test.ts` 共 92 项；任务 2 为 storage／credentials 33 项；任务 3 preload 25 项；任务 4 navigation／storage／preload／github 135 项并通过 `pnpm typecheck`。这些是分阶段证据，不累加为互不重复的全套总数。
- 一次性受控 GM 适配器检查：写入 UTF-8 JSON 大于 4 MiB 且小于 16 MiB 的合法目录响应；在新 preload 实例恢复 9004 条路径，确认刷新恢复不发 Tree HTTP 请求。该结果不证明真实 ScriptCat 的写入确认、物理存储、跨标签管理器竞态或耗时。
- 历史记录：早先一次安装请求后元数据仍为旧版本，故当时记为未确认；该中间状态已由下述用户批准的后续更新取代。
- 空树修正：只对规范 SHA `4b825dc642cb6eb9a060e54bf8d69288fbee4904` 跳过根 Tree 请求，测试确认零条目、根 children 为空、pending 为 0；不同 SHA 返回 404 时仍失败。`pnpm test` 8 个文件／167 项通过，`pnpm typecheck` 无诊断；`pnpm build` 成功，`dist/opsgittrees.user.js` 为 128.30 kB（gzip 34.74 kB）。
- 用户批准后，`sctl install` 更新原 UUID `05d455de-eb49-4bc6-935c-f4d519f8aa89`；`sctl get` 确认已更新且 enabled，更新时间 `2026-11-27T01:43:17.234Z`。环境：Chrome 156、ScriptCat 1.5.2、sctl 0.4.1。
- 实际通过 GitHub 分支选择器从 main 切到 `feat/initial-userscript`，侧栏显示 `0 个路径 · 完整` 和无文件状态；切回 main 显示 `58 个路径 · 完整`。打开并刷新 `package.json` 后仍选中当前位置。未验证管理器侧 API 计数、真实 GM 存储开销、跨版本标签、私有仓库授权及其他浏览器／管理器组合。

### 构建与安装

- 工具链：Node 22.22.0、pnpm 10.30.3、TypeScript 7.0.2、Vite 8.3.8、vite-plugin-monkey 8.1.1、Vitest 5.1.1、jsdom 26.1.0；版本已固定在 package.json 与 pnpm-lock.yaml，沿用用户共享 store。
- 图标库固定为 Lucide 1.80.0，`src/icons.ts` 仅导入实际使用的 14 个图标（含 loading），供侧栏和 Token 弹窗共用，无 CDN、远程字体或整库运行时扫描。
- 历次构建与测试证据按修订保留在下方记录。B 方案运行 `tests/navigation.test.ts`、`tests/credential-window.test.ts`，28 项全部通过，`pnpm typecheck` 成功。随后 GitHub 配色版仅调整 CSS，`pnpm build` 成功，并以真实 ScriptCat 运行时验证配色，未重跑逻辑测试。
- 当前侧栏采用树区域整体 loading、树内错误／限流提示、单行品牌／状态底栏和仓库／分支两行工具栏，继承 GitHub 主题；设置和仓库权限检查集中于管理弹窗。生产包无运行时框架、CDN、远程 `@require` 或项目后端。
- Lucide／品牌底栏版运行 `tests/navigation.test.ts`、`tests/credential-window.test.ts`，31 项全部通过；类型检查与构建成功，并检查最终脚本保留完整图库许可、元数据位于文件开头、无远程 `@require`。已通过 sctl 更新原 ScriptCat UUID，返回 enabled；真实页面验证 320px 浅色与 200px 深色布局，无底栏重叠或水平溢出，品牌与状态区总高 42px。设置开关、Token 弹窗关闭／眼睛图标、底部收起与重新展开均正常；Token 保持遮罩，未修改真实凭据。截图已查看，最终恢复 320px、浅色、README 高亮及完整索引状态。
- `dist/` 纳入版本管理。源码变更后运行 `pnpm build`，将 `dist/opsgittrees.user.js` 和相关源码一起提交，安装者无需自行构建。发布构建使用 `minify: false`，不压缩、不混淆，保留正常缩进、函数名和 Unicode 文本。
- 限流／失败提示修订将原因、重试时间和匿名认证说明放入树区域；恢复前禁用继续加载，已有路径保持可浏览。主额度重置与二级限流等待分开处理，识别没有 Retry-After 的二级限流 403，不把它当成权限错误。相关 6 项断言／用例先验证失败，再实现；`tests/navigation.test.ts`、`tests/github.test.ts` 与 `tests/preload.test.ts` 共 50 项通过，类型检查、构建及产物语法检查通过。
- 本次 `sctl install` 更新原 UUID 并正常返回 enabled；真实登录页仍显示 `490 个路径 · 完整`，错误区在成功状态隐藏，文件树无水平溢出。另以真实组件及源 CSS 生成隔离布局预览，检查了 320px 浅色匿名限流、200px 深色部分目录和英文网络失败，已查看截图；这些预览是受控数据，不是真实 GitHub 限流响应，未主动耗尽 API 额度或修改真实凭据。临时预览脚本已删除。
- 登录态上下文适配新增首页、目录页和文件页 3 项回归，覆盖斜杠分支、文件链接与弹窗内仓库检查；先验证失败，再补齐同源 JSON 上下文解析。`tests/page.test.ts` 与 `tests/navigation.test.ts` 共 41 项通过，类型检查、构建和生产脚本语法检查通过。
- 本次 ScriptCat 更新命令退出码为 2（operation voided or timed out），但原 UUID 的更新时间已推进且保持 enabled；没有盲目重装或把异常回执记为成功。首次实机验收因浏览器 `ERR_CONNECTION_CLOSED` 中断，网络恢复后完成下述验收；未修改代理、登录状态或真实 Token。
- 网络恢复后，在 Chrome 156／ScriptCat 1.5.2 的真实登录态新结构页面（无 code-view 嵌入 JSON）确认新版实际生效：显示 `490 个路径 · 完整`，README 正确定位；通过文件树点击 `package.json` 后页面跳转及高亮同步，`aria-busy` 为 false。已查看实机截图；原安装命令的异常回执仍单独保留，不改记为成功。
- 整体 loading／单行底栏版新增“已有路径时不被后台加载阻挡”和“失败后停止 loading、重试可重新开始”两项回归测试：先验证失败，再实现；全量 77 项测试、类型检查、构建及产物检查通过。真实 ScriptCat 更新返回 enabled；观察到首次加载时树区域整体 busy、20px 旋转图标及提示，数据可用后自动消失。320px 浅色和 200px 深色侧栏的底栏均为 27px，比此前减少 15px；品牌、状态同一行，窄宽度状态省略且保留完整悬停提示，无水平溢出。已查看完成态明暗截图，最终恢复 320px 浅色 README 页面。
- Token 操作归位包已通过 sctl 更新原 ScriptCat UUID 并返回 enabled。实机设置页只剩“管理 Token…”和“返回文件”按钮；弹窗内显示检查已存 Token、检查当前仓库和清除本地 Token。实际点击仓库检查后，成功结果“已验证仓库读取权限。”显示于弹窗，侧栏没有重复结果。截图已查看，Token 保持遮罩；清除通过模拟 GM 的实际弹窗按钮测试验证，未清除用户真实凭据。
- 本地安装：运行 `pnpm install --frozen-lockfile && pnpm build`，再将上述 `.user.js` 导入用户选择的脚本管理器。首次进入仓库主动加载；未配置 Token 时匿名，已验证并保存的 Token 默认用于全部 GitHub API 请求。侧栏“管理 Token”或同名管理器菜单打开页内密码弹窗，不开新窗口／标签；输入框与 GitHub 共享 DOM。
- ScriptCat 可使用已配对的 `sctl install dist/opsgittrees.user.js` 安装，并由用户在浏览器中确认外部接入请求。ScriptCat「工具 → 本地备份 → 导入文件」用于配置／备份，不用于安装 `.user.js`；无需修改确认策略。
- 默认 `Alt+Shift+O` 收起／打开、`Alt+Shift+F` 聚焦查找；设置可禁用，开关下方常驻显示按键与用途。UI 文案精简只移除布局／设计理由的元说明，保留功能解释和必要操作指引。用户运行生产脚本不需要构建服务器，`pnpm dev` 只用于本地开发。
- 设置精简包已通过 sctl 更新到原 ScriptCat UUID 并返回 enabled；实机查看中英文设置及 Token 弹窗，删除冗长介绍、重复链接、自动回填说明和空闲提示，保留短权限／安全提示。实际检查已存 Token 后成功反馈可见，回填仍为密码遮罩；未写入或清除真实凭据。截图已查看，最终恢复跟随浏览器的中文设置页。
- B 方案最终包已通过 sctl 更新原 ScriptCat UUID 并返回 enabled。真实 GitHub 页面测得侧栏 320px、活动栏 34px、文件行高 24px，页面让出 320px，无水平溢出；保留 GitHub 原生文件树。
- B 方案实机交互：搜索 `src` 后往返设置和文件页，查询、已渲染路径及滚动位置一致；定位当前 README、目录整行展开／收起、普通点击打开 `package.json` 并同步高亮、切回 README 均通过。快捷键开关可关闭并重新启用，最终恢复原启用状态及跟随浏览器的中文界面。
- 已查看浅色中文文件树与 Token 弹窗、深色文件树及深色英文设置与 Token 弹窗截图。深色通过 CDP 模拟系统配色偏好触发真实主题监听，未修改页面主题 DOM，结束前已取消模拟。Token 输入保持密码遮罩，实际检查已存 Token 返回身份验证成功，Esc 和关闭按钮均能关闭弹窗；未更改或清除真实 Token。
- GitHub 配色版仅修改 `src/style.css` 与 `src/credential-window.css`：直接使用宿主 GitHub 的背景、前景、边框、透明控件、目录图标、按钮和浮层色值，保留旧变量与明暗回退。真实浅色／深色主题共 60 项计算色值比对全部匹配；已查看文件树与 Token 弹窗的四张截图。侧栏仍为 320px、活动栏 34px、文件行高 24px，无水平溢出；弹窗打开期间切换系统主题也立即跟随。其他 GitHub 主题及其他浏览器未在本次实测。
- 此次 sctl 安装请求返回退出码 2（`operation voided or timed out`），但随后只读元数据显示原脚本更新时间已更新且 enabled=true；刷新真实 GitHub 页面后确认新包的原生主题变量样式已经执行，未盲目重装。已通过 `report_issue` 上报命令回执与实际结果不一致。结束前取消主题模拟、关闭弹窗并返回文件树，未修改或清除 Token。
- 紧凑顶部栏修订运行 `tests/navigation.test.ts`、`tests/credential-window.test.ts`，29 项全部通过，`pnpm typecheck` 与 `pnpm build` 成功。覆盖搜索按需展开、活动查询不被隐藏、Esc 清空／收起、恢复查询及设置往返保留阅读位置。
- 紧凑栏已在真实 ScriptCat 页面执行：移除左侧活动栏，树顶部占用从 110px 降至 34px；默认 320px 侧栏及最小 200px 宽度均无水平溢出，最小宽度下顶部按钮仍完整可见。按钮、下拉框和 Token 输入框实测圆角均为 6px。真实 490 路径完整索引中搜索 `src`，往返设置后查询、渲染路径与滚动位置一致；两次 Esc 和 `Alt+Shift+F` 的展开／聚焦行为均通过。已查看浅色文件树、深色文件树与深色 Token 弹窗截图，结束前恢复 320px、取消主题模拟并返回当前 README；未修改或清除真实 Token。
- 本次安装命令再次返回退出码 2，但原脚本元数据更新时间已更新且 enabled=true，刷新后的 `.search-toggle`、34px 顶部栏及实际交互确认新生产包已生效；未重复安装，也未把超时回执记作成功回执。已上报命令回执与实际安装结果不一致。
- 两行顶部栏修订运行 `tests/navigation.test.ts`、`tests/credential-window.test.ts` 与 `tests/storage.test.ts`，37 项全部通过，`pnpm typecheck` 与 `pnpm build` 成功。新增仓库链接随代码／空仓库上下文更新、未解析页面清除旧链接的回归；导航状态往返测试改为通过设置关闭按钮返回，不再依赖已移除的文件图标。
- 实机验收中发现较早的设置写入回执可能重新收起刚展开的侧栏；延迟 GM 写入的真实应用回归先复现失败，再验证修复通过。单页设置写入现串行执行，已提交但未确认的字段继续保留在待保存补丁中；回执只清理仍与该次提交相同的字段，更新的本地选择继续覆盖旧通知并在随后保存。失败仍显示原有提示，不增加自动重试循环。
- 两行版实机：顶部为两行共 60px，分支仅展示；收起按钮位于贴合视口底部的 26px 状态区。实际点击仓库名进入仓库首页，Cmd 点击 owner 在新标签进入所有者主页且原页不跳转。200px 最小宽度下链接和顶部／底部按钮均不溢出，已查看浅色及深色截图；搜索 `src` 后往返设置、收起再展开，查询、93px 滚动位置和渲染路径均一致。
- 保存竞态修复已在两个真实 ScriptCat 标签页验证：底部收起／展开同步，第一标签改英语、第二标签调宽后两字段均保留；恢复偏好并刷新后仍为 320px、跟随浏览器中文、展开状态。最终包安装回执为退出码 2，但原启用脚本更新时间为 `2026-11-26T04:03:16.683Z`，晚于本次构建，刷新后的真实交互确认新版已执行；未盲目重装，异常回执已上报。结束前关闭测试标签、取消主题模拟、清空测试查询并返回 README，未修改真实 Token。

### 已观察的浏览器表面

环境为 macOS 上 Ego Lite 2.2.1，UA 标识 Chrome/156.0.0.0；不是 Chrome 正式发行版的兼容声明。使用**真实生产包 + CDP 隔离世界中的一次性 GM 传输／存储适配器**，匿名请求真实 GitHub API；不是在 Tampermonkey／Violentmonkey 中安装，不能证明管理器隔离、重定向或 GM 持久化能力。

- 从真实 GitHub 首页、目录、文件与空仓库确认页面字段；URL 与嵌入数据不一致时补读当前 HTML，不猜 ref。
- `lisonge/vite-plugin-monkey` 取得 490 条完整索引：冷启动 3 次 API 请求（元数据、commit、递归 tree）。首次冷启动总耗时未可靠采集，不报告为性能数据。
- 适配器中保留同版本完整快照后重新初始化，仅 2 次访问验证请求、没有 tree 请求；本次单次总耗时约 3408 ms，受真实网络影响，不代表 GM 或稳定性能指标。
- 实际点击目录不改变页面 URL；搜索 `website` 时保留目录但不自动展开其子树，同时显示另一处匹配的 `.github/workflows/website.yml` 及祖先。
- 实际从过滤树打开 README，GitHub 展示文件、当前项高亮且查询仍为 `README.md`；截图中脚本树与 GitHub 原生 Files 树同时可见。
- 实际 Cmd 点击与中键均打开对应 README 文件的新标签；原页面不跳转。实际关闭快捷键后 Alt+Shift+O 不收起侧栏，入口条仍可重开。
- 实际观察 280 px 展开占位、24 px 收起入口、720 px 窗口不自动收起／覆盖、进入 Issues 解除占位、返回代码页重新启用，以及系统明暗主题变化。
- 实际合成树中，隐藏后的 DOM scrollTop 为 0，但保存快照仍保持 2,000,000；收起及 Settings 两条路径均检查了快照不被覆盖。

### 真实 ScriptCat 安装与验收

- 环境：macOS 的 Ego 浏览器，UA 标识 Chrome/156.0.0.0；ScriptCat 1.5.2、sctl 0.4.1，已配对实例 `chrome-b9a2`。这不是 Chrome 正式发行版或其他管理器的兼容声明。
- 使用 `sctl install --scriptcat chrome-b9a2 dist/opsgittrees.user.js -o json`，等待用户在浏览器中批准；命令返回 OpsGitTrees 已启用。没有安装其他管理器、创建凭据或放宽外部接入确认策略。
- 新打开真实 GitHub 仓库页后，生产脚本由 ScriptCat 注入，未使用测试适配器；页面世界中的 `GM`、`GM_getValue` 均为 undefined。没有配置 Token，因此这不证明页面无法取得真实凭据。
- 匿名 GitHub API 返回限流，侧栏显示 `Index incomplete — paused`、恢复时间和禁用的继续按钮，没有把 0 条索引声明为完整。恢复时间前不轮询 API，也不切换身份或代理。
- 通过实际控件关闭快捷键并收起后整页重载：保留 24 px 入口和禁用设置，Alt+Shift+O 不重开；入口按钮正常恢复 280 px 占位。随后通过控件恢复快捷键，未将该结果扩大为所有阅读快照均已验收。
- 实际将窗口缩到 720 px：侧栏保持 280 px 展开占位，不自动收起或覆盖主页面；随后恢复原窗口尺寸。
- 用户报告公开 Token 选项已勾选但其他页仍限流；代码确认全局设置仅启动时读取且旧页可整份回写，不能以旧页未勾选否定用户操作。本地修复增加全局变更监听、实际字段串行合并、请求客户端切换和未改动页面不回写，补充 4 项消费者可见回归。
- 最终构建已通过用户批准的 `sctl install` 更新并启用；先前失效请求不算安装成功。两个真实 GitHub 标签页运行最终包：一页开启公开 Token 选项，另一页自动显示已勾选并保持展开；第二页修改快捷键后第一页同步，第二页整页刷新后 Token 选项仍为 true、禁用快捷键仍为 false，第一页选项未被回滚。验收后恢复原有启用快捷键设置，公开 Token 选项保留用户要求的 true。
- 用户在当前测试过程中报告已完成配置后，公开仓库已加载完整索引：main 490 条、dev 605 条。页面授权栏仍未确认 API 账户，故不将目录加载成功解释为真实 Token 身份或权限已验证；没有读取或输出 Token。
- 实际点击 `website` 展开子目录且 URL 不变；先收起再搜索 `website`，仅自动展开另一处命中的 `.github/workflows/website.yml` 的祖先，`website` 本身保持收起。
- 实际过滤 `README.md` 并点击根 README：GitHub 展示文件，脚本保留查询与当前项高亮，截图可见两套文件树共存。整页刷新仍保留查询和当前文件；清空查询恢复浏览状态。另建立 159 px 的非零浏览滚动，经过搜索、整页刷新和清空后恢复同一位置与展开目录。
- 实际 main → dev → main：dev 独立从顶部浏览，返回 main 恢复 159 px 和两个已展开目录；代码页 → Issues 移除脚本及占位，浏览器历史返回后恢复 280 px 占位与原滚动。
- 实际 Cmd 点击和中键均打开正确 README 新标签，原页面 URL 不变；收起后立即整页刷新仍保留 24 px 入口及 Token 选项。宽窗口中脚本收起前后，GitHub 原生树仍可见，五个根目录的展开状态不变。720 px 窗口中脚本仍保持 280 px 展开占位；不将 GitHub 自身响应式隐藏原生树解释为脚本强制展开。
- 最终导航修订已通过用户批准的生产包更新验收：构建产物 132.56 kB；在同一真实 GitHub 页面从仓库根目录点击 OpsGitTrees 的 README，URL 变为 `/blob/master/README`，前后 `performance.timeOrigin` 保持 `1795803234004.3`，侧栏仍在且当前项为 `README`。这证明本次 Chrome 156／ScriptCat 1.5.2 实例中是同文档站内导航，不扩大为其他浏览器或管理器兼容声明。此前中间版本的安装请求虽更新了元数据但实际点击仍整页刷新，已作为失败结果保留并上报。
- 本轮重新验收同一 `chrome-b9a2` 实例：`sctl install --scriptcat chrome-b9a2 dist/opsgittrees.user.js -o json` 返回退出码 2（`operation voided or timed out`），但同 UUID 的 `updatedAt` 从 `2026-11-27T18:12:52.499Z` 更新到 `2026-11-28T02:33:23.879Z`，`enabled` 仍为 true。随后新开 GitHub 页面加载了 OpsGitTrees，`octocat/Hello-World` 索引为 1 个路径且完整。普通点击侧栏 `README` 后 URL 变为 `/blob/master/README`，前后 `performance.timeOrigin` 均为 `1795833413027.5`；GitHub 渲染 README 的 Code/Blame/Raw 文件页，侧栏仍在且 README 行 `aria-selected=true`。此运行时行为确认新导航实现已在该实例生效；保留 CLI 回执失败这一独立结果，不称安装命令成功。回执与元数据变化不一致已上报。
- 首次加载时 loading 上下跳动的根因是 `.no-results` 初次挂载未隐藏，作为空白 flex 项挤压 `.viewport`；在首轮重建后才隐藏。新增回归先在修复前失败，修复后 `tests/navigation.test.ts` 48 项通过，`pnpm typecheck` 与 `pnpm build` 通过（产物 133.05 kB，gzip 36.26 kB）。用户批准的 `sctl install` 返回 `enabled: true`，原 UUID 的更新时间推进至 `2026-11-28T10:28:42.708Z`。
- 新生产包在 `sindresorhus/is` 实际首次加载中采样 45 次：loading 与 viewport 始终为 top 60 px、height 861 px；`.no-results` 隐藏且侧栏 host 连续连接。已查看加载截图。加载完成后索引为 23 条，点击 `package.json` 后 `performance.timeOrigin` 不变，文件高亮正确、树仍完整且 loading 隐藏；仅验证当前 Ego/Chrome 156／ScriptCat 1.5.2 实例。
- 真实菜单条目可见；未完成工具控制下从浏览器工具栏原生弹窗执行重开，单独以逻辑回归覆盖，不将扩展 popup 页面中当前标签受限的状态伪装成菜单已执行。
- 用户已明确选择本轮先交付上述已验证结果，将真实 Token 身份／权限、获准私有仓库、原定六种浏览器／管理器组合和原生工具栏菜单执行移至待外部验收清单；这些项目不勾选通过，也不继续自动催办。后续须先明确获准资源与安装授权，不自行创建 Token 或安装其他扩展。

### 独立 Token 配置窗口修订（历史，已由页内弹窗替代）

- 此前将配置表单实现为浏览器独立窗口，替代原生 `alert`／`prompt`；本轮用户指出只需页内弹窗，当前实现已改为页内 `<dialog>`。下列为旧窗口版本的历史证据，不作为当前弹窗验收。已验证并保存的 Token 默认用于全部 API 请求的规则保留。
- 本次运行 `pnpm exec vitest run tests/credentials.test.ts tests/credential-window.test.ts tests/navigation.test.ts tests/storage.test.ts tests/github.test.ts`：五个文件、42 项通过；`pnpm typecheck`、`pnpm build` 成功。覆盖失败不替换、晚到清除、取消／关闭、延迟读写、写入未持久化、窗口重开不回填及公开请求默认认证。首轮暴露取消异常跨 realm 的 `instanceof Error` 误判，改按异常名称识别，定向检查最终通过。
- 最终包已通过用户批准的 `sctl install` 更新到同一 ScriptCat 实例和脚本 UUID，并返回 enabled。真实页面运行该包，无 GM 或 HTTP 测试适配器；生产脚本 URL 的 Debugger 记录关联到 ScriptCat 的非默认 `type: isolated` 执行上下文，而非 GitHub 默认页面上下文。ScriptCat 1.5.2 的 GM_info 不提供实际世界字段；这份实机记录不等于其他环境的运行时保证。
- 实际从侧栏“Manage Token…”打开 `about:blank` 配置窗口，观察完整表单、保存状态、上次验证账户、请求模式和说明。输入为 password，窗口名称为空、opener 为 null；GitHub 主页面与侧栏均没有密码输入框，页面 GM 全局未暴露。这些事实不单独证明能抵御所有窗口引用泄露或真实存储凭据攻击。
- 只提交明确无效的测试字符串，真实 `GET /user` 返回 HTTP 401；窗口显示 `identity stage`、无效／过期／撤销的可能原因及旧凭据保留，状态仍为未配置／匿名，输入已清空。没有伪造成功、读取真实 Token 或写入测试凭据。
- 实际点击 Close 后窗口关闭，再从侧栏打开新的配置窗口；输入为空且仍为 password，未配置状态和可操作表单正常。截图已查看并确认独立表单真实渲染。
- 初次 GitHub 重载遇到 `ERR_CONNECTION_CLOSED`，恢复到原 URL 后页面和窗口正常；当时仓库元数据请求也曾网络失败，不把该次目录失败说成认证成功或完整索引。没有轮询或改变身份来规避限流。
- 当前没有真实 Token，检查已存 Token／清除按钮因此禁用；真实有效 Token 的验证、保存读回、重开保留、清除，以及私有仓库和其他管理器仍未验收。对应逻辑测试不是这些真实场景的替代；沿用用户此前明确接受的外部验收缺口，不自动创建凭据、申请权限或安装其他扩展。

### 首次页内 Token 弹窗修订（历史，回显规则已更新）

- 按用户反馈将浏览器级配置窗口改为原生 `<dialog>` 页内模态弹窗，保留验证、保存、取消及清除逻辑；移除 `window.open` 和窗口引用生命周期。共享 DOM 及新输入可被页面读取的边界已在界面和授权文档明确说明。
- 本轮四个定向测试文件共 36 项通过，类型检查和生产构建成功；测试迁移到弹窗，覆盖保存后重开不回填、无效替换保留旧凭据、关闭后拒绝晚到保存。jsdom 只模拟原生 dialog 的打开／关闭，不作为原生交互证明。
- 最终包经 `sctl install --scriptcat chrome-b9a2 dist/opsgittrees.user.js -o json` 更新同一 UUID，返回 enabled。真实 ScriptCat 页面通过侧栏打开配置，实际匹配 `:modal`，输入自动聚焦且为 password；GitHub URL 不变，仍只有一个标签，截图已查看。
- 实际测试显示临时非凭据输入、Esc 关闭并返回触发按钮、重开输入为空且恢复遮罩、右上角关闭及点击遮罩关闭；Tab 操作后焦点仍在弹窗内。未提交该测试字符串，也未改动任何真实凭据。保留最终页内弹窗供用户查看。
- 匿名目录请求遇到 GitHub 限流，界面明确显示索引不完整和恢复时间；本轮不重试、不更换身份或插入索引数据。有效 Token 的真实验证／保存／清除、私有仓库和其他管理器仍未验收，历史窗口证据不替代这些场景。

### Token 回显与输入框眼睛按钮

- 按用户要求支持打开时回填已存 Token，默认密码遮罩；移除显隐复选框，改用输入框右侧眼睛按钮，支持 Show／Hide 切换、可访问名称及按下状态。关闭清空，重开重新读取并恢复遮罩。回填的已存 Token 也进入共享 DOM，其风险已更新到界面和授权说明。
- 新增按授权代号读取回显值的接口，不把 Token 放入共享 AuthScope 或侧栏状态。异步回显在应用前复核当前授权及弹窗存活，且不覆盖用户已经输入的替换值；授权变化先清空并恢复遮罩，再读取当前值。
- 本轮 credential-window／credentials／navigation 三个文件、27 项通过，类型检查与生产构建成功。现有契约测试已改为回填及眼睛显隐，新增慢读取覆盖正在输入的替换值、清除后旧读取不能恢复 Token 的回归；未重跑完整套件。
- 生产包约 51.84 kB、gzip 约 17.92 kB；通过 sctl 更新同一 ScriptCat UUID 并返回 enabled。实机已有用户保存的 Token；实际验证打开时非空且为 password、眼睛位于输入框内右侧、没有显隐复选框、点击变为 text／Hide Token、再点击恢复遮罩、关闭重开后仍回填且为 password。只记录非空／类型／按钮状态，截图在遮罩状态拍摄并已查看，不记录 Token 原文。
- 未提交、替换或清除用户真实凭据，也未扩大权限。当前证据证明回显及显隐交互，不替代完整的身份校验／写入／清除或私有仓库验收；这些缺口保留。

### 简体中文与英文界面

- 新增类型化中文词条和小型消息格式化模块，不引入运行时依赖。默认按浏览器偏好顺序选择可用语言，其他语言回退英文；设置提供跟随浏览器、简体中文和 English，以现有全局设置字段补丁持锁保存并跨标签同步。
- 侧栏、Token 弹窗、状态／错误、脚本菜单和可访问名称随语言更新；参数化消息保留 HTTP 状态、账户和时间。切换不重发目录请求、不丢搜索或 Token 草稿；仓库、分支和路径不翻译。
- 七个相关测试文件共 65 项通过；文本绑定器类型和 Vite 本地化元数据修正后三个语言联动场景再次通过，类型检查和构建成功。菜单替换经过控制器与模拟 GM 的定向检查，不称为原生工具栏菜单实测。
- 最终包通过 sctl 更新同一 ScriptCat UUID，返回 enabled。实机浏览器为 zh-CN，默认显示中文和“490 个路径 · 完整”。第一标签切英文，第二标签立即同步；修改并恢复快捷键后刷新，英文选择仍保留。实际搜索词及结果在切换前后相同。
- 已打开的 Token 弹窗随另一标签切中文，显示“验证并保存”“显示 Token”和中文状态，已有 Token 仍非空且保持密码遮罩。中文截图已查看；不输出 Token 原文，不提交或清除真实凭据。验收后恢复跟随浏览器（当前为中文）和原快捷键设置。
- 单一 ScriptCat／Chromium 环境不扩大为其他组合兼容证明，私有仓库及完整凭据写入／清除的既有缺口保留。





### 10 万条合成索引

单次浏览器压力场景：100 个目录、99,900 个文件，共 100,000 条；不冒充 GitHub 真截断响应。使用生产索引、搜索和侧栏模块，无测试数据进入生产包。

| 指标 | 本次观察 |
|---|---|
| 构建路径索引 | 68.7 ms |
| 全索引子串搜索 | 11.2 ms；100 个文件命中，连同祖先共 200 个可见项 |
| 挂载并首屏渲染 | 17.9 ms |
| 展开全部 10 万项 | 8.4 ms |
| 树行 DOM 峰值 | 42 个 |
| 10 次跳动滚动至 2,000,000 px | 每帧观察 2.1–16.8 ms；包含 requestAnimationFrame 等待，并非纯 CPU 时间 |
| JSON 逻辑大小 | 13,598,501 bytes，超过单快照上限，跳过持久化 |
| stringify + UTF-8／JSON.parse | 37.3 ms／20.1 ms；不包含真实 GM 开销 |
| CDP used JS heap 快照 | 50,374,428 bytes；包含合成数据及序列化副本，不是内存峰值或脚本净占用 |

### 未验证与真实限制

- ScriptCat 的真实安装与部分行为见上；Chrome／Edge／Firefox × Tampermonkey／Violentmonkey 六种原定目标组合仍未安装验收，不列最低支持版本。
- 没有获准测试私有仓库与 PAT；未验证真实最小权限、SSO／组织批准、撤销／过期、跨标签管理器竞态、重定向阻止及页面不可读取 Token。已有逻辑测试不替代这些证明。
- 未测真实超大仓库截断、真实大仓库冷启动／缓存延迟及真实 GM 序列化／容量。已测合成完整性和窗口化，不扩大为真实平台结论。
- 实际遇到匿名 API 限流，界面正确保留未完整状态和禁用提前继续；未通过切换代理、身份或申请额外权限绕过限制。

## 官方依据

- [vite-plugin-monkey](https://github.com/lisonge/vite-plugin-monkey)：TypeScript 模板、GM API 类型支持与用户脚本构建。
- [Vite](https://vite.dev/guide/)：本地开发服务器与生产构建。
- [pnpm 共享 store](https://pnpm.io/motivation)：内容寻址存储、跨项目复用和依赖链接方式。
- [Tampermonkey 请求 API](https://www.tampermonkey.net/documentation.php?locale=en&q=GM_xmlhttpRequest)：Promise 请求、响应头及取消能力。
- [Tampermonkey 存储 API](https://www.tampermonkey.net/documentation.php?locale=en&q=GM_values)：脚本存储与异步访问。
- [ScriptCat sctl 入门](https://docs.scriptcat.org/docs/use/sctl/) 与 [外部接入](https://docs.scriptcat.org/docs/use/external-access/)：配对、文件安装、人工确认和命令行日志。

