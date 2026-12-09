# 架构边界改进实施计划

> **For agentic workers:** 首批阶段 1–3 已获用户批准并完成；其余阶段仍须按下述范围单独验收。本计划不授权自动创建分支、安装、提交或推送。单人顺序执行共享状态迁移，不默认分派多名代理并行改同一入口。

**Goal:** 在保持现有行为的前提下，明确索引、设置、侧栏和仓库会话的状态所有权。

**Architecture:** 保留模块化、闭包与具体 class 的混合结构；纯计算继续使用函数。先收紧小边界，再拆分大闭包，最后隔离会话生命周期；目录随职责拆分形成，不先做全仓库搬迁。

**Tech Stack:** 现有 TypeScript、原生 DOM、GM API、Vitest、Vite；不新增依赖。

**Spec:** [模块与状态边界设计](../specs/2026-12-06-architecture-boundaries-design.md)；首批阶段 1–3 已批准实施，其余阶段未执行。

**Status:** 首批阶段 1–3 已完成并通过定向验证；阶段 4–6 与最终集成验收待后续执行。本轮已同步实际模块文档并重建生产包，未安装、提交或推送。

## 全局约束

- 以设计中的全部保留契约为准；不改功能、页面布局、数据格式、权限、缓存键或资源固定版本。
- 对外保留 `startApplication(): Promise<{ stop(): void }>`、`mountSidebar(initialSettings: Settings): SidebarHandle` 及现有 `SidebarHandle` 调用语义；内部类型就近定义。
- 保持原生链接、双阅读快照、设置串行补丁与远程合并、私有授权取消和图标迟到隔离。
- Map 只读借用，不在每个事件复制索引，不做运行时只读代理或整树冻结；不为每个文件创建 class 实例。
- 导出符号迁移先用 LSP references／rename；迁移生产调用者、测试导入、namespace spy 目标，随后删除旧实现，不留兼容 re-export。
- 每阶段的所有编辑完成后再检查。纯移动／等价抽取以 `pnpm typecheck` 为检查；若修改状态分支或调度语义，运行该阶段列出的窄回归，失败后只修复并重跑对应检查。
- 复用已有行为回归，不为 class、目录、导入文本或转发方法增加测试；确有新风险才增加断言，且须能捕获用户可见回归。
- 已获批的首批范围为阶段 1–3；阶段 4–6 和最终集成验收不随首批完成自动执行。每个阶段是独立验收／回退边界；安装、提交和推送另候授权。

## 重点风险

1. 私有索引清空后，旧 `IndexView` 引用仍能看到私有路径：阶段 1、6。
2. 较早设置回执覆盖用户较新的展开／宽度／主题：阶段 2。
3. 拆存储后发生锁重入、预算分裂或旧授权写入：阶段 3。
4. 隐藏时读取 scrollTop=0，搜索与浏览状态互相覆盖：阶段 4、5。
5. 旧导航、绘制帧或图标回调修改新会话／销毁后的 DOM：阶段 5、6。

## 阶段与顺序

| 阶段 | 交付结果 | 前置 | 主要风险 |
|---|---|---|---|
| 1 | TreeIndex 统一写入入口 | 无 | 私有路径撤销 |
| 2 | 设置 IO 与设置协调器 | 1 | 回执及跨标签竞态 |
| 3 | 仓库存储与记录校验分离 | 2 | 授权、锁和联合预算 |
| 4 | 不依赖 DOM 的 TreeViewModel | 3 | 双快照与定位 |
| 5 | 独立可见行渲染器 | 4 | 链接、焦点和窗口复用 |
| 6 | RepositorySession 管理数据会话 | 5 | 同版本复用与旧结果隔离 |
| 7 | 集成验收、构建与已实现文档同步 | 1–6 | 真实页面生命周期 |

## 阶段 1：索引封装

**文件：** 修改 `src/tree-index.ts`、`src/preload.ts`；涉及回归 `tests/preload.test.ts`、`tests/search.test.ts`。

**接口：** 保留 `add(entries: readonly TreeEntry[], prefix?: string): void`、`view(state: LoadState, pending?: number, reason?: Text): IndexView`；新增 `clear(): void`，可变集合改为私有。

- [x] 用 LSP 检查 `TreeIndex.entries`、`children` 的全部使用者；外部写入为 `preload.ts:halt` 的两次 `.clear()`。
- [x] 通过 `clear()` 一次清除 entries、children、dirty，复用原 Map；不换成新 Map，以免旧视图残留私有数据。随后 add 仍能建立父子关系并正确排序。
- [x] 将预加载器的直接集合清空改为 `index.clear()`；不改授权判断与 halt 后的 failed／不可继续状态。
- [x] `pnpm typecheck` 通过；新增“旧视图清空＋重新 add 后可搜索”的消费者断言，preload／search 定向回归通过。

**完成条件：** 索引写入只来自其方法；旧 view 同步失去被撤销路径，读取仍零整树拷贝。

## 阶段 2：设置协调

