# 仓库授权调研

状态：支持 GitHub OAuth App 设备授权和细粒度只读 PAT，不引入授权后端。真实账号完整授权、长期续期及私有仓库兼容性仍需实测。见 [技术选型](technology.md)。

## 调研边界

本次查看了 Octotree 官方指南与登录页面，并核对 GitHub 官方授权文档。没有提交登录、授权第三方应用、访问私有仓库或审计 Octotree 当前扩展实现。

因此，下文将官方声明、平台约束和建议方案分开；不将官方声明当成已经独立验证的运行行为。

## 两种登录职责

Octotree 的账号登录和 GitHub 仓库授权是不同职责，即使同一个“Login with GitHub”入口可能将两者关联：

| 职责 | 用途 |
|---|---|
| Octotree 账号 | 登录其产品账号，关联免费账号能力与 Pro 订阅等产品权益 |
| GitHub 授权 | 获得调用 GitHub API 所需的凭据，读取用户及凭据有权限访问的仓库 |

只登录 Octotree 邮箱账号，不等于获得 GitHub 私有仓库权限。GitHub 网页已登录，也不能直接推导出 GitHub REST API 已获授权。

## Octotree 的方式

以下来自 [官方 GitHub authentication 说明](https://www.octotree.io/features#authentication)。

### GitHub OAuth

- 用户在设置或登录页选择“Log in with GitHub”。
- 通过 GitHub OAuth 授权，取得访问令牌，再用令牌调用 GitHub API 读取仓库。
- 官方明确说明：GitHub OAuth Apps 没有源码只读 scope，因此授权会请求仓库读写权限，虽然 Octotree 声称自身只读取数据。
- 必须区分“程序只做读取”和“凭据只有读取权限”；前者不等于泄露凭据后也无法写入。

### 手动 Token

用户可以在设置中粘贴 personal access token（PAT）。若同时配置 GitHub OAuth 和手动 Token，官方说明优先使用手动 Token。

| 类型 | Octotree 官方配置说明 |
|---|---|
| Fine-grained PAT | 选择全部或指定仓库；`Contents`、`Metadata`、`Pull requests` 均设为 Read-only |
| Classic PAT | 私有仓库使用 `repo`，仅公开仓库使用 `public_repo`；不能将这种权限视作细粒度只读 |

官方还说明 GitHub Enterprise Server 使用手动 PAT；这只是竞品调研事实，不新增本项目首版的平台支持范围。

Octotree 在 Token 说明中声明：令牌保存在浏览器扩展存储中，仅用于调用 GitHub API，不发送到其服务器。本次未验证这一实现，也不能由此推断 OAuth 换取令牌的每个环节均不经过服务端。

### 组织仓库限制

- 用户自身必须有仓库权限，凭据不能授予用户原本没有的访问能力。
- 组织可能限制 OAuth App 或细粒度 PAT 的使用，需要管理员批准。
- SAML SSO 可能需要额外建立会话或重新授权。
- “GitHub 上能打开仓库，但脚本 API 访问失败”不能一律解释为登录失效，更不能显示为空仓库。

## 当前授权方式

公开仓库可匿名使用。GitHub 登录和手动 PAT 同时可用，API 账号独立于 GitHub 网页登录账号。选择 OAuth App 而非 GitHub App，是为了避免逐个组织安装，也不授予应用独立于用户令牌的安装访问权。

- **GitHub 登录**：使用 OAuth App Device Flow，用户在官方页面确认短码。默认只申请公开访问。勾选“访问私有仓库”才请求 `repo`，访问用户和组织策略共同允许的仓库，无需逐个仓库授权。`repo` 包含用户已有的写权限，脚本只读并不等于凭据只读。
- **手动 PAT**：若要求严格只读或只授权指定仓库，建议使用细粒度 PAT，并设置合理的过期时间。一个 PAT 不能跨多个私库资源所有者。
- 设备授权只向 `https://github.com/login/device/code` 和 `https://github.com/login/oauth/access_token` 发起 POST。仅公开 Client ID，不使用应用密钥、项目后端或回调服务。验证地址固定为 [github.com/login/device](https://github.com/login/device)。绝不确认别人发送的短码。
- 等待确认时遵守 GitHub 的轮询间隔，遇到 `slow_down` 延长间隔；取消、拒绝、过期或授权范围与选择不符时不替换现有登录。授权代次变化或调用方取消时停止设备轮询和身份校验；对有期限的 OAuth 令牌，在 API 请求前按需续期，续期请求也响应调用方取消；刷新令牌失效时需重新登录。
- 跨标签页串行续期。切换到 PAT 时保留尚未移除的 OAuth 续期结果，但不重新启用它；清除授权后不恢复晚到的结果。PAT 与 OAuth 客户端在每次请求前重新核对当前授权代次和激活方式，旧客户端不能继续发送失效凭据。

## 授权操作设计

Token 配置使用当前页面内的模态弹窗，不打开浏览器窗口／标签，也不使用原生 `alert`／`prompt`。逻辑回归与实机证据见 [验证记录](technology.md#本次实现与验证记录)。

- 侧栏和脚本菜单打开同一个“管理 Token”弹窗。它显示当前方式及 API 账户，提供登录、手动保存 PAT、切换、身份检查、当前仓库检查及分别清除；不列出所有私库。登录或保存时先通过 `GET /user` 核对身份，不能据此推断目标仓库可读。
- 两种凭据各自保存在脚本管理器的 GM 存储中，备份或同步也可能包含两者。成功登录或验证保存会启用对应凭据；切换已保存的凭据需手动操作，所有仓库请求只使用当前凭据。弹窗分别标记 `Active` 与 `Saved, inactive`，切换／清除期间显示进行中状态并提供取消入口。认证失败不自动降级或切换；主动移除当前凭据后恢复匿名。
- 弹窗使用原生 `dialog` 和 Shadow DOM，支持关闭按钮、Esc 和点击遮罩。即使启用了 OAuth，已保存的 PAT 仍会回填，默认遮罩，可点击眼睛切换显隐。页面脚本可读取输入或回填的 PAT，Shadow DOM 只隔离样式。点击短码只复制用户短码。OAuth 的访问令牌、刷新令牌和设备交换码均不进入弹窗，也不写入页面存储、日志或 URL。
- 脚本请求 `@inject-into content`／`@sandbox DOM`；无法确认符合要求的管理器环境时不打开弹窗。元数据声明不能证明实际隔离，GM 存储也不是加密保险箱。
- 身份检查失败不覆盖旧凭据。关闭或取消检查使候选保存失效；取消发生于写入期间时，持锁恢复旧凭据并更新代号。只有写入完成且读回一致才报告成功；存储失败不能无证据宣称旧值必定未变。提交或关闭时清空输入，完成校验后重新回显当前已存值；重开、替换或清除凭据时恢复遮罩，晚到读取不能回填已失效 Token，初次异步回显不能覆盖用户已输入的替换值。Token 不进入侧栏状态、日志、URL、页面存储或脚本自身导出；管理器备份与同步不在此保证内。
- 清除入口集中在 Token 管理弹窗；清除本地凭据不会撤销 GitHub 授权。弹窗提供 OAuth 授权和 PAT 各自的管理链接。
- 激活方式、激活账户、激活权限或激活凭据被替换／清除时更换授权代号、取消旧请求、清空内存中的私有数据，并删除关联持久化目录及阅读状态；清除未激活凭据或重复选择当前方式不更换代号、不重建当前私有会话，但仍通过 GM 值变更通知刷新弹窗保存状态。其他标签页同步失效旧授权，具体竞态处理见 [技术设计](architecture.md)。
- 凭据最终重读与提交、清除由同源 Web Locks 串行化；清除发生在候选身份检查期间时，旧配置不能覆盖清除结果。清理在每次删除前持同一锁复核授权代号，避免旧清理误删新授权的缓存。未提供 Web Locks 的浏览器不属于当前可声明的验证范围。
- 每次重新进入私有仓库或重新启动脚本时，先验证该授权对当前仓库仍有访问权，再展示持久化缓存；同一有效上下文内切文件不重复验证全部接口。
- `401` 提示凭据无效、已过期或被撤销，但不伪装能够区分这些原因；停止使用相关私有缓存，提供替换／清除入口。
- `403`／`429` 结合限流、SSO 等响应头解释；`404` 提示仓库不存在或当前凭据无权访问。没有证据时不强行归因，也不将其显示为空仓库。

### 最小 API 权限

按 [GitHub 权限表](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens) 对照以下只读调用；部署前仍需真实验证。无需 `Pull requests`、写入、邮箱或管理权限。

| 接口 | 用途 | 细粒度 PAT 权限 |
|---|---|---|
| `GET /user` | 确认凭据所属账户，仅取公开身份字段 | 不申请额外账户权限 |
| `GET /repos/{owner}/{repo}` | 验证仓库访问与可见性 | `Metadata: read` |
| `GET /repos/{owner}/{repo}/git/commits/{commit_sha}` | 从页面实际提交取得根 tree SHA，不获取文件 diff | `Contents: read` |
| `GET /repos/{owner}/{repo}/git/trees/{tree_sha}` | 读取目录索引 | `Contents: read` |

连接检查只证明身份及相关接口可用，不能证明用户没有额外授予写入等权限；只读权限必须在 GitHub 创建 Token 时按引导选择。

### 平台限制

- [GitHub 官方说明](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)指出，一个细粒度 PAT 只面向一个 Resource owner；多个组织的私有仓库不能假设由同一个 Token 覆盖。首版可替换当前 Token，不暗中扩大权限。
- 外部协作者、组织批准和 SSO 等限制仍然存在；细粒度 PAT 无法访问的场景应如实说明，不自动改用 Classic PAT 或向用户索取写权限。
- 脚本不主动上传或同步凭据，但不能代替用户控制脚本管理器自身的备份、同步和设备安全策略。

### 验证要求

- 真实验证页内弹窗的回显、眼睛显隐、关闭、GM 存储和请求能力；不承诺新输入或回填的已存 Token 对 GitHub 页面保密。Shadow DOM 或页面 GM 全局未暴露不能证明管理器中的凭据保密。
- 验证更换／清除、跨标签页晚到响应、过期／撤销、组织拒绝及私有缓存失效；GM 模拟仅能验证业务逻辑，不能据此宣布管理器兼容。
- 验证授权与续期仅访问固定 GitHub 登录端点，仓库和身份请求仅访问 `api.github.com` 的固定只读接口；拒绝重定向，不把 API 返回的任意 URL 直接作为请求地址。

## 官方来源

- [Octotree 授权说明](https://www.octotree.io/features#authentication)
- [Octotree 登录页面](https://www.octotree.io/login)
- [GitHub：授权 OAuth Apps 与 scope 限制](https://docs.github.com/en/apps/oauth-apps/using-oauth-apps/authorizing-oauth-apps)
- [GitHub：OAuth Web Flow 与 Device Flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [GitHub：设备授权生成的 OAuth 令牌续期](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#refreshing-an-access-token-with-a-refresh-token)
- [GitHub：GitHub Apps 与 OAuth Apps 的差异](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps)
- [GitHub：App 代表用户访问资源的边界](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-with-a-github-app-on-behalf-of-a-user)
- [GitHub：生成 App 用户令牌与 Device Flow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [GitHub：细粒度 PAT 权限表](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)
- [GitHub：PAT 创建、范围与限制](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [GitHub：Git commit 元数据接口](https://docs.github.com/en/rest/git/commits#get-a-commit-object)
- [Tampermonkey：脚本菜单](https://www.tampermonkey.net/documentation.php?locale=en&q=GM_registerMenuCommand)
- [ScriptCat 1.5.2：内容世界元数据判定](https://github.com/scriptscat/scriptcat/blob/v1.5.2/src/app/service/content/utils.ts) 与 [运行环境注册](https://github.com/scriptscat/scriptcat/blob/v1.5.2/src/app/service/service_worker/runtime.ts#L1048-L1084)
- [Tampermonkey：sandbox 与运行信息](https://www.tampermonkey.net/documentation.php?locale=en&q=sandbox)、[Violentmonkey：inject-into](https://violentmonkey.github.io/api/metadata-block/#inject-into)
- [about:blank 继承源](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#inherited_origins)