**文件：** 新增 `src/settings.ts`、`src/application/settings-controller.ts`；修改 `src/storage.ts`、`src/main.ts`、`tests/navigation.test.ts`、`tests/storage.test.ts` 的实际导入／spy。

**接口：** `settings.ts` 接收现有 `defaultSettings`、`readSettings`、`writeSettings`、`observeSettings`，签名及 GM 键不变。协调器暴露：

```ts
interface SettingsController {
  readonly current: Readonly<Settings>;
  change(next: Settings): void;
  flush(): void;
  stop(): void;
}
createSettingsController(
  onChange: (settings: Readonly<Settings>) => void,
  onError: () => void,
): Promise<SettingsController>;
```

- [x] 把设置默认值、规范化、IO、监听从 storage 原样移出，并迁移调用者；设置锁仍是 `opsgittrees:settings`。
- [x] 把 main 的 pendingSettings、writingSettings、设置定时器及变更监听合入协调器；current 只读借用，onChange 驱动原有语言与侧栏更新。
- [x] 初始化保留“读取 → 订阅 → 再读取并合并”的竞态防护；本地变更逐字段比较，当前在途补丁继续覆盖旧远程值。
- [x] 保留快捷键／语言／图标立即提交和宽度／收起 300ms 合并；stop 移除订阅、清计时器并补写未提交字段，已开始的写入按现有确认规则收尾，不新增失败重试。
- [x] main 删除原队列实现及第二份可变设置源；快捷键等读取 controller.current。
- [x] `pnpm typecheck` 与 navigation／storage 定向回归通过。

**完成条件：** 现有“older settings acknowledgement cannot re-collapse…”、“untouched tab does not roll back…”场景语义不变；设置队列只有一个所有者。

## 阶段 3：仓库存储

**文件：** 新增 `src/storage/records.ts`；将剩余 `src/storage.ts` 迁至 `src/storage/repository-store.ts`；修改 main、preload 和现有 storage／navigation／preload 测试的导入及 spy。

**接口：** 保留 `readCommitTree`、`writeCommitTree`、`readTreeBlock`、`writeTreeBlock`、`readView`、`writeView`、`purgePrivateData`、`StorageLimitError` 的现有签名。

- [x] records.ts 接收现有记录类型、键身份函数、`parseLegacy(key: string, value: unknown): RecordValue | null`、`parseCache(key: string, value: unknown): CacheRecord | null` 及其纯校验辅助；不调用 GM、不获得锁、不维护计时器。
- [x] repository-store.ts 保留允许访问检查、写入前后授权复核、recent／pendingTrimText、序列化大小限制、联合回收和 IO；不把 view 与目录块拆成互不知情的两个预算。
- [x] 保留 storage → authorization 锁顺序；锁内不加网络调用，不在已经持有的锁内再次获取同名锁。parseTreeResponse 仍复用现有实现，不复制一套校验。
- [x] 用 LSP 迁移仓库存储文件与导入，设置 spy 指向 settings.ts；保留仓库缓存竞态用例的 repository-store namespace spy。删除 src/storage.ts，不留兼容入口；不改 settings 和 credentials 的键／schema。
- [x] `pnpm typecheck` 与 storage／preload／navigation 定向回归通过。

**完成条件：** 设置 IO 不再和仓库缓存混合；所有记录仍受同一 16 MiB 预算与原清理规则管理，无数据迁移。

## 阶段 4：侧栏数据模型

**文件：** 新增 `src/sidebar/tree-view-model.ts`；修改 `src/sidebar.ts`；复用 `src/search.ts`，涉及 navigation／search 回归。

**接口：** 具体 `class TreeViewModel`，提供 `setIndex(index: IndexView, viewportHeight: number): void`、`setCurrentPath(path: string): void`、`setQuery(query: string): void`、`toggle(path: string): void`、`captureScroll(scrollTop: number): void`、`locate(viewportHeight: number): void`、`restore(view: ViewState): void`、`snapshot(): ViewState`、`reset(): void`。提供只读 paths、expanded、query、currentPath、scrollTop；snapshot／restore 是阅读快照复制边界。

- [x] 把 browsing／search、过滤结果、派生路径、展开集合、当前路径与首次定位标记移入模型；模型不导入 DOM、GM 或页面主题模块。
- [x] 抽取现有 queryChanged／toggle／定位／setIndex 中的状态转换，不引入新的状态框架或每次动作全量复制方案；partial 索引不裁剪未出现路径，complete 才裁剪。
- [x] sidebar 保留 contextKey、输入控件、80ms 等待和可见性判断；仅在宿主连接且树可见时调用 captureScroll。设置／收起前捕获，重开按模型 scrollTop 恢复。
- [x] 模型 reset 只重置该上下文的阅读／派生状态；分支切换后仍由现有 restoreView 恢复对应快照。同版本切文件不清搜索、不自动跳回顶部。
- [x] navigation／search 现有回归通过，覆盖双快照、隐藏／重新打开及 Locate。

**完成条件：** 搜索／展开／阅读位置只由模型维护，输入框和 DOM 不是第二份权威状态。

## 阶段 5：可见行渲染

**文件：** 新增 `src/sidebar/tree-renderer.ts`；修改 `src/sidebar.ts`；涉及 navigation／file-icon-loading 回归。

**接口：** `createTreeRenderer(viewport: HTMLElement, canvas: HTMLElement, shadow: ShadowRoot, callbacks: TreeRowCallbacks)` 返回 `render(state: TreeRenderState, force?: boolean): void`、`repaintIcons(state: TreeRenderState): void`。TreeRenderState 就近定义，字段为 index、paths、expanded、context、currentPath、iconTheme；只借用集合。回调为 capture、toggle(path)、navigate(path, href)、visible(paths)，不用通用事件总线。

- [x] 将行创建、窗口边界、链接和焦点恢复，以及 SVG 替换移入渲染器；行高 24px、上下 8 行预留不变。
- [x] 保留真实 href、子模块父目录链接、修饰键与中键行为；普通点击仍由 sidebar 通过 relayPageNavigation 导航，不 fetch 文件内容。
- [x] sidebar 仍拥有 scrollFrame、ResizeObserver、主题加载 generation 和可见性开关；渲染器不重复注册观察器、不保存第二份 ViewState。
- [x] 主题完成只替换当前图标；失效／销毁的迟到回调不改变当前主题、索引或焦点。
- [x] navigation／file-icon-loading 现有回归通过。

**完成条件：** sidebar 只连接壳、模型和渲染；可见行渲染不读写 GM 或阅读快照，无全树 DOM 重建。

## 阶段 6：仓库会话

**文件：** 新增 `src/application/repository-session.ts`；修改 `src/main.ts`；涉及 navigation／preload／credential-window 回归。

**接口：** 无继承的 `class RepositorySession`，构造参数为 `{ context, scope, client, sidebar, isCurrent, canRender, onComplete, cacheWarning? }`；字段类型沿用 RepoContext、AuthScope、GitHubClient、SidebarHandle、IndexView、Text。isCurrent／canRender 为 `() => boolean`，onComplete 为 `(view: IndexView) => void`。暴露只读 context／scope／index 及：

```ts
matches(page: PageContext): boolean;
updatePage(page: PageContext): void;
start(cached?: IndexView): Promise<void>;
scheduleViewSave(): void;
saveView(): void;
resume(): void;
prioritize(paths: readonly string[]): void;
stop(save?: boolean): void;
```

- [x] 将活动数据会话的 context／scope／client／controller／preload／index，以及 readView、300ms 阅读保存与绘制帧移入会话；stop 先保存，再取消预加载、计时器和绘制帧。
- [x] main 的导航、侧栏事件委托当前 session；destroy 后旧回调不能重新挂载侧栏。
- [x] main 保留页面解析 generation、授权与可见性核验、最多两份完整内存索引及 distrust。普通同版本导航经 matches／updatePage 复用，强制刷新和版本变化仍替换会话。
- [x] start 的存储 await、预加载发布与完成回调检查当前代号；绘制同时检查已核验 URL。授权撤销沿用原取消、清除和重解析顺序。
- [x] checkConnection 的身份／Metadata／Contents 检查仍在 main，不向会话或 UI 传 Token 原文。
- [x] navigation／preload／credential-window 现有回归通过。

**完成条件：** 一个数据会话只有一个取消与保存所有者；main 是明确的页面流程协调器，而非另一个同样庞大的 Application 类。

## 阶段 7：集成交付

- [x] 更新已落地的 `docs/architecture.md` 模块表／状态归属；`docs/technology.md` 记录本次自动化证据，README 未增加文档入口。计划／设计仍与当前产品文档分离。
- [x] 最终编辑后的六文件集成回归：`pnpm exec vitest run tests/search.test.ts tests/preload.test.ts tests/storage.test.ts tests/navigation.test.ts tests/file-icon-loading.test.ts tests/credential-window.test.ts`；6 个文件、156 项通过。
- [x] 最终六文件集成检查后执行 `pnpm typecheck`、`pnpm build`、`node --check dist/opsgittrees.user.js`；生产元数据与版本保留，生产包重建。维护源码与分发包字节数见技术选型记录。
- [ ] 用户批准安装最终包后，真实 ScriptCat 检查：文件树普通点击同文档跳转、当前项／搜索／非零滚动保留；切分支再返回；两标签设置不回滚；两套主题、默认回退和刷新记忆；收起／设置／宿主重新挂接后状态保留。检查布局截图并恢复原设置。
- [x] 私有仓库／真实凭据等未获准场景如实保留为验收缺口；未配置 Token、未消耗 API 额度，也未以 GM 模拟冒充管理器验收。
- [x] 静态确认旧存储入口、兼容转发层与重复状态所有者均已移除；stage 1–6 各自保留独立边界。
- [ ] 真实 ScriptCat 安装与页面验收仍需用户明确批准；提交／推送同样需单独授权，不顺带更改版本或许可证。

## 推荐执行方式

按阶段顺序实施。阶段 1–7 的本地实现、回归与构建验收已完成；真实 ScriptCat 安装／页面验收、提交和推送仍待用户授权，不默认执行。
