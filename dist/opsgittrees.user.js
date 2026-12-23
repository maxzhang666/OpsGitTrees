// ==UserScript==
// @name               OpsGitTrees
// @namespace          OpsGitTrees
// @version            0.1.9
// @author             maxzhang666
// @description        Lightweight GitHub repository tree and path navigation
// @description:zh-CN  轻量的 GitHub 仓库文件树与路径导航
// @icon               https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/icon.png
// @homepageURL        https://github.com/maxzhang666/OpsGitTrees
// @match              https://github.com/*
// @sandbox            DOM
// @connect            api.github.com
// @connect            cdn.jsdelivr.net
// @grant              GM.addValueChangeListener
// @grant              GM.deleteValue
// @grant              GM.getValue
// @grant              GM.listValues
// @grant              GM.notification
// @grant              GM.registerMenuCommand
// @grant              GM.removeValueChangeListener
// @grant              GM.setValue
// @grant              GM.unregisterMenuCommand
// @grant              GM.xmlHttpRequest
// @grant              GM_getValue
// @grant              GM_info
// @grant              GM_log
// @grant              GM_setValue
// @inject-into        content
// @run-at             document-start
// @noframes
// ==/UserScript==

(function() {
	"use strict";
	var _GM = (() => typeof GM != "undefined" ? GM : void 0)();
	var _GM_getValue = (() => typeof GM_getValue != "undefined" ? GM_getValue : void 0)();
	var _GM_info = (() => typeof GM_info != "undefined" ? GM_info : void 0)();
	var _GM_log = (() => typeof GM_log != "undefined" ? GM_log : void 0)();
	var _GM_setValue = (() => typeof GM_setValue != "undefined" ? GM_setValue : void 0)();
	var zhCN = {
		"Keyboard shortcuts": "键盘快捷键",
		"Alt+Shift+O: expand or collapse the sidebar. Alt+Shift+F: find a file or path.": "Alt+Shift+O：展开／收起侧栏；Alt+Shift+F：查找文件或路径。",
		"Token management": "Token 管理",
		"Token saved": "Token 已保存",
		"Token input is unavailable in this execution context. Reinstall the current script with content / DOM isolation enabled, then reload GitHub. No Token was requested.": "当前执行环境无法输入 Token。请以 content／DOM 隔离模式重新安装脚本并刷新 GitHub；尚未读取 Token。",
		"{stage} stage: {error}": "{stage}阶段：{error}",
		"input": "输入",
		"identity": "身份验证",
		"storage": "存储",
		"API check: {error}": "API 检查：{error}",
		"Cancelled or authorization changed. Candidate not saved.": "已取消或授权已变更，未保存候选 Token。",
		"Userscript storage could not be accessed. Check the manager before retrying.": "无法访问脚本存储，请检查脚本管理器后重试。",
		"Local Token cleared. Private cache is invalidated. Revoke the Token separately on GitHub if needed.": "已清除本地 Token，私有缓存已失效。如需撤销 Token，请另行前往 GitHub 操作。",
		"Close Token configuration": "关闭 Token 配置",
		"Show Token": "显示 Token",
		"Hide Token": "隐藏 Token",
		"Verify & save": "验证并保存",
		"Cancel check": "取消检查",
		"Check saved Token": "检查已保存的 Token",
		"Create a fine-grained Token ↗": "创建细粒度 Token ↗",
		"How to create a fine-grained Token": "如何创建细粒度 Token",
		"Open the “Create a fine-grained Token” link above. Enter a name and expiration, then select the Resource owner that owns the repository.": "点击上方“创建细粒度 Token”链接，填写 Token 名称、有效期，并在 Resource owner 中选择目标仓库所属的个人账户或组织。",
		"Under Repository access, choose Only select repositories and select the repository you need.": "在 Repository access 中选择 Only select repositories，再选中需要读取的仓库。",
		"Under Repository permissions, set Contents and Metadata to Read-only. Leave all other permissions set to No access.": "在 Repository permissions 中将 Contents 和 Metadata 设为 Read-only；其他权限保持 No access。",
		"Click Generate token and copy it. Treat the token as confidential; never share it.": "点击 Generate token 生成并复制令牌。请妥善保管，不要分享给他人。",
		"Return here, paste the token above, and select Verify & save. Then use Check current repository to test repository access.": "回到此弹窗，将令牌粘贴到上方并点击“验证并保存”；再点击“检查当前仓库”确认读取权限。",
		"Manage / revoke on GitHub ↗": "在 GitHub 管理／撤销 ↗",
		"Minimum access": "最小权限",
		"Contents: Read-only · Metadata: Read-only": "Contents、Metadata：只读",
		"This page can read the Token. Clearing locally does not revoke it on GitHub.": "此页面可读取 Token。本地清除不会在 GitHub 撤销它。",
		"Not configured": "未配置",
		"Token · public and private repositories": "Token · 公开和私有仓库",
		"Anonymous": "匿名",
		"Cancelling the check…": "正在取消检查…",
		"Checking identity with GitHub. Candidate is not saved yet…": "正在向 GitHub 验证身份，候选 Token 尚未保存…",
		"Saved and read back from userscript storage. API account: @{login}. Repository permissions are checked separately.": "已写入脚本存储并读回确认。API 账户：@{login}。仓库权限需单独检查。",
		"Token saved. API requests now use @{login}.": "Token 已保存，API 请求现在使用 @{login}。",
		"Checking saved Token identity…": "正在检查已存 Token 的身份…",
		"Identity verified: @{login}.": "身份已验证：@{login}。",
		"Enter a Token to verify and save.": "请输入要验证并保存的 Token。",
		"{error} Existing credential kept.": "{error} 原有凭据已保留。",
		"Identity request could not be completed.": "无法完成身份请求。",
		"Stored credential could not be confirmed. Check the userscript manager.": "无法确认已存凭据，请检查脚本管理器。",
		"Could not confirm the credential write. Check the userscript manager storage before retrying.": "无法确认凭据写入，请检查脚本管理器的存储后重试。",
		"GitHub rate limit remains active. Resume after {time}.": "GitHub 限流仍在生效，请在 {time} 后继续。",
		"GitHub API redirected outside the allowed origin.": "GitHub API 重定向到了未获准的源。",
		"GitHub rate limit reached. Resume after {time}.": "已触发 GitHub 限流，请在 {time} 后继续。",
		"GitHub rejected the Token (HTTP 401): invalid, expired or revoked. Replace or clear it in the Token configuration dialog.": "GitHub 拒绝了此 Token（HTTP 401）：可能无效、已过期或已被撤销。请在 Token 配置弹窗中替换或清除。",
		"Organization SSO authorization is required.": "需要组织的 SSO 授权。",
		"GitHub denied access. Check repository scope, organization approval and read-only permissions.": "GitHub 拒绝访问，请检查仓库范围、组织审批和只读权限。",
		"Repository or object not found, or the current credential has no access.": "仓库或对象不存在，或当前凭据无权访问。",
		"GitHub reported a repository conflict; this response alone does not prove it is empty.": "GitHub 报告仓库冲突，仅凭此响应不能认定仓库为空。",
		"GitHub API request failed (HTTP {status}).": "GitHub API 请求失败（HTTP {status}）。",
		"Unrecognized GitHub API response.": "无法识别 GitHub API 响应。",
		"GitHub API request failed. Check the network and userscript manager permissions.": "GitHub API 请求失败，请检查网络和脚本管理器权限。",
		"GitHub returned an invalid object identifier.": "GitHub 返回了无效的对象标识符。",
		"GitHub returned an invalid account identity.": "GitHub 返回了无效的账户身份。",
		"GitHub returned invalid repository metadata.": "GitHub 返回了无效的仓库元数据。",
		"Repository context changed.": "仓库上下文已变更。",
		"GitHub returned a different commit or no root tree.": "GitHub 返回了不同的提交或缺少根目录树。",
		"GitHub returned invalid tree metadata.": "GitHub 返回了无效的目录树元数据。",
		"GitHub rate limit remains active.": "GitHub 限流仍在生效。",
		"GitHub request quota is low. Loaded paths remain usable; continue after the quota resets.": "GitHub 请求额度不足，已加载的路径仍可使用；请在额度重置后继续。",
		"GitHub truncated a non-recursive directory listing. Results remain incomplete; this API cannot enumerate all entries.": "GitHub 截断了非递归目录列表，结果仍不完整；此 API 无法枚举全部条目。",
		"Authorization changed; private index cleared.": "授权已变更，已清除私有索引。",
		"Directory request failed.": "目录请求失败。",
		"Invalid repository URL": "仓库 URL 无效",
		"Waiting for GitHub repository context…": "正在等待 GitHub 仓库上下文…",
		"Script menu could not be updated.": "无法更新脚本菜单。",
		"Language": "语言",
		"Interface language": "界面语言",
		"Follow browser": "跟随浏览器",
		"Sidebar position": "侧栏位置",
		"Left": "左侧",
		"Move sidebar to right": "将侧栏移至右侧",
		"Move sidebar to left": "将侧栏移至左侧",
		"Right": "右侧",
		"File icon theme": "文件图标主题",
		"Default icons": "默认图标",
		"Material Icon Theme": "Material Icon Theme",
		"Atom Material Icons": "Atom Material Icons",
		"Loading icon theme… Default icons remain available.": "正在加载图标主题…默认图标仍可使用。",
		"Icon theme unavailable. Using default icons. Switch themes or reload to try again.": "图标主题无法加载，暂用默认图标。切换主题或刷新页面可重试。",
		"OpsGitTrees repository navigation": "OpsGitTrees 仓库文件导航",
		"Collapse file navigation": "收起文件导航",
		"Repository": "仓库",
		"Find a file or path…": "查找文件或路径…",
		"Find a file or path": "查找文件或路径",
		"Clear search": "清空搜索",
		"Locate current file": "定位当前文件",
		"Open navigation settings": "打开导航设置",
		"Close navigation settings": "关闭导航设置",
		"Continue loading": "继续加载",
		"Continue directory loading": "继续加载目录",
		"Directory loading status": "目录加载状态",
		"Directory loading paused": "目录加载已暂停",
		"Directory loading failed": "目录加载失败",
		"Directory index incomplete": "目录索引不完整",
		"Try again after {time}.": "可在 {time} 后重试。",
		"No Token configured: requests use the anonymous API quota. GitHub sign-in does not authorize the script. Wait or configure a read-only Token.": "未配置 Token，当前使用匿名 API 额度。登录 GitHub 网页不会为脚本 API 授权。可等待额度恢复，或配置只读 Token。",
		"Configure a read-only Token": "配置只读 Token",
		"Repository files": "仓库文件",
		"Enable Alt+Shift+O / Alt+Shift+F": "启用 Alt+Shift+O / Alt+Shift+F 快捷键",
		"GitHub API authentication": "GitHub API 认证",
		"Manage Token…": "管理 Token…",
		"Open Token configuration dialog": "打开 Token 配置弹窗",
		"Clear local Token": "清除本地 Token",
		"Check current repository": "检查当前仓库",
		"FILES ›": "文件 ›",
		"‹ FILES": "‹ 文件",
		"Open file navigation": "打开文件导航",
		"Resize file navigation": "调整文件导航宽度",
		"{name} (submodule; open parent directory on GitHub)": "{name}（子模块；在 GitHub 打开父目录）",
		"No matching paths.": "没有匹配的路径。",
		"No loaded paths match. The index is incomplete.": "已加载的路径中没有匹配项，索引尚不完整。",
		"No files in this version.": "此版本没有文件。",
		"This repository is empty.": "此仓库为空。",
		"Loading repository index…": "正在加载仓库索引…",
		"{count} paths · {state}": "{count} 个路径 · {state}",
		"Complete": "完整",
		"Index incomplete — {state}": "索引不完整 — {state}",
		"{count} pending": "{count} 项待加载",
		"loading": "加载中",
		"partial": "部分完成",
		"complete": "完整",
		"paused": "已暂停",
		"failed": "失败",
		"empty": "空仓库",
		"Token saved · @{login}": "Token 已保存 · @{login}",
		"No Token configured.": "未配置 Token。",
		"The operation failed. Check the network and userscript manager storage permissions.": "操作失败，请检查网络和脚本管理器的存储权限。",
		"Settings could not be saved.": "无法保存设置。",
		"Reading position could not be saved. Check manager storage.": "无法保存阅读位置，请检查脚本管理器的存储。",
		"Could not read the current GitHub page context.": "无法读取当前 GitHub 页面上下文。",
		"GitHub page context is not recognized. No branch or commit was guessed.": "无法识别 GitHub 页面上下文，未猜测分支或提交。",
		"Configure a fine-grained read-only PAT in Settings → API authentication to read this repository.": "请在“设置 → API 认证”中配置细粒度只读 PAT，以读取此仓库。",
		"Persistent cache unavailable; index remains usable in memory.": "持久化缓存不可用，仍可使用内存中的索引。",
		"Repository directory cache": "仓库目录缓存",
		"Clear directory cache": "清理目录缓存",
		"All repositories. Keeps the current tree, reading positions, settings, Token and icon themes.": "清理所有仓库的目录缓存；保留当前文件树、阅读位置、设置、Token 和图标主题。",
		"Counting cached records…": "正在统计缓存记录…",
		"{count} cached records": "{count} 条缓存记录",
		"Clearing directory cache…": "正在清理目录缓存…",
		"Directory cache cleared.": "目录缓存已清理。",
		"Could not count directory cache. Check manager storage.": "无法统计目录缓存，请检查脚本管理器的存储。",
		"Current GitHub context is unresolved. Reload the page and try again.": "尚未识别当前 GitHub 上下文，请刷新页面后重试。",
		"Checking identity and repository access…": "正在检查身份和仓库访问权限…",
		"Repository metadata access verified. Empty repository: Contents permission was not exercised.": "已验证仓库元数据访问权限。仓库为空，未检验 Contents 权限。",
		"Repository read access verified.": "已验证仓库读取权限。",
		"Authorization changed; private data stopped. Storage cleanup failed.": "授权已变更，已停止使用私有数据；存储清理失败。",
		"Cache cleanup failed. Check manager storage.": "缓存清理失败，请检查脚本管理器的存储。",
		"Could not start. Check userscript manager permissions and storage.": "启动失败，请检查脚本管理器的权限和存储。",
		"OpsGitTrees: Manage Token…": "OpsGitTrees：管理 Token…",
		"OpsGitTrees: Open file navigation": "OpsGitTrees：打开文件导航"
	};
	var preference = "auto";
	var listeners = new Set();
	function resolveLanguage(value) {
		if (value !== "auto") return value;
		for (const language of navigator.languages?.length ? navigator.languages : [navigator.language]) {
			if (/^zh(?:-|$)/i.test(language)) return "zh-CN";
			if (/^en(?:-|$)/i.test(language)) return "en";
		}
		return "en";
	}
	var locale = resolveLanguage(preference);
	function getLanguage() {
		return locale;
	}
	function setLanguage(value) {
		preference = value;
		const next = resolveLanguage(value);
		if (next === locale) return;
		locale = next;
		for (const listener of listeners) listener();
	}
	function observeLanguage(listener) {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	}
	function msg(key, values) {
		return values ? {
			key,
			values
		} : { key };
	}
	function t$4(key, values) {
		const text = locale === "zh-CN" ? zhCN[key] : key;
		if (!values) return text;
		return text.replace(/\{(\w+)\}/g, (_match, name) => {
			const value = values[name];
			if (typeof value === "number") return value.toLocaleString(locale);
			if (value instanceof Date) return value.toLocaleTimeString(locale);
			return typeof value === "string" ? value : renderText(value);
		});
	}
	function createTranslations() {
		const updates = [];
		return {
			bind(node, text, attribute) {
				const update = () => {
					if (attribute && node instanceof Element) node.setAttribute(attribute, renderText(text));
					else node.textContent = renderText(text);
				};
				updates.push(update);
				update();
				return node;
			},
			refresh() {
				for (const update of updates) update();
			}
		};
	}
	function renderText(text) {
		return typeof text === "string" ? text : t$4(text.key, text.values);
	}
	window.addEventListener("languagechange", () => {
		if (preference === "auto") setLanguage("auto");
	});
	var enabled = new URL(location.href).searchParams.get("opsgittrees_perf") === "1";
	var timings = new Map();
	var counts = new Map();
	var lastFlush = performance.now();
	function performanceDiagnosticsEnabled() {
		return enabled;
	}
	function countPerformance(name, amount = 1) {
		if (!enabled || !amount) return;
		counts.set(name, (counts.get(name) || 0) + amount);
	}
	function recordPerformanceTiming(name, durationMs, units = 0) {
		if (!enabled) return;
		const timing = timings.get(name) || {
			calls: 0,
			totalMs: 0,
			maxMs: 0,
			units: 0
		};
		timing.calls++;
		timing.totalMs += durationMs;
		timing.maxMs = Math.max(timing.maxMs, durationMs);
		timing.units += units;
		timings.set(name, timing);
	}
	function measureSync(name, units, operation) {
		if (!enabled) return operation();
		const started = performance.now();
		try {
			return operation();
		} finally {
			recordPerformanceTiming(name, performance.now() - started, units);
		}
	}
	function measureAsync(name, units, operation) {
		if (!enabled) return operation();
		const started = performance.now();
		let pending;
		try {
			pending = operation();
		} catch (error) {
			recordPerformanceTiming(name, performance.now() - started, units);
			throw error;
		}
		return pending.then((value) => {
			recordPerformanceTiming(name, performance.now() - started, units);
			return value;
		}, (error) => {
			recordPerformanceTiming(name, performance.now() - started, units);
			throw error;
		});
	}
	function flushPerformanceDiagnostics() {
		if (!enabled || !timings.size && !counts.size) return;
		const now = performance.now();
		const rounded = (value) => Math.round(value * 100) / 100;
		const report = {
			intervalMs: rounded(now - lastFlush),
			timings: Object.fromEntries([...timings].map(([name, timing]) => [name, {
				calls: timing.calls,
				totalMs: rounded(timing.totalMs),
				maxMs: rounded(timing.maxMs),
				units: timing.units
			}])),
			counts: Object.fromEntries(counts)
		};
		console.info("[OpsGitTrees perf]", report);
		_GM_log("[OpsGitTrees perf] " + JSON.stringify(report));
		timings.clear();
		counts.clear();
		lastFlush = now;
	}
	if (enabled) {
		const interval = window.setInterval(flushPerformanceDiagnostics, 5e3);
		const stop = window.setTimeout(() => window.clearInterval(interval), 6e4);
		window.addEventListener("pagehide", () => {
			window.clearInterval(interval);
			window.clearTimeout(stop);
			flushPerformanceDiagnostics();
		}, { once: true });
	}
	var ApiError = class extends Error {
		kind;
		detail;
		resumeAt;
		constructor(kind, detail, resumeAt = null) {
			super(renderText(detail));
			this.kind = kind;
			this.detail = detail;
			this.resumeAt = resumeAt;
			this.name = "ApiError";
		}
	};
	var shaPattern$1 = /^[a-f0-9]{40}$/i;
	var abortError = () => new DOMException("Request cancelled", "AbortError");
	function parseTreeResponse(value, expectedSha) {
		if (!value || typeof value !== "object" || Array.isArray(value)) return null;
		const data = value;
		if (typeof data.sha !== "string" || !shaPattern$1.test(data.sha) || data.sha !== expectedSha || typeof data.truncated !== "boolean" || !Array.isArray(data.tree)) return null;
		const tree = [];
		for (const value of data.tree) {
			if (!value || typeof value !== "object" || Array.isArray(value)) return null;
			const item = value;
			if (typeof item.path !== "string" || !item.path || item.path.startsWith("/") || item.path.split("/").some((p) => !p || p === "." || p === "..") || typeof item.sha !== "string" || !shaPattern$1.test(item.sha) || typeof item.mode !== "string" || item.type !== "tree" && item.type !== "blob" && item.type !== "commit") return null;
			tree.push({
				path: item.path,
				name: item.path.slice(item.path.lastIndexOf("/") + 1),
				sha: item.sha,
				mode: item.mode,
				type: item.type
			});
		}
		return {
			sha: data.sha,
			truncated: data.truncated,
			tree
		};
	}
	function createGitHubClient(token) {
		const quota = {
			remaining: null,
			resumeAt: null,
			blockedUntil: null
		};
		async function request(path, signal) {
			if (signal.aborted) throw abortError();
			if (quota.blockedUntil && quota.blockedUntil > Date.now()) throw new ApiError("rate", msg("GitHub rate limit remains active. Resume after {time}.", { time: new Date(quota.blockedUntil) }), quota.blockedUntil);
			const headers = {
				Accept: "application/vnd.github+json",
				"X-GitHub-Api-Version": "2026-03-10"
			};
			if (token) headers.Authorization = "Bearer " + token;
			const pending = _GM.xmlHttpRequest({
				method: "GET",
				url: "https://api.github.com" + path,
				headers,
				responseType: "json",
				anonymous: true,
				redirect: "error",
				timeout: 3e4
			});
			const abort = () => pending.abort();
			signal.addEventListener("abort", abort, { once: true });
			try {
				const response = await pending;
				if (signal.aborted) throw abortError();
				if (new URL(response.finalUrl).origin !== "https://api.github.com") throw new ApiError("invalid", msg("GitHub API redirected outside the allowed origin."));
				const values = new Map(response.responseHeaders.split(/\r?\n/).filter((l) => l.includes(":")).map((l) => {
					const i = l.indexOf(":");
					return [l.slice(0, i).toLowerCase().trim(), l.slice(i + 1).trim()];
				}));
				const remaining = values.get("x-ratelimit-remaining");
				if (remaining !== void 0 && /^\d+$/.test(remaining)) quota.remaining = Number(remaining);
				const reset = Number(values.get("x-ratelimit-reset")) * 1e3;
				const retry = values.get("retry-after");
				let retryAt = retry ? /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1e3 : Date.parse(retry) : 0;
				if (!Number.isFinite(retryAt)) retryAt = 0;
				quota.resumeAt = Number.isFinite(reset) && reset > 0 ? reset : null;
				const secondaryLimit = typeof response.response?.message === "string" && /secondary rate limit/i.test(response.response.message);
				if (response.status === 429 || response.status === 403 && (quota.remaining === 0 || !!retry || secondaryLimit)) {
					const now = Date.now(), suggested = Math.max(retryAt, quota.remaining === 0 ? quota.resumeAt || 0 : 0);
					quota.blockedUntil = Math.max(quota.blockedUntil || 0, suggested > now ? suggested : now + 6e4);
					if (quota.remaining === 0 && (!quota.resumeAt || quota.resumeAt <= now)) quota.resumeAt = quota.blockedUntil;
					throw new ApiError("rate", msg("GitHub rate limit reached. Resume after {time}.", { time: new Date(quota.blockedUntil) }), quota.blockedUntil);
				}
				if (response.status === 401) throw new ApiError("auth", msg("GitHub rejected the Token (HTTP 401): invalid, expired or revoked. Replace or clear it in the Token configuration dialog."));
				if (response.status === 403) throw new ApiError("forbidden", msg(values.has("x-github-sso") ? "Organization SSO authorization is required." : "GitHub denied access. Check repository scope, organization approval and read-only permissions."));
				if (response.status === 404) throw new ApiError("not-found", msg("Repository or object not found, or the current credential has no access."));
				if (response.status === 409) throw new ApiError("conflict", msg("GitHub reported a repository conflict; this response alone does not prove it is empty."));
				if (response.status < 200 || response.status >= 300) throw new ApiError("network", msg("GitHub API request failed (HTTP {status}).", { status: String(response.status) }));
				if (!response.response || typeof response.response !== "object" || Array.isArray(response.response)) throw new ApiError("invalid", msg("Unrecognized GitHub API response."));
				return response.response;
			} catch (error) {
				if (signal.aborted) throw abortError();
				if (error instanceof ApiError) throw error;
				throw new ApiError("network", msg("GitHub API request failed. Check the network and userscript manager permissions."));
			} finally {
				signal.removeEventListener("abort", abort);
			}
		}
		const repoPath = (owner, repo) => "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);
		const checkedSha = (sha) => {
			if (!shaPattern$1.test(sha)) throw new ApiError("invalid", msg("GitHub returned an invalid object identifier."));
			return sha;
		};
		return {
			quota,
			async getIdentity(signal) {
				const data = await request("/user", signal);
				if (typeof data.id !== "number" || typeof data.login !== "string") throw new ApiError("invalid", msg("GitHub returned an invalid account identity."));
				return {
					id: data.id,
					login: data.login
				};
			},
			async getRepository(owner, repo, signal) {
				const data = await measureAsync("api.repository.request", 0, () => request(repoPath(owner, repo), signal));
				const visibility = data.visibility;
				if (typeof data.id !== "number" || visibility !== "public" && visibility !== "private" && visibility !== "internal") throw new ApiError("invalid", msg("GitHub returned invalid repository metadata."));
				return {
					owner,
					repo,
					repoId: data.id,
					visibility
				};
			},
			async resolveTree(page, repository, signal) {
				if (page.owner.toLowerCase() !== repository.owner.toLowerCase() || page.repo.toLowerCase() !== repository.repo.toLowerCase()) throw new ApiError("invalid", msg("Repository context changed."));
				const data = await measureAsync("api.commit.request", 0, () => request(repoPath(page.owner, page.repo) + "/git/commits/" + checkedSha(page.commitSha), signal));
				const tree = data.tree;
				if (data.sha !== page.commitSha || !tree || typeof tree !== "object" || !("sha" in tree) || typeof tree.sha !== "string") throw new ApiError("invalid", msg("GitHub returned a different commit or no root tree."));
				return {
					...page,
					...repository,
					rootTreeSha: checkedSha(tree.sha)
				};
			},
			async getTree(context, sha, recursive, signal) {
				const data = await measureAsync("api.tree.request", 0, () => request(repoPath(context.owner, context.repo) + "/git/trees/" + checkedSha(sha) + (recursive ? "?recursive=1" : ""), signal));
				const response = measureSync("api.tree.validate", Array.isArray(data.tree) ? data.tree.length : 0, () => parseTreeResponse(data, sha));
				if (!response) throw new ApiError("invalid", msg("GitHub returned invalid tree metadata."));
				return response;
			}
		};
	}
	var key = "ogt:credentials:v1";
	var empty = {
		id: "anonymous",
		token: null,
		login: null
	};
	async function current() {
		return await _GM.getValue(key, empty);
	}
	var scopeOf = (value) => ({
		id: value.id,
		login: value.login,
		authenticated: !!value.token
	});
	function isAbortError(error) {
		return error !== null && typeof error === "object" && "name" in error && error.name === "AbortError";
	}
	async function readAuthScope() {
		return scopeOf(await current());
	}
	async function readSavedToken(scope) {
		const value = await current();
		if (scope.id !== value.id || scope.authenticated !== !!value.token) throw new DOMException("Authorization changed", "AbortError");
		return value.token;
	}
	function isAuthScopeCurrent(scope) {
		const value = _GM_getValue(key, empty);
		return scope.id === value.id && scope.authenticated === !!value.token;
	}
	function withAuthLock(operation) {
		return navigator.locks.request("opsgittrees:authorization", operation);
	}
	async function getGitHubClient(scope) {
		const value = await current();
		if (scope.id !== value.id || scope.authenticated !== !!value.token) throw new DOMException("Authorization changed", "AbortError");
		return createGitHubClient(value.token);
	}
	function observeAuthScope(listener) {
		let stopped = false;
		const registration = Promise.resolve(_GM.addValueChangeListener(key, (_name, _old, value) => {
			if (!stopped) listener(scopeOf(value || empty));
		}));
		return () => {
			stopped = true;
			registration.then((id) => _GM.removeValueChangeListener(id));
		};
	}
	var CredentialError = class extends Error {
		stage;
		detail;
		constructor(stage, detail) {
			super(renderText(detail));
			this.stage = stage;
			this.detail = detail;
			this.name = "CredentialError";
		}
	};
	async function configureToken(input, signal = new AbortController().signal) {
		const token = input.trim();
		if (!token) throw new CredentialError("input", msg("Enter a Token to verify and save."));
		const before = await current();
		let identity;
		try {
			identity = await createGitHubClient(token).getIdentity(signal);
		} catch (error) {
			if (signal.aborted || isAbortError(error)) throw new DOMException("Token check cancelled", "AbortError");
			throw new CredentialError("identity", msg("{error} Existing credential kept.", { error: error instanceof ApiError ? error.detail : msg("Identity request could not be completed.") }));
		}
		return withAuthLock(async () => {
			const latest = await current();
			if (signal.aborted || latest.id !== before.id) throw new DOMException("Token check cancelled or authorization changed; candidate not saved", "AbortError");
			const value = {
				id: crypto.randomUUID(),
				token,
				login: identity.login
			};
			try {
				await _GM.setValue(key, value);
				const stored = await current();
				if (signal.aborted) {
					await _GM.setValue(key, {
						...before,
						id: crypto.randomUUID()
					});
					throw new DOMException("Token save cancelled", "AbortError");
				}
				if (stored.id !== value.id) throw new CredentialError("storage", msg("Stored credential could not be confirmed. Check the userscript manager."));
			} catch (error) {
				if (isAbortError(error) || error instanceof CredentialError) throw error;
				throw new CredentialError("storage", msg("Could not confirm the credential write. Check the userscript manager storage before retrying."));
			}
			return scopeOf(value);
		});
	}
	async function clearToken() {
		await withAuthLock(async () => {
			await _GM.setValue(key, {
				id: crypto.randomUUID(),
				token: null,
				login: null
			});
		});
	}
	var prefix = "ogt:data:v1:";
	var cachePrefix = "ogt:cache:v2:";
	var objectSha = /^[0-9a-f]{40}$/i;
	var cacheScope = (context, scope) => context.visibility === "public" ? "public" : scope.id;
	var viewKey = (context, scope) => prefix + JSON.stringify([
		"view",
		context.repoId,
		context.refKind,
		context.refName,
		cacheScope(context, scope)
	]);
	var commitKey = (context, scope) => cachePrefix + JSON.stringify([
		"commit",
		context.repoId,
		context.commitSha,
		cacheScope(context, scope)
	]);
	var blockKey = (context, scope, sha, recursive) => cachePrefix + JSON.stringify([
		"tree",
		context.repoId,
		sha,
		recursive,
		cacheScope(context, scope)
	]);
	function validTreeView(value) {
		if (!value || typeof value !== "object" || Array.isArray(value)) return false;
		const view = value;
		return Array.isArray(view.expanded) && view.expanded.every((path) => typeof path === "string") && typeof view.scrollTop === "number" && Number.isFinite(view.scrollTop) && view.scrollTop >= 0 && (view.anchorPath === null || typeof view.anchorPath === "string") && typeof view.anchorOffset === "number" && Number.isFinite(view.anchorOffset) && view.anchorOffset >= 0;
	}
	function validViewState(value) {
		if (!value || typeof value !== "object" || Array.isArray(value)) return false;
		const view = value;
		if (!validTreeView(view.browsing)) return false;
		if (view.search === null) return true;
		if (!view.search || typeof view.search !== "object" || Array.isArray(view.search)) return false;
		return typeof view.search.query === "string" && validTreeView(view.search.view) && Array.isArray(view.search.collapsed) && view.search.collapsed.every((path) => typeof path === "string");
	}
	function parseLegacy(key, value) {
		if (typeof value !== "string") return null;
		try {
			const record = JSON.parse(value);
			const identity = JSON.parse(key.slice(12));
			if (!record || record.schema !== 1 || !Array.isArray(identity) || !Number.isSafeInteger(identity[1]) || identity[1] <= 0 || typeof record.scope !== "string" || !record.scope || record.private !== (record.scope !== "public") || !Number.isFinite(record.usedAt) || record.usedAt < 0 || identity.at(-1) !== record.scope) return null;
			if (identity[0] === "tree" && identity.length === 4 && typeof identity[2] === "string" && objectSha.test(identity[2]) && Array.isArray(record.entries) && !("view" in record) && parseTreeResponse({
				sha: identity[2],
				truncated: false,
				tree: record.entries
			}, identity[2]) && record.entries.every((entry) => typeof entry.name === "string" && typeof entry.mode === "string")) return record;
			if (identity[0] === "view" && identity.length === 5 && [
				"branch",
				"tag",
				"commit"
			].includes(identity[2]) && typeof identity[3] === "string" && identity[3] && validViewState(record.view) && !("entries" in record)) return record;
			return null;
		} catch {
			return null;
		}
	}
	function parseCache(key, value) {
		if (!key.startsWith("ogt:cache:v2:") || typeof value !== "string") return null;
		try {
			const record = JSON.parse(value);
			const identity = JSON.parse(key.slice(13));
			if (!record || !Array.isArray(identity) || record.schema !== 2 || typeof record.repoId !== "number" || !Number.isSafeInteger(record.repoId) || record.repoId <= 0 || typeof record.scope !== "string" || !record.scope || typeof record.private !== "boolean" || record.private !== (record.scope !== "public") || typeof record.usedAt !== "number" || !Number.isFinite(record.usedAt) || record.usedAt < 0 || typeof record.treeSha !== "string" || !objectSha.test(record.treeSha) || identity[1] !== record.repoId) return null;
			if (record.kind === "commit") {
				if (identity.length !== 4 || identity[0] !== "commit" || identity[2] !== record.commitSha || identity[3] !== record.scope || typeof record.commitSha !== "string" || !objectSha.test(record.commitSha)) return null;
				return record;
			}
			if (identity.length !== 5 || identity[0] !== "tree" || identity[2] !== record.treeSha || identity[3] !== record.recursive || identity[4] !== record.scope || typeof record.recursive !== "boolean") return null;
			if (record.kind === "split") return record.recursive && !("response" in record) ? record : null;
			if (record.kind !== "response") return null;
			const response = parseTreeResponse(record.response, record.treeSha);
			if (!response) return null;
			record.response = response;
			return record;
		} catch {
			return null;
		}
	}
	var storageLock = "opsgittrees:storage";
	function keyIdentity(key, keyPrefix) {
		if (!key.startsWith(keyPrefix)) return null;
		try {
			const identity = JSON.parse(key.slice(keyPrefix.length));
			return Array.isArray(identity) ? identity : null;
		} catch {
			return null;
		}
	}
	function validRepoId(value) {
		return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
	}
	function legacyScopeForKey(key, kind) {
		const identity = keyIdentity(key, prefix);
		if (!identity || identity[0] !== kind || !validRepoId(identity[1])) return null;
		if (kind === "tree") return identity.length === 4 && typeof identity[2] === "string" && objectSha.test(identity[2]) && typeof identity[3] === "string" && identity[3] ? identity[3] : null;
		const refKind = identity[2];
		return identity.length === 5 && (refKind === "branch" || refKind === "tag" || refKind === "commit") && typeof identity[3] === "string" && identity[3] !== "" && typeof identity[4] === "string" && identity[4] ? identity[4] : null;
	}
	function cacheScopeForKey(key) {
		const identity = keyIdentity(key, cachePrefix);
		if (!identity || !validRepoId(identity[1])) return null;
		if (identity.length === 4 && identity[0] === "commit" && typeof identity[2] === "string" && objectSha.test(identity[2]) && typeof identity[3] === "string" && identity[3]) return identity[3];
		if (identity.length === 5 && identity[0] === "tree" && typeof identity[2] === "string" && objectSha.test(identity[2]) && typeof identity[3] === "boolean" && typeof identity[4] === "string" && identity[4]) return identity[4];
		return null;
	}
	function stalePrivateScopeForKey(key) {
		const scope = key.startsWith("ogt:cache:v2:") ? cacheScopeForKey(key) : legacyScopeForKey(key, "tree") ?? legacyScopeForKey(key, "view");
		return scope && scope !== "public" ? scope : null;
	}
	async function allowed(context, scope) {
		if (context.visibility === "public") return true;
		const now = await readAuthScope();
		return scope.authenticated && now.authenticated && now.id === scope.id && isAuthScopeCurrent(scope);
	}
	async function readCacheRecord(key, context, scope) {
		if (!await allowed(context, scope)) return null;
		const raw = await measureAsync("cache.block.get", 0, () => _GM.getValue(key));
		if (typeof raw === "string") countPerformance("cache.block.readChars", raw.length);
		const record = measureSync("cache.block.validate", typeof raw === "string" ? raw.length : 0, () => parseCache(key, raw));
		if (!record || record.scope !== cacheScope(context, scope) || record.private !== (context.visibility !== "public") || !await allowed(context, scope)) return null;
		return record;
	}
	async function deleteUnchanged(key, raw, scope) {
		return withAuthLock(async () => {
			if (!isAuthScopeCurrent(scope)) return false;
			const current = await _GM.getValue(key);
			if (!isAuthScopeCurrent(scope) || current !== raw) return false;
			await _GM.deleteValue(key);
			return true;
		});
	}
	async function readRecord(key, context, scope) {
		if (!await allowed(context, scope)) return null;
		const raw = await measureAsync("cache.view.get", 0, () => _GM.getValue(key));
		const record = measureSync("cache.view.validate", typeof raw === "string" ? raw.length : 0, () => parseLegacy(key, raw));
		if (!record || record.scope !== cacheScope(context, scope) || record.private !== (context.visibility !== "public") || !await allowed(context, scope)) return null;
		return record;
	}
	async function finishWrite(key, serialized, context, scope) {
		if (!await allowed(context, scope) || !await allowed(context, scope)) {
			await deleteUnchanged(key, serialized, await readAuthScope());
			throw new DOMException("Authorization changed", "AbortError");
		}
	}
	async function countDirectoryCache() {
		const keys = await measureAsync("cache.directory_count.list", 0, () => _GM.listValues());
		let count = 0;
		for (const key of keys) if (key.startsWith("ogt:cache:v2:") || legacyScopeForKey(key, "tree") !== null) count++;
		return count;
	}
	async function clearDirectoryCache() {
		await measureAsync("cache.directory_clear.locked", 0, () => withStorageLock(async () => {
			const keys = await measureAsync("cache.directory_clear.list", 0, () => _GM.listValues());
			for (const key of keys) if (key.startsWith("ogt:cache:v2:") || legacyScopeForKey(key, "tree") !== null) await _GM.deleteValue(key);
		}));
	}
	async function purgePrivateData() {
		await measureAsync("cache.private_cleanup.locked", 0, () => withStorageLock(async () => {
			const scope = await readAuthScope();
			const keys = await measureAsync("cache.private_cleanup.list", 0, () => _GM.listValues());
			for (const key of keys) {
				if (!isAuthScopeCurrent(scope)) return;
				const staleScope = stalePrivateScopeForKey(key);
				if (staleScope === null || staleScope === scope.id) continue;
				const raw = await measureAsync("cache.private_cleanup.get", 0, () => _GM.getValue(key));
				if (!isAuthScopeCurrent(scope)) return;
				await deleteUnchanged(key, raw, scope);
			}
		}));
	}
	function withStorageLock(operation) {
		if (!performanceDiagnosticsEnabled()) return navigator.locks.request(storageLock, operation);
		const waiting = performance.now();
		return navigator.locks.request(storageLock, async () => {
			recordPerformanceTiming("storage.lock.wait", performance.now() - waiting);
			return operation();
		});
	}
	async function writeRecord(key, context, scope, record) {
		const units = record.schema === 2 && record.kind === "response" ? record.response.tree.length : 0;
		await measureAsync("cache.write.total", units, () => withStorageLock(async () => {
			if (!await allowed(context, scope)) throw new DOMException("Authorization changed", "AbortError");
			const serialized = measureSync("cache.write.serialize", units, () => JSON.stringify(record));
			if (record.schema === 2 && record.kind === "response") {
				const raw = await measureAsync("cache.write.previous_get", 0, () => _GM.getValue(key));
				const previous = measureSync("cache.write.previous_validate", typeof raw === "string" ? raw.length : 0, () => parseCache(key, raw));
				if (!await allowed(context, scope)) throw new DOMException("Authorization changed", "AbortError");
				if (record.response.truncated && (previous?.kind === "split" || previous?.kind === "response" && !previous.response.truncated)) {
					await finishWrite(key, raw, context, scope);
					return;
				}
			}
			await measureAsync("cache.write.set", serialized.length, () => _GM.setValue(key, serialized));
			await finishWrite(key, serialized, context, scope);
		}));
	}
	async function readCommitTree(context, scope) {
		const record = await readCacheRecord(commitKey(context, scope), context, scope);
		return record?.kind === "commit" ? record.treeSha : null;
	}
	async function writeCommitTree(context, scope) {
		if (!Number.isSafeInteger(context.repoId) || context.repoId <= 0 || !objectSha.test(context.commitSha) || !objectSha.test(context.rootTreeSha)) throw new TypeError("Invalid commit cache identity");
		await writeRecord(commitKey(context, scope), context, scope, {
			schema: 2,
			kind: "commit",
			repoId: context.repoId,
			scope: cacheScope(context, scope),
			private: context.visibility !== "public",
			usedAt: Date.now(),
			commitSha: context.commitSha,
			treeSha: context.rootTreeSha
		});
	}
	async function readTreeBlock(context, scope, sha, recursive) {
		const record = await readCacheRecord(blockKey(context, scope, sha, recursive), context, scope);
		return record?.kind === "response" ? {
			kind: "response",
			response: record.response
		} : record?.kind === "split" ? { kind: "split" } : null;
	}
	async function writeTreeBlock(context, scope, sha, recursive, response) {
		const validated = parseTreeResponse(response, sha);
		if (!validated || !Number.isSafeInteger(context.repoId) || context.repoId <= 0 || typeof recursive !== "boolean") throw new TypeError("Invalid tree cache response");
		await writeRecord(blockKey(context, scope, sha, recursive), context, scope, {
			schema: 2,
			kind: "response",
			repoId: context.repoId,
			scope: cacheScope(context, scope),
			private: context.visibility !== "public",
			usedAt: Date.now(),
			treeSha: sha,
			recursive,
			response: validated
		});
	}
	async function readView(context, scope) {
		return (await readRecord(viewKey(context, scope), context, scope))?.view || null;
	}
	async function writeView(context, scope, view) {
		if (context.visibility !== "public" && (!scope.authenticated || !isAuthScopeCurrent(scope))) throw new DOMException("Authorization changed", "AbortError");
		const key = viewKey(context, scope);
		const serialized = measureSync("cache.view.serialize", 0, () => JSON.stringify({
			schema: 1,
			scope: cacheScope(context, scope),
			private: context.visibility !== "public",
			usedAt: Date.now(),
			view
		}));
		_GM_setValue(key, serialized);
		await measureAsync("cache.view.write", serialized.length, () => withStorageLock(() => finishWrite(key, serialized, context, scope)));
	}
	function parentPath(path) {
		const slash = path.lastIndexOf("/");
		return slash < 0 ? "" : path.slice(0, slash);
	}
	function ancestors(path) {
		const result = [];
		for (let parent = parentPath(path); parent; parent = parentPath(parent)) result.push(parent);
		return result;
	}
	var TreeIndex = class {
		entries = new Map();
		children = new Map([["", []]]);
		dirty = new Set();
		clear() {
			this.entries.clear();
			this.children.clear();
			this.dirty.clear();
		}
		add(entries, prefix = "") {
			measureSync("tree.index.add", entries.length, () => {
				for (const entry of entries) {
					const path = prefix ? prefix + "/" + entry.path : entry.path;
					for (const ancestor of ancestors(path).reverse()) if (!this.entries.has(ancestor)) this.insert({
						path: ancestor,
						name: ancestor.slice(ancestor.lastIndexOf("/") + 1),
						sha: "",
						mode: "040000",
						type: "tree"
					});
					this.insert({
						...entry,
						path,
						name: path.slice(path.lastIndexOf("/") + 1)
					});
				}
			});
		}
		insert(entry) {
			const old = this.entries.get(entry.path);
			this.entries.set(entry.path, entry);
			if (entry.type === "tree" && !this.children.has(entry.path)) this.children.set(entry.path, []);
			const parent = parentPath(entry.path);
			if (!this.children.has(parent)) this.children.set(parent, []);
			if (!old) this.children.get(parent).push(entry.path);
			this.dirty.add(parent);
		}
		view(state, pending = 0, reason) {
			return measureSync("tree.index.view", this.dirty.size, () => {
				for (const parent of this.dirty) this.children.get(parent)?.sort((a, b) => {
					const left = this.entries.get(a), right = this.entries.get(b);
					if (left.type === "tree" !== (right.type === "tree")) return left.type === "tree" ? -1 : 1;
					return left.name < right.name ? -1 : left.name > right.name ? 1 : 0;
				});
				this.dirty.clear();
				return {
					entries: this.entries,
					children: this.children,
					state,
					pending,
					reason
				};
			});
		}
	};
	var emptyTreeSha = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
	function startPreload(context, scope, client, onChange, signal) {
		const index = new TreeIndex();
		const queue = context.rootTreeSha === emptyTreeSha ? [] : [{
			sha: context.rootTreeSha,
			prefix: "",
			recursive: true
		}];
		const missing = [];
		const responses = new Map();
		const activeKeys = new Map();
		let visible = new Set();
		let active = 0, batchRequests = 0, timer;
		let stopped = false, halted = false, terminalIncomplete = false;
		let state = "loading";
		let reason, storageReason;
		let canResume = false;
		let resumeAt;
		const hasPendingKey = (key) => queue.some((task) => keyOf(task) === key) || missing.some((task) => keyOf(task) === key);
		const releaseResponse = (key) => {
			if (!responses.get(key)?.settled) return;
			if (!(activeKeys.get(key) || 0) && !hasPendingKey(key)) responses.delete(key);
		};
		const dropSettledResponses = () => {
			for (const key of responses.keys()) releaseResponse(key);
		};
		const incompleteReason = msg("GitHub truncated a non-recursive directory listing. Results remain incomplete; this API cannot enumerate all entries.");
		const emit = () => {
			if (signal.aborted) return;
			const view = index.view(state, halted ? 0 : queue.length + missing.length + active, reason || (terminalIncomplete ? incompleteReason : storageReason));
			measureSync("preload.publish", view.entries.size, () => onChange({
				...view,
				canResume,
				resumeAt
			}));
		};
		const keyOf = (task) => task.sha + ":" + task.recursive;
		const priority = (task) => !task.prefix || context.path === task.prefix || context.path.startsWith(task.prefix + "/") ? 0 : visible.has(task.prefix) ? 1 : 2;
		function halt(message) {
			halted = true;
			clearTimeout(timer);
			queue.length = 0;
			missing.length = 0;
			responses.clear();
			if (context.visibility !== "public") index.clear();
			state = "failed";
			reason = message;
			canResume = false;
			resumeAt = void 0;
			emit();
		}
		function current() {
			if (signal.aborted || halted) return false;
			if (context.visibility !== "public" && !isAuthScopeCurrent(scope)) {
				halt(msg("Authorization changed; private index cleared."));
				return false;
			}
			return true;
		}
		function storageFailure(error) {
			if (isAbortError(error)) halt(msg("Authorization changed; private index cleared."));
			else storageReason = msg("Persistent cache unavailable; index remains usable in memory.");
		}
		async function readCached(task) {
			try {
				return await measureAsync("cache.block.read", 0, () => readTreeBlock(context, scope, task.sha, task.recursive));
			} catch (error) {
				if (current()) storageFailure(error);
				return null;
			}
		}
		function pause(message, nextState, retry, at) {
			stopped = true;
			dropSettledResponses();
			const barrier = Math.max(resumeAt || 0, at || 0, client.quota.blockedUntil || 0) || void 0;
			if (retry && resumeAt && resumeAt > Date.now() && (!at || at < resumeAt)) {
				resumeAt = barrier;
				emit();
				return;
			}
			state = nextState;
			reason = message;
			canResume = retry;
			resumeAt = barrier;
			emit();
		}
		function schedule() {
			if (!current()) return;
			const quota = client.quota;
			if (quota.resumeAt && Date.now() >= quota.resumeAt) {
				quota.remaining = null;
				quota.resumeAt = null;
			}
			queue.sort((a, b) => priority(a) - priority(b));
			missing.sort((a, b) => priority(a) - priority(b));
			while (active < 2) {
				let task = queue.shift();
				const network = !task;
				if (!task) {
					const shared = missing.findIndex((candidate) => responses.has(keyOf(candidate)));
					if (shared >= 0) task = missing.splice(shared, 1)[0];
					else {
						if (!missing.length || stopped) break;
						if (quota.blockedUntil && quota.blockedUntil > Date.now()) {
							pause(msg("GitHub rate limit remains active."), "paused", true, quota.blockedUntil);
							break;
						}
						if (quota.remaining !== null && quota.remaining <= 5) {
							pause(msg("GitHub request quota is low. Loaded paths remain usable; continue after the quota resets."), "paused", true, quota.resumeAt || void 0);
							break;
						}
						if (batchRequests >= 40) break;
						task = missing.shift();
					}
				}
				if (!task || !current()) break;
				active++;
				run(task, network);
			}
			if (!queue.length && !missing.length && !active) {
				state = terminalIncomplete ? "partial" : "complete";
				canResume = false;
				resumeAt = void 0;
				responses.clear();
				emit();
			} else if (!active && missing.length && !stopped && batchRequests >= 40 && !timer) timer = setTimeout(() => {
				timer = void 0;
				batchRequests = 0;
				schedule();
			}, 0);
		}
		async function run(task, network) {
			const runKey = keyOf(task);
			activeKeys.set(runKey, (activeKeys.get(runKey) || 0) + 1);
			let publish = false;
			try {
				let data;
				if (!network) {
					const cached = await readCached(task);
					if (!current()) return;
					if (cached?.kind === "response") {
						data = cached.response;
						countPerformance("cache.block.hit");
					} else {
						countPerformance("cache.block.miss");
						if (task.recursive) {
							const enumeration = {
								...task,
								recursive: false
							};
							const direct = await readCached(enumeration);
							if (!current()) return;
							if (direct?.kind === "response") {
								countPerformance("cache.block.hit");
								task = enumeration;
								data = direct.response;
							} else {
								countPerformance("cache.block.miss");
								if (cached?.kind === "split") {
									countPerformance("cache.block.split");
									task = enumeration;
								}
							}
						}
					}
					if (!data) {
						missing.push(task);
						return;
					}
				} else {
					const key = keyOf(task);
					let slot = responses.get(key);
					if (!slot) {
						batchRequests++;
						publish = true;
						const created = {
							promise: measureAsync("api.tree.wait", 0, () => client.getTree(context, task.sha, task.recursive, signal)),
							settled: false
						};
						responses.set(key, created);
						slot = created;
						created.promise.then(() => {
							created.settled = true;
							if (responses.get(key) === created) releaseResponse(key);
						}, () => {
							created.settled = true;
							if (responses.get(key) === created) responses.delete(key);
						});
					}
					data = await slot.promise;
					if (!current()) return;
				}
				index.add(data.tree, task.prefix);
				if (task.recursive && data.truncated) queue.push({
					...task,
					recursive: false
				});
				else if (!task.recursive) {
					if (data.truncated) terminalIncomplete = true;
					for (const entry of data.tree) if (entry.type === "tree") queue.push({
						sha: entry.sha,
						prefix: task.prefix ? task.prefix + "/" + entry.path : entry.path,
						recursive: true
					});
				}
				if (!stopped) state = "partial";
				emit();
				schedule();
				if (publish && current()) try {
					await measureAsync("cache.block.write", data.tree.length, () => writeTreeBlock(context, scope, task.sha, task.recursive, data));
				} catch (error) {
					if (current()) storageFailure(error);
				}
			} catch (error) {
				if (!current()) return;
				if (isAbortError(error)) {
					halt(msg("Authorization changed; private index cleared."));
					return;
				}
				responses.delete(keyOf(task));
				const failure = error instanceof ApiError ? error : new ApiError("network", msg("Directory request failed."));
				const retry = failure.kind === "rate" || failure.kind === "network";
				if (context.visibility !== "public" && !retry) {
					halt(failure.detail);
					return;
				}
				missing.unshift(task);
				pause(failure.detail, failure.kind === "rate" ? "paused" : "failed", retry, failure.resumeAt || void 0);
			} finally {
				active--;
				const remaining = (activeKeys.get(runKey) || 1) - 1;
				if (remaining > 0) activeKeys.set(runKey, remaining);
				else activeKeys.delete(runKey);
				releaseResponse(runKey);
				if (current()) {
					emit();
					schedule();
				}
			}
		}
		signal.addEventListener("abort", () => {
			clearTimeout(timer);
			queue.length = 0;
			missing.length = 0;
			responses.clear();
		}, { once: true });
		queueMicrotask(() => {
			if (current()) {
				emit();
				schedule();
			}
		});
		return {
			resume() {
				if (!current() || !stopped || !canResume || resumeAt && Date.now() < resumeAt) return;
				if (client.quota.blockedUntil && client.quota.blockedUntil > Date.now()) return;
				if (client.quota.remaining !== null && client.quota.remaining <= 5 && (!client.quota.resumeAt || Date.now() < client.quota.resumeAt)) return;
				stopped = false;
				state = "partial";
				reason = void 0;
				canResume = false;
				resumeAt = void 0;
				batchRequests = 0;
				queue.push(...missing.splice(0));
				schedule();
			},
			prioritize(paths) {
				visible = new Set(paths);
			}
		};
	}
	var RepositorySession = class {
		context;
		scope;
		client;
		sidebar;
		controller = new AbortController();
		isCurrent;
		canRender;
		onComplete;
		onPrivateFailure;
		saveTimer;
		frame = 0;
		cacheWarning;
		currentIndex;
		preloadHandle;
		stopped = false;
		painted = false;
		constructor(options) {
			this.context = options.context;
			this.scope = options.scope;
			this.client = options.client;
			this.sidebar = options.sidebar;
			this.isCurrent = options.isCurrent;
			this.canRender = options.canRender;
			this.onComplete = options.onComplete;
			this.onPrivateFailure = options.onPrivateFailure;
			this.cacheWarning = options.cacheWarning;
		}
		get index() {
			return this.currentIndex;
		}
		get preload() {
			return this.preloadHandle;
		}
		matches(page) {
			return this.context.owner === page.owner && this.context.repo === page.repo && this.context.refKind === page.refKind && this.context.refName === page.refName && this.context.commitSha === page.commitSha;
		}
		updatePage(page) {
			Object.assign(this.context, page);
		}
		setCacheWarning(message) {
			this.cacheWarning = message;
		}
		async start(cached) {
			let saved = null;
			try {
				saved = await measureAsync("cache.view.read", 0, () => readView(this.context, this.scope));
			} catch (error) {
				if (!this.isCurrent() || isAbortError(error)) return;
				this.cacheWarning = msg("Persistent cache unavailable; index remains usable in memory.");
			}
			if (!this.isCurrent() || this.controller.signal.aborted) return;
			if (saved) this.sidebar.restoreView(saved);
			this.sidebar.setCurrentPath(this.context.path);
			if (this.context.visibility !== "public" && !this.controller.signal.aborted) {
				if (!isAuthScopeCurrent(this.scope)) {
					this.stop(false);
					return;
				}
			}
			if (cached) {
				this.publish(this.display(cached));
				this.onComplete(cached);
				return;
			}
			const render = () => {
				this.frame = 0;
				if (!this.controller.signal.aborted && this.isCurrent() && this.currentIndex && this.canRender()) this.publish(this.currentIndex);
			};
			this.controller.signal.addEventListener("abort", () => cancelAnimationFrame(this.frame), { once: true });
			this.preloadHandle = startPreload(this.context, this.scope, this.client, (view) => {
				if (this.controller.signal.aborted || !this.isCurrent() || this.stopped) return;
				this.currentIndex = this.display(view);
				if (!this.frame) this.frame = requestAnimationFrame(render);
				if (view.state === "complete") this.onComplete(view);
				else if (view.state === "failed" && !view.canResume && this.context.visibility !== "public") {
					this.controller.abort();
					this.currentIndex = void 0;
					this.onPrivateFailure();
					this.sidebar.setIndex({
						entries: new Map(),
						children: new Map(),
						state: "failed",
						pending: 0,
						reason: view.reason
					});
				}
			}, this.controller.signal);
		}
		scheduleViewSave() {
			clearTimeout(this.saveTimer);
			this.saveTimer = setTimeout(() => this.saveView(), 300);
		}
		saveView() {
			clearTimeout(this.saveTimer);
			this.saveTimer = void 0;
			if (this.stopped) return;
			const view = this.sidebar.getView();
			writeView(this.context, this.scope, view).catch((error) => {
				if (!isAbortError(error) && this.isCurrent()) this.sidebar.setConnectionStatus(msg("Reading position could not be saved. Check manager storage."));
			});
		}
		resume() {
			this.preloadHandle?.resume();
		}
		prioritize(paths) {
			this.preloadHandle?.prioritize(paths);
		}
		stop(save = true) {
			if (save) this.saveView();
			else {
				clearTimeout(this.saveTimer);
				this.saveTimer = void 0;
			}
			this.stopped = true;
			this.controller.abort();
			this.preloadHandle = void 0;
		}
		publish(view) {
			this.currentIndex = view;
			this.sidebar.setIndex(view);
			if (!this.painted && view.entries.size) {
				this.painted = true;
				recordPerformanceTiming("application.firstTreeSinceNavigation", performance.now(), view.entries.size);
			}
		}
		display(view) {
			return view.reason || !this.cacheWarning ? view : {
				...view,
				reason: this.cacheWarning
			};
		}
	};
	var settingsKey = "ogt:settings:v1";
	function normalizeSettings(value) {
		return {
			collapsed: typeof value?.collapsed === "boolean" ? value.collapsed : false,
			width: typeof value?.width === "number" && Number.isFinite(value.width) ? Math.max(200, Math.min(480, value.width)) : 280,
			side: value?.side === "right" ? "right" : "left",
			shortcutsEnabled: value?.shortcutsEnabled !== false,
			language: value?.language === "en" || value?.language === "zh-CN" ? value.language : "auto",
			iconTheme: value?.iconTheme === "material" || value?.iconTheme === "atom" ? value.iconTheme : "default"
		};
	}
	async function readSettings() {
		return normalizeSettings(await _GM.getValue(settingsKey, {}));
	}
	async function writeSettings(changes) {
		await navigator.locks.request("opsgittrees:settings", async () => {
			await _GM.setValue(settingsKey, {
				...await readSettings(),
				...changes
			});
		});
	}
	function observeSettings(listener) {
		let stopped = false;
		const registration = Promise.resolve(_GM.addValueChangeListener(settingsKey, (_name, _old, value) => {
			if (!stopped) listener(normalizeSettings(value));
		}));
		return () => {
			stopped = true;
			registration.then((id) => _GM.removeValueChangeListener(id));
		};
	}
	async function createSettingsController(onChange, onError) {
		let current = await readSettings();
		const pendingSettings = {};
		let writingSettings = false, stopped = false;
		let settingsTimer;
		function apply(next) {
			current = next;
			onChange(next);
		}
		function flush() {
			clearTimeout(settingsTimer);
			if (writingSettings || !Object.keys(pendingSettings).length) return;
			const changes = { ...pendingSettings };
			writingSettings = true;
			writeSettings(changes).catch(() => {
				if (!stopped) onError();
			}).finally(() => {
				for (const key of Object.keys(changes)) if (pendingSettings[key] === changes[key]) delete pendingSettings[key];
				writingSettings = false;
				flush();
			});
		}
		const stopObserving = observeSettings((next) => apply({
			...next,
			...pendingSettings
		}));
		try {
			apply({
				...await readSettings(),
				...pendingSettings
			});
		} catch (error) {
			stopObserving();
			throw error;
		}
		return {
			get current() {
				return current;
			},
			change(next) {
				const immediate = current.side !== next.side || current.shortcutsEnabled !== next.shortcutsEnabled || current.language !== next.language || current.iconTheme !== next.iconTheme;
				if (current.collapsed !== next.collapsed) pendingSettings.collapsed = next.collapsed;
				if (current.width !== next.width) pendingSettings.width = next.width;
				if (current.side !== next.side) pendingSettings.side = next.side;
				if (current.shortcutsEnabled !== next.shortcutsEnabled) pendingSettings.shortcutsEnabled = next.shortcutsEnabled;
				if (current.language !== next.language) pendingSettings.language = next.language;
				if (current.iconTheme !== next.iconTheme) pendingSettings.iconTheme = next.iconTheme;
				apply(next);
				clearTimeout(settingsTimer);
				if (immediate) flush();
				else settingsTimer = setTimeout(flush, 300);
			},
			flush,
			stop() {
				stopped = true;
				stopObserving();
				flush();
			}
		};
	}
	var shaPattern = /^[a-f0-9]{40}$/i;
	var normalPath = (path) => decodeURIComponent(path).replace(/\/$/, "");
	var reservedRoots = new Set([
		"settings",
		"orgs",
		"organizations",
		"users",
		"search",
		"marketplace",
		"collections",
		"topics",
		"explore",
		"login",
		"logout",
		"join",
		"signup",
		"features",
		"enterprise",
		"pricing",
		"sponsors",
		"notifications",
		"account",
		"customer-stories",
		"solutions",
		"security",
		"about",
		"site",
		"readme",
		"apps",
		"codespaces",
		"discussions",
		"events",
		"contact",
		"education",
		"resources"
	]);
	var scalarObject = String.raw`\{((?:[^{}"]|"(?:\\.|[^"\\])*")*)\}`;
	var streamRepo = new RegExp(String.raw`\brepo:\$R\[\d+\]=` + scalarObject);
	var streamRoute = new RegExp(String.raw`\bpayload:\$R\[\d+\]=\{(?:path:("(?:\\.|[^"\\])*"),refInfo:\$R\[\d+\]=` + scalarObject + String.raw`|codeLineWrapEnabled:![01],refInfo:\$R\[\d+\]=` + scalarObject + String.raw`,path:("(?:\\.|[^"\\])*"))`, "g");
	function scalarFields(source) {
		const fields = {};
		for (const [, key, value] of source.matchAll(/(?:^|,)(\w+):("(?:\\.|[^"\\])*"|\d+|!0|!1)(?=,|$)/g)) fields[key] = value === "!0" ? true : value === "!1" ? false : JSON.parse(value);
		return fields;
	}
	function scriptPayload(script, url) {
		const source = script.textContent || "";
		if (script.getAttribute("data-target") === "react-app.embeddedData") return JSON.parse(source || "{}").payload;
		if (!script.hasAttribute("data-tsr-stream-part") || !source.startsWith("$_TSR.router=")) return;
		const repository = streamRepo.exec(source);
		if (!repository) return;
		const repo = scalarFields(repository[1]);
		if (typeof repo.ownerLogin !== "string" || typeof repo.name !== "string") return;
		for (const route of source.matchAll(streamRoute)) {
			const refInfo = scalarFields(route[2] || route[3]);
			if (typeof refInfo.name !== "string" || typeof refInfo.currentOid !== "string" || refInfo.refType !== "branch" && refInfo.refType !== "tag" && refInfo.refType !== "commit") continue;
			const view = url.pathname.split("/")[3];
			const name = view === "blob" ? "codeViewBlobLayoutRoute" : view === "tree" ? "codeViewTreeRoute" : "codeViewRepoRoute";
			return {
				codeViewLayoutRoute: { repo: {
					ownerLogin: repo.ownerLogin,
					name: repo.name,
					id: repo.id,
					public: repo.public,
					private: repo.private,
					isEmpty: repo.isEmpty === true
				} },
				[name]: {
					path: JSON.parse(route[1] || route[4]),
					refInfo: {
						name: refInfo.name,
						currentOid: refInfo.currentOid,
						refType: refInfo.refType
					}
				}
			};
		}
	}
	function readInitialPage(doc, url) {
		let page = readPage(doc, url);
		if (doc.readyState !== "loading") return Promise.resolve(page);
		const { promise, resolve } = Promise.withResolvers();
		const inspect = (node) => {
			if (!(node instanceof Element) || page.kind !== "unresolved") return;
			const scripts = node.tagName === "SCRIPT" ? [node] : node.querySelectorAll("script[data-target=\"react-app.embeddedData\"],script[data-tsr-stream-part]");
			for (const script of scripts) try {
				const payload = scriptPayload(script, url);
				if (!payload) continue;
				const next = readPage(doc, url, payload);
				if (next.kind === "code" || next.kind === "empty") {
					page = next;
					observer.disconnect();
					return;
				}
			} catch {}
		};
		const observer = new MutationObserver((records) => {
			for (const record of records) {
				if (record.target instanceof HTMLScriptElement) inspect(record.target);
				for (const node of record.addedNodes) inspect(node);
				for (const node of record.removedNodes) inspect(node);
			}
		});
		observer.observe(doc, {
			childList: true,
			subtree: true
		});
		doc.addEventListener("DOMContentLoaded", () => {
			observer.disconnect();
			resolve(page.kind === "unresolved" ? readPage(doc, url) : page);
		}, { once: true });
		return promise;
	}
	function readPage(doc, url, payload) {
		if (url.origin !== "https://github.com") return { kind: "outside" };
		const parts = url.pathname.split("/").filter(Boolean);
		if (parts.length < 2 || parts.length > 2 && parts[2] !== "tree" && parts[2] !== "blob") return { kind: "outside" };
		let owner, repo;
		try {
			owner = decodeURIComponent(parts[0]);
			repo = decodeURIComponent(parts[1]);
		} catch {
			return {
				kind: "unresolved",
				message: msg("Invalid repository URL")
			};
		}
		if (reservedRoots.has(owner.toLowerCase())) return { kind: "outside" };
		const unresolved = {
			kind: "unresolved",
			message: msg("Waiting for GitHub repository context…")
		};
		try {
			if (!payload) for (const script of doc.querySelectorAll("react-app[app-name=\"code-view\"] script[data-target=\"react-app.embeddedData\"],script[data-tsr-stream-part]")) {
				payload = scriptPayload(script, url);
				if (payload) break;
			}
			const repository = (payload?.codeViewLayoutRoute)?.repo;
			if (repository?.ownerLogin?.toLowerCase() !== owner.toLowerCase() || repository?.name?.toLowerCase() !== repo.toLowerCase()) {
				const nwo = doc.querySelector("meta[name=\"octolytics-dimension-repository_nwo\"]")?.getAttribute("content");
				const empty = [...doc.querySelectorAll("h3")].some((el) => el.textContent?.trim() === "This repository is empty.");
				return parts.length === 2 && empty && nwo?.toLowerCase() === (owner + "/" + repo).toLowerCase() ? {
					kind: "empty",
					owner,
					repo
				} : unresolved;
			}
			if (repository.isEmpty === true && parts.length === 2) return {
				kind: "empty",
				owner,
				repo
			};
			const view = parts.length === 2 ? "root" : parts[2];
			const route = view === "root" ? payload?.codeViewRepoRoute : view === "tree" ? payload?.codeViewTreeRoute : payload?.codeViewBlobLayoutRoute;
			const ref = route?.refInfo;
			if (typeof route?.path !== "string" || typeof ref?.name !== "string" || !shaPattern.test(ref?.currentOid || "")) return unresolved;
			const path = route.path === "/" ? "" : route.path;
			const refKind = ref.refType === "branch" || ref.refType === "tag" || ref.refType === "commit" ? ref.refType : ref.name === ref.currentOid ? "commit" : null;
			if (!refKind) return unresolved;
			const context = {
				owner,
				repo,
				refName: ref.name,
				commitSha: ref.currentOid,
				refKind,
				path,
				view
			};
			const expected = view === "root" ? "/" + owner + "/" + repo : "/" + owner + "/" + repo + "/" + view + "/" + ref.name + (path ? "/" + path : "");
			if (normalPath(url.pathname) !== expected.replace(/\/$/, "")) return unresolved;
			const publicRepoId = Number.isSafeInteger(repository.id) && repository.id > 0 && repository.public === true && repository.private === false ? repository.id : void 0;
			return publicRepoId ? {
				kind: "code",
				context,
				publicRepoId
			} : {
				kind: "code",
				context
			};
		} catch {
			return unresolved;
		}
	}
	async function resolvePage(doc, url, signal) {
		const page = readPage(doc, url);
		if (page.kind !== "unresolved") return page;
		const parts = url.pathname.split("/").filter(Boolean);
		const target = new URL(url.href);
		if (parts[2] === "blob") target.pathname = "/" + [
			...parts.slice(0, 2),
			"_layout",
			...parts.slice(3)
		].join("/");
		const request = async (endpoint) => {
			const response = await fetch(endpoint.href, {
				signal,
				credentials: "same-origin",
				headers: {
					Accept: "application/json",
					"GitHub-Is-React": "true"
				}
			});
			if (!response.ok || new URL(response.url).origin !== url.origin) throw new ApiError("invalid", msg("Could not read the current GitHub page context."));
			return response;
		};
		const response = await request(target);
		if (!response.headers.get("content-type")?.includes("application/json")) return readPage(new DOMParser().parseFromString(await response.text(), "text/html"), url);
		const payload = (await response.json()).payload;
		if (!payload || typeof payload !== "object" || Array.isArray(payload)) return page;
		if (!payload.codeViewLayoutRoute) payload.codeViewLayoutRoute = (await (await request(new URL("/" + parts.slice(0, 2).join("/") + "/_layout", url))).json()).payload?.codeViewLayoutRoute;
		return readPage(doc, url, payload);
	}
	function fileUrl(context, path) {
		return "https://github.com/" + encodeURIComponent(context.owner) + "/" + encodeURIComponent(context.repo) + "/blob/" + encodeURIComponent(context.refName) + "/" + path.split("/").map(encodeURIComponent).join("/");
	}
	function parentDirectoryUrl(context, path) {
		const parent = path.slice(0, Math.max(0, path.lastIndexOf("/")));
		return "https://github.com/" + encodeURIComponent(context.owner) + "/" + encodeURIComponent(context.repo) + "/tree/" + encodeURIComponent(context.refName) + (parent ? "/" + parent.split("/").map(encodeURIComponent).join("/") : "");
	}
	function relayPageNavigation(href) {
		try {
			history.pushState({}, "", href);
			window.dispatchEvent(new PopStateEvent("popstate"));
		} catch {
			window.location.assign(href);
		}
	}
	function observePage(onChange) {
		let frame = 0;
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(() => {
				frame = 0;
				onChange();
			});
		};
		const events = [
			"turbo:render",
			"turbo:load",
			"pjax:end"
		];
		events.forEach((event) => document.addEventListener(event, schedule));
		window.addEventListener("popstate", schedule);
		const observer = new MutationObserver((records) => {
			if (records.some((r) => [...r.removedNodes].some((n) => n instanceof Element) || [...r.addedNodes].some((n) => n instanceof Element && n.id !== "opsgittrees"))) schedule();
		});
		observer.observe(document.documentElement, {
			childList: true,
			subtree: true
		});
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			events.forEach((e) => document.removeEventListener(e, schedule));
			window.removeEventListener("popstate", schedule);
		};
	}
	function observeTheme(listener) {
		const media = matchMedia("(prefers-color-scheme: dark)");
		const update = () => {
			const mode = document.documentElement.getAttribute("data-color-mode");
			listener(mode === "dark" || mode !== "light" && media.matches);
		};
		const observer = new MutationObserver(update);
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: [
				"data-color-mode",
				"data-light-theme",
				"data-dark-theme"
			]
		});
		media.addEventListener("change", update);
		update();
		return () => {
			observer.disconnect();
			media.removeEventListener("change", update);
		};
	}
	function reservePageSpace(width, side = "left") {
		const body = document.body;
		const original = {
			left: body.style.getPropertyValue("margin-left"),
			leftPriority: body.style.getPropertyPriority("margin-left"),
			right: body.style.getPropertyValue("margin-right"),
			rightPriority: body.style.getPropertyPriority("margin-right")
		};
		const computed = getComputedStyle(body);
		const base = {
			left: computed.marginLeft,
			right: computed.marginRight
		};
		let currentWidth = width, currentSide = side;
		function restore() {
			if (original.left) body.style.setProperty("margin-left", original.left, original.leftPriority);
			else body.style.removeProperty("margin-left");
			if (original.right) body.style.setProperty("margin-right", original.right, original.rightPriority);
			else body.style.removeProperty("margin-right");
		}
		function apply() {
			restore();
			const property = currentSide === "left" ? "margin-left" : "margin-right";
			const value = currentSide === "left" ? base.left : base.right;
			body.style.setProperty(property, "calc(" + value + " + " + currentWidth + "px)", "important");
		}
		apply();
		return {
			setWidth(next) {
				currentWidth = next;
				apply();
			},
			setSide(next) {
				currentSide = next;
				apply();
			},
			destroy: restore
		};
	}
	var defaultAttributes = {
		xmlns: "http://www.w3.org/2000/svg",
		width: 24,
		height: 24,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": 2,
		"stroke-linecap": "round",
		"stroke-linejoin": "round"
	};
	var createSVGElement = ([tag, attrs, children]) => {
		const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
		Object.keys(attrs).forEach((name) => {
			element.setAttribute(name, String(attrs[name]));
		});
		if (children?.length) children.forEach((child) => {
			const childElement = createSVGElement(child);
			element.appendChild(childElement);
		});
		return element;
	};
	var createElement = (iconNode, customAttrs = {}) => {
		return createSVGElement([
			"svg",
			{
				...defaultAttributes,
				...customAttrs
			},
			iconNode
		]);
	};
	var icons = {
		settings: [["path", { d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" }], ["circle", {
			cx: "12",
			cy: "12",
			r: "3"
		}]],
		back: [["path", { d: "m15 18-6-6 6-6" }]],
		down: [["path", { d: "m6 9 6 6 6-6" }]],
		right: [["path", { d: "m9 18 6-6-6-6" }]],
		branch: [
			["path", { d: "M15 6a9 9 0 0 0-9 9V3" }],
			["circle", {
				cx: "18",
				cy: "6",
				r: "3"
			}],
			["circle", {
				cx: "6",
				cy: "18",
				r: "3"
			}]
		],
		folder: [["path", { d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" }]],
		file: [["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" }], ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5" }]],
		link: [
			["path", { d: "M15 3h6v6" }],
			["path", { d: "M10 14 21 3" }],
			["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }]
		],
		search: [["path", { d: "m21 21-4.34-4.34" }], ["circle", {
			cx: "11",
			cy: "11",
			r: "8"
		}]],
		locate: [
			["line", {
				x1: "2",
				x2: "5",
				y1: "12",
				y2: "12"
			}],
			["line", {
				x1: "19",
				x2: "22",
				y1: "12",
				y2: "12"
			}],
			["line", {
				x1: "12",
				x2: "12",
				y1: "2",
				y2: "5"
			}],
			["line", {
				x1: "12",
				x2: "12",
				y1: "19",
				y2: "22"
			}],
			["circle", {
				cx: "12",
				cy: "12",
				r: "7"
			}],
			["circle", {
				cx: "12",
				cy: "12",
				r: "3"
			}]
		],
		close: [["path", { d: "M18 6 6 18" }], ["path", { d: "m6 6 12 12" }]],
		eye: [["path", { d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" }], ["circle", {
			cx: "12",
			cy: "12",
			r: "3"
		}]],
		eyeOff: [
			["path", { d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" }],
			["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242" }],
			["path", { d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" }],
			["path", { d: "m2 2 20 20" }]
		],
		loading: [["path", { d: "M21 12a9 9 0 1 1-6.219-8.56" }]],
		panelLeft: [["rect", {
			width: "18",
			height: "18",
			x: "3",
			y: "3",
			rx: "2"
		}], ["path", { d: "M9 3v18" }]],
		panelRight: [["rect", {
			width: "18",
			height: "18",
			x: "3",
			y: "3",
			rx: "2"
		}], ["path", { d: "M15 3v18" }]]
	};
	function svgIcon(name, className = "") {
		return createElement(icons[name], {
			"aria-hidden": "true",
			focusable: "false",
			class: "lucide" + (className ? " " + className : "")
		});
	}
	var credential_window_default = ":host{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light;--bg:var(--overlay-bgColor,var(--bgColor-default,var(--color-canvas-default,#fff)));--input:var(--bgColor-default,var(--color-canvas-default,#fff));--fg:var(--fgColor-default,var(--color-fg-default,#1f2328));--muted:var(--fgColor-muted,var(--color-fg-muted,#59636e));--border:var(--borderColor-default,var(--color-border-default,#d1d9e0));--subtle:var(--bgColor-muted,var(--color-canvas-subtle,#f6f8fa));--accent:var(--fgColor-accent,var(--color-accent-fg,#0969da));--primary-bg:var(--button-primary-bgColor-rest,var(--color-btn-primary-bg,#1f883d));--primary-hover:var(--button-primary-bgColor-hover,var(--color-btn-primary-hover-bg,#1c8139));--primary-fg:var(--button-primary-fgColor-rest,var(--color-btn-primary-text,#fff));--primary-border:var(--button-primary-borderColor-rest,var(--color-btn-primary-border,#1f232826));--button-bg:var(--button-default-bgColor-rest,var(--control-bgColor-rest,#f6f8fa));--button-hover:var(--button-default-bgColor-hover,var(--control-bgColor-hover,#eff2f5));--error:var(--fgColor-danger,var(--color-danger-fg,#d1242f));--success:var(--fgColor-success,var(--color-success-fg,#1a7f37));--mono:\"SFMono-Regular\",Consolas,\"Liberation Mono\",monospace;color:var(--fg);font:13px/1.5 -apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif}:host([data-theme=dark]){--lightningcss-light: ;--lightningcss-dark:initial;color-scheme:dark;--bg:var(--overlay-bgColor,var(--bgColor-default,var(--color-canvas-default,#0d1117)));--input:var(--bgColor-default,var(--color-canvas-default,#0d1117));--fg:var(--fgColor-default,var(--color-fg-default,#f0f6fc));--muted:var(--fgColor-muted,var(--color-fg-muted,#9198a1));--border:var(--borderColor-default,var(--color-border-default,#3d444d));--subtle:var(--bgColor-muted,var(--color-canvas-subtle,#151b23));--accent:var(--fgColor-accent,var(--color-accent-fg,#4493f8));--primary-bg:var(--button-primary-bgColor-rest,var(--color-btn-primary-bg,#238636));--primary-hover:var(--button-primary-bgColor-hover,var(--color-btn-primary-hover-bg,#29903b));--primary-border:var(--button-primary-borderColor-rest,var(--color-btn-primary-border,#ffffff1a));--button-bg:var(--button-default-bgColor-rest,var(--control-bgColor-rest,#212830));--button-hover:var(--button-default-bgColor-hover,var(--control-bgColor-hover,#262c36));--error:var(--fgColor-danger,var(--color-danger-fg,#f85149));--success:var(--fgColor-success,var(--color-success-fg,#3fb950))}*{box-sizing:border-box}[hidden]{display:none!important}dialog{border:1px solid var(--border);background:var(--bg);width:min(440px,100vw - 32px);max-width:none;max-height:calc(100dvh - 32px);color:var(--fg);font:inherit;box-shadow:var(--shadow-floating-large,var(--shadow-floating-small,0 12px 36px #0005));overscroll-behavior:contain;border-radius:2px;margin:auto;padding:0;overflow:auto}dialog::backdrop{background:var(--overlay-backdrop-bgColor,#0007)}main{padding:20px}header{justify-content:space-between;align-items:center;gap:12px;display:flex}button.close{width:26px;height:26px;color:var(--muted);background:0 0;border:0;place-items:center;margin:-4px -4px 0 0;padding:0;display:grid}h1{margin:0;font-size:16px;font-weight:600;line-height:1.4}.summary{color:var(--muted);overflow-wrap:anywhere;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 20px;font-size:12px;display:flex}.summary[data-authenticated=true] .stored{color:var(--success)}form>label{margin:0 0 7px;font-size:12px;font-weight:600;display:block}input,button{font:inherit;color:inherit}input[type=password],input[type=text]{border:1px solid var(--border);border-radius:var(--borderRadius-medium,6px);background:var(--input);width:100%;font:12px var(--mono);padding:8px 10px}.token-field{margin-bottom:12px;position:relative}.token-field input{padding-right:42px}button.reveal{width:28px;height:28px;color:var(--muted);background:0 0;border:0;place-items:center;padding:0;display:grid;position:absolute;top:50%;right:4px;transform:translateY(-50%)}button.reveal:hover{background:var(--subtle);color:var(--fg)}.close svg,.reveal svg{pointer-events:none;width:16px;height:16px}.privacy{color:var(--muted);margin:16px 0 0;font-size:11px}.actions{flex-wrap:wrap;gap:7px;display:flex}button{border:1px solid var(--border);border-radius:var(--borderRadius-medium,6px);background:var(--button-bg);cursor:pointer;padding:6px 10px;font-size:12px}button:hover{background:var(--button-hover)}button.primary{background:var(--primary-bg);border-color:var(--primary-border);color:var(--primary-fg);font-weight:500}button.primary:hover{background:var(--primary-hover)}button.danger{color:var(--error)}button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,input:focus-visible,a:focus-visible{outline:1px solid var(--accent);outline-offset:2px}.result{background:var(--subtle);border-left:2px solid var(--border);overflow-wrap:anywhere;margin:16px 0 12px;padding:8px 10px;font-size:12px}.result[hidden]+.actions{margin-top:16px}.result[data-kind=error]{border-left-color:var(--error)}.result[data-kind=success]{border-left-color:var(--success)}.guide{border-top:1px solid var(--border);color:var(--muted);margin-top:18px;padding-top:14px;font-size:11px}h2{color:var(--fg);margin:0 0 6px;font-size:12px;font-weight:500}.guide p{margin:6px 0}.token-steps{margin:10px 0}.token-steps summary{color:var(--accent);cursor:pointer}.token-steps ol{margin:8px 0 0;padding-left:18px}.token-steps li+li{margin-top:6px}a{color:var(--accent);margin:7px 0;text-decoration:none;display:block}a:hover{text-decoration:underline}@media (max-width:420px){main{padding:16px}}";
	function isolationRestriction() {
		const info = _GM_info;
		if (info.scriptHandler === "Tampermonkey" && info.sandboxMode === "dom") return null;
		if (info.scriptHandler === "Violentmonkey" && info.injectInto === "content") return null;
		if (info.scriptHandler === "ScriptCat" && /^\/\/\s*@inject-into\s+content\s*$/m.test(info.scriptMetaStr || "")) return null;
		return msg("Token input is unavailable in this execution context. Reinstall the current script with content / DOM isolation enabled, then reload GitHub. No Token was requested.");
	}
	function failure(error) {
		if (error instanceof CredentialError) return msg("{stage} stage: {error}", {
			stage: msg(error.stage),
			error: error.detail
		});
		if (error instanceof ApiError) return msg("API check: {error}", { error: error.detail });
		if (isAbortError(error)) return msg("Cancelled or authorization changed. Candidate not saved.");
		return msg("Userscript storage could not be accessed. Check the manager before retrying.");
	}
	function createCredentialManager(notice, checkRepository) {
		let dialog = null;
		let dispose = null;
		let cancel = null;
		let result = null;
		async function clear() {
			cancel?.();
			try {
				await clearToken();
				const message = msg("Local Token cleared. Private cache is invalidated. Revoke the Token separately on GitHub if needed.");
				result?.(message, "success");
				notice(message);
			} catch (error) {
				const message = failure(error);
				result?.(message, "error");
				notice(message);
			}
		}
		function close() {
			dispose?.();
		}
		function open() {
			if (dialog?.isConnected) {
				dialog.querySelector("input")?.focus();
				return;
			}
			dispose?.();
			const restriction = isolationRestriction();
			if (restriction) {
				notice(restriction);
				return;
			}
			const doc = document;
			const host = doc.createElement("div");
			host.id = "opsgittrees-credentials";
			const shadow = host.attachShadow({ mode: "open" });
			const translations = createTranslations();
			host.lang = getLanguage();
			function node(tag, text = "", className = "") {
				const element = doc.createElement(tag);
				if (typeof text === "string") element.textContent = text;
				else translations.bind(element, text);
				element.className = className;
				return element;
			}
			function button(text) {
				const element = node("button", text);
				element.type = "button";
				return element;
			}
			const modal = node("dialog");
			modal.setAttribute("aria-labelledby", "token-title");
			dialog = modal;
			const main = node("main");
			const done = button("");
			done.className = "close";
			done.append(svgIcon("close"));
			translations.bind(done, msg("Close Token configuration"), "aria-label");
			const title = node("h1", msg("Token management"));
			title.id = "token-title";
			const header = node("header");
			header.append(title, done);
			const summary = node("div", "", "summary");
			const stored = node("span", "", "stored"), account = node("span");
			summary.append(stored, account);
			const form = node("form");
			const label = node("label", "Token");
			label.htmlFor = "token";
			const input = node("input");
			input.id = "token";
			input.type = "password";
			input.required = true;
			input.autocomplete = "off";
			input.spellcheck = false;
			input.autocapitalize = "none";
			const field = node("div", "", "token-field");
			const reveal = button("");
			reveal.className = "reveal";
			const eye = svgIcon("eye"), eyeOff = svgIcon("eyeOff");
			reveal.append(eye, eyeOff);
			field.append(input, reveal);
			function setRevealed(show) {
				input.type = show ? "text" : "password";
				reveal.setAttribute("aria-pressed", String(show));
				eye.toggleAttribute("hidden", show);
				eyeOff.toggleAttribute("hidden", !show);
				const text = t$4(show ? "Hide Token" : "Show Token");
				reveal.setAttribute("aria-label", text);
				reveal.title = text;
			}
			setRevealed(false);
			const save = button(msg("Verify & save"));
			save.type = "submit";
			save.className = "primary";
			const stop = button(msg("Cancel check"));
			stop.hidden = true;
			const actions = node("div", "", "actions");
			actions.append(save, stop);
			form.append(label, field, actions);
			let lastResult = "";
			const status = node("p", "", "result");
			status.hidden = true;
			status.setAttribute("role", "status");
			status.setAttribute("aria-live", "polite");
			const check = button(msg("Check saved Token")), repository = button(msg("Check current repository")), remove = button(msg("Clear local Token"));
			remove.className = "danger";
			const secondary = node("div", "", "actions");
			secondary.append(check, repository, remove);
			const guide = node("section", "", "guide");
			const create = node("a", msg("Create a fine-grained Token ↗"));
			create.href = "https://github.com/settings/personal-access-tokens/new";
			create.target = "_blank";
			create.rel = "noopener noreferrer";
			const revoke = node("a", msg("Manage / revoke on GitHub ↗"));
			revoke.href = "https://github.com/settings/personal-access-tokens";
			revoke.target = "_blank";
			revoke.rel = "noopener noreferrer";
			guide.append(node("h2", msg("Minimum access")), node("p", msg("Contents: Read-only · Metadata: Read-only")), create, revoke);
			const steps = node("details", "", "token-steps");
			const stepTitle = node("summary", msg("How to create a fine-grained Token"));
			const instructions = node("ol");
			for (const text of [
				"Open the “Create a fine-grained Token” link above. Enter a name and expiration, then select the Resource owner that owns the repository.",
				"Under Repository access, choose Only select repositories and select the repository you need.",
				"Under Repository permissions, set Contents and Metadata to Read-only. Leave all other permissions set to No access.",
				"Click Generate token and copy it. Treat the token as confidential; never share it.",
				"Return here, paste the token above, and select Verify & save. Then use Check current repository to test repository access."
			]) instructions.append(node("li", msg(text)));
			steps.append(stepTitle, instructions);
			guide.append(steps);
			const privacy = node("p", msg("This page can read the Token. Clearing locally does not revoke it on GitHub."), "privacy");
			main.append(header, summary, form, status, secondary, guide, privacy);
			modal.append(main);
			shadow.append(node("style", credential_window_default), modal);
			doc.body.append(host);
			const stopTheme = observeTheme((dark) => host.setAttribute("data-theme", dark ? "dark" : "light"));
			let scope = null, operation = null, clearing = false, disposed = false, edited = false;
			const live = () => !disposed && dialog === modal && host.isConnected;
			const report = (message, kind = "info") => {
				if (live()) {
					lastResult = message;
					status.textContent = renderText(message);
					status.hidden = false;
					status.dataset.kind = kind;
				}
			};
			result = report;
			function controls() {
				const busy = !!operation || clearing;
				input.disabled = busy;
				save.disabled = busy;
				stop.hidden = !operation;
				check.disabled = busy || !scope?.authenticated;
				repository.disabled = busy;
				remove.disabled = clearing || !scope?.authenticated && !operation;
			}
			function renderSummary() {
				stored.textContent = t$4(scope?.authenticated ? "Token saved" : "Not configured");
				account.textContent = scope?.authenticated ? "@" + scope.login : "";
				summary.dataset.authenticated = String(!!scope?.authenticated);
				summary.title = t$4(scope?.authenticated ? "Token · public and private repositories" : "Anonymous");
			}
			const stopLanguage = observeLanguage(() => {
				translations.refresh();
				host.lang = getLanguage();
				renderSummary();
				status.textContent = renderText(lastResult);
				setRevealed(input.type === "text");
			});
			async function refresh() {
				try {
					const next = await readAuthScope();
					const token = next.authenticated ? await readSavedToken(next) : null;
					if (!live() || !isAuthScopeCurrent(next)) return;
					scope = next;
					if (!edited) input.value = token || "";
					renderSummary();
					controls();
				} catch (error) {
					if (!isAbortError(error)) report(failure(error), "error");
				}
			}
			cancel = () => {
				operation?.abort();
				input.value = "";
				edited = false;
				setRevealed(false);
			};
			const stopObserve = observeAuthScope(() => {
				input.value = "";
				edited = false;
				setRevealed(false);
				refresh();
			});
			dispose = () => {
				if (disposed) return;
				disposed = true;
				operation?.abort();
				input.value = "";
				stopObserve();
				stopTheme();
				stopLanguage();
				modal.close();
				host.remove();
				result = null;
				cancel = null;
				dispose = null;
				dialog = null;
			};
			modal.addEventListener("cancel", (event) => {
				event.preventDefault();
				close();
			});
			modal.addEventListener("close", () => {
				if (live()) close();
			});
			modal.addEventListener("click", (event) => {
				if (event.target !== modal) return;
				const box = modal.getBoundingClientRect();
				if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
			});
			input.addEventListener("input", () => {
				edited = true;
			});
			reveal.addEventListener("click", () => setRevealed(input.type === "password"));
			stop.addEventListener("click", () => {
				cancel?.();
				report(msg("Cancelling the check…"));
			});
			done.addEventListener("click", close);
			remove.addEventListener("click", () => {
				clearing = true;
				controls();
				clear().finally(() => {
					clearing = false;
					if (live()) {
						controls();
						refresh();
					}
				});
			});
			form.addEventListener("submit", (event) => {
				event.preventDefault();
				if (operation || clearing) return;
				const candidate = input.value;
				input.value = "";
				edited = false;
				setRevealed(false);
				const controller = new AbortController();
				operation = controller;
				controls();
				report(msg("Checking identity with GitHub. Candidate is not saved yet…"));
				configureToken(candidate, controller.signal).then((next) => {
					if (!live() || controller.signal.aborted) return;
					report(msg("Saved and read back from userscript storage. API account: @{login}. Repository permissions are checked separately.", { login: next.login || "" }), "success");
					notice(msg("Token saved. API requests now use @{login}.", { login: next.login || "" }));
				}).catch((error) => report(failure(error), "error")).finally(() => {
					if (operation === controller) operation = null;
					if (live()) {
						controls();
						refresh();
					}
				});
			});
			check.addEventListener("click", () => {
				if (operation || clearing || !scope?.authenticated) return;
				const checked = scope, controller = new AbortController();
				operation = controller;
				controls();
				report(msg("Checking saved Token identity…"));
				getGitHubClient(checked).then((client) => client.getIdentity(controller.signal)).then((identity) => {
					if (live() && !controller.signal.aborted && isAuthScopeCurrent(checked)) report(msg("Identity verified: @{login}.", { login: identity.login }), "success");
				}).catch((error) => report(failure(error), "error")).finally(() => {
					if (operation === controller) operation = null;
					if (live()) controls();
				});
			});
			repository.addEventListener("click", () => {
				if (operation || clearing) return;
				const controller = new AbortController();
				operation = controller;
				controls();
				report(msg("Checking identity and repository access…"));
				checkRepository(controller.signal).then((message) => {
					if (live() && !controller.signal.aborted) report(message, "success");
				}).catch((error) => report(failure(error), "error")).finally(() => {
					if (operation === controller) operation = null;
					if (live()) controls();
				});
			});
			controls();
			refresh();
			modal.showModal();
			input.focus();
		}
		return {
			open,
			close
		};
	}
	var manifest_default = {
		revision: "ad94b47e2fd6c16c2d5efe4d1ec89c327102f139",
		themes: {
			"material": {
				"bytes": 1143605,
				"sha256": "b1dbcb7ce09554134271057cb643a7f0c670b921acfcb056202f2850755f1532"
			},
			"atom": {
				"bytes": 3310745,
				"sha256": "82909ea686333639bcd570f66ec2cedb3a7a2eef9d184bc12bb18d13da8dded0"
			}
		}
	};
	var themes = {};
	var pendingThemes = new Map();
	var templates = {
		material: new Map(),
		atom: new Map()
	};
	var svgNamespace = "http://www.w3.org/2000/svg";
	async function verifiedTheme(text, theme) {
		if (typeof text !== "string" || text.length > manifest_default.themes[theme].bytes) return;
		const bytes = measureSync("icons.theme.encode", text.length, () => new TextEncoder().encode(text)), expected = manifest_default.themes[theme];
		if (bytes.length !== expected.bytes) return;
		const digest = await measureAsync("icons.theme.digest", bytes.length, () => crypto.subtle.digest("SHA-256", bytes));
		if (Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("") !== expected.sha256) return;
		return measureSync("icons.theme.parse", text.length, () => JSON.parse(text));
	}
	async function readTheme(theme) {
		const key = "ogt:icons:v1:" + theme, expected = manifest_default.themes[theme];
		try {
			const cached = await measureAsync("icons.theme.cache.get", 0, () => _GM.getValue(key, null));
			if (cached?.sha256 === expected.sha256) {
				const data = await verifiedTheme(cached.text, theme);
				if (data) {
					countPerformance("icons.theme.cache.hit");
					themes[theme] = data;
					return true;
				}
			}
		} catch {}
		countPerformance("icons.theme.cache.miss");
		const url = "https://cdn.jsdelivr.net/gh/maxzhang666/OpsGitTrees@" + manifest_default.revision + "/src/file-icon-themes/" + theme + ".json";
		const response = await measureAsync("icons.theme.download", 0, () => _GM.xmlHttpRequest({
			method: "GET",
			url,
			headers: { Accept: "application/json" },
			responseType: "text",
			anonymous: true,
			redirect: "error",
			timeout: 15e3
		}));
		if (response.status < 200 || response.status >= 300 || response.finalUrl !== url) return false;
		const data = await verifiedTheme(response.responseText, theme);
		if (!data) return false;
		themes[theme] = data;
		try {
			await _GM.setValue(key, {
				sha256: expected.sha256,
				text: response.responseText
			});
		} catch {}
		return true;
	}
	function loadFileIconTheme(theme) {
		if (theme === "default" || themes[theme]) return Promise.resolve(true);
		let pending = pendingThemes.get(theme);
		if (!pending) {
			pending = readTheme(theme).catch(() => false).finally(() => pendingThemes.delete(theme));
			pendingThemes.set(theme, pending);
		}
		return pending;
	}
	function association(theme, light, map, key) {
		const override = light?.[map];
		if (override && Object.hasOwn(override, key)) return override[key];
		if (Object.hasOwn(theme[map], key)) return theme[map][key];
		if (map === "folderNamesExpanded" && Object.hasOwn(theme.folderNames, key)) return theme.expandedIcons[theme.folderNames[key]];
	}
	function resolve(theme, entry, expanded, light) {
		const name = entry.name.toLowerCase();
		const slash = entry.path.lastIndexOf("/");
		const parent = slash < 0 ? "" : entry.path.slice(entry.path.lastIndexOf("/", slash - 1) + 1, slash).toLowerCase() + "/";
		if (entry.type === "tree") {
			if (expanded) {
				const opened = parent && association(theme, light, "folderNamesExpanded", parent + name) || association(theme, light, "folderNamesExpanded", name);
				if (opened) return opened;
			}
			return parent && association(theme, light, "folderNames", parent + name) || association(theme, light, "folderNames", name) || expanded && (light?.folderExpanded || theme.folderExpanded) || light?.folder || theme.folder;
		}
		const filename = parent && association(theme, light, "fileNames", parent + name) || association(theme, light, "fileNames", name);
		if (filename) return filename;
		for (let pass = parent ? 0 : 1; pass < 2; pass++) for (let dot = name.indexOf("."); dot >= 0; dot = name.indexOf(".", dot + 1)) {
			const suffix = name.slice(dot + 1);
			const extension = association(theme, light, "fileExtensions", pass === 0 ? parent + suffix : suffix);
			if (extension) return extension;
		}
		return light?.file || theme.file;
	}
	function fileIcon(entry, theme, expanded = false) {
		const folder = entry.type === "tree";
		if (entry.type === "commit" || entry.mode === "120000") return svgIcon("link", "file-icon");
		const className = "file-icon" + (folder ? " folder-icon" : "");
		if (theme === "default") return svgIcon(folder ? "folder" : "file", className);
		const data = themes[theme];
		if (!data) return svgIcon(folder ? "folder" : "file", className);
		const normalId = resolve(data, entry, expanded);
		const lightId = data.light ? resolve(data, entry, expanded, data.light) : normalId;
		const key = normalId + "\0" + lightId;
		let template = templates[theme].get(key);
		if (!template) {
			const fallback = folder ? data.folder : data.file;
			const normal = Object.hasOwn(data.icons, normalId) ? data.icons[normalId] : data.icons[fallback];
			if (!normal) return svgIcon(folder ? "folder" : "file", className);
			const parser = new DOMParser();
			template = document.importNode(parser.parseFromString(normal, "image/svg+xml").documentElement, true);
			const light = lightId !== normalId && Object.hasOwn(data.icons, lightId) ? data.icons[lightId] : void 0;
			if (light && light !== normal) {
				const pair = document.createElementNS(svgNamespace, "svg");
				pair.setAttribute("viewBox", "0 0 24 24");
				const lightIcon = document.importNode(parser.parseFromString(light, "image/svg+xml").documentElement, true);
				template.classList.add("file-icon-normal");
				lightIcon.classList.add("file-icon-light");
				for (const variant of [template, lightIcon]) {
					variant.setAttribute("width", "24");
					variant.setAttribute("height", "24");
					variant.style.width = "100%";
					variant.style.height = "100%";
				}
				pair.append(template, lightIcon);
				template = pair;
			}
			template.classList.add("file-icon");
			if (folder) template.classList.add("folder-icon");
			template.setAttribute("aria-hidden", "true");
			template.setAttribute("focusable", "false");
			templates[theme].set(key, template);
		}
		return template.cloneNode(true);
	}
	function getMeasurementKey(item) {
		return typeof item === "object" ? item.key : item;
	}
	function createLazyMeasurementsView(cache, flat, built) {
		const count = cache.length;
		return new Proxy(cache, { get(target, prop, receiver) {
			if (typeof prop === "string") {
				const c = prop.charCodeAt(0);
				if (c >= 48 && c <= 57) {
					const i = +prop;
					if (Number.isInteger(i) && i >= 0 && i < count) {
						let v = target[i];
						if (typeof v !== "object") {
							const s = flat[i * 2];
							v = target[i] = {
								index: i,
								key: v,
								start: s,
								size: flat[i * 2 + 1],
								end: s + flat[i * 2 + 1],
								lane: 0
							};
							built.push(i);
						}
						return v;
					}
				}
				if (prop === "length") return count;
			}
			return Reflect.get(target, prop, receiver);
		} });
	}
	function memo(getDeps, fn, opts) {
		let deps = opts.initialDeps ?? [];
		let result;
		let isInitial = true;
		function memoizedFunction() {
			const newDeps = getDeps();
			if (!(newDeps.length !== deps.length || newDeps.some((dep, index) => deps[index] !== dep))) return result;
			deps = newDeps;
			result = fn(...newDeps);
			if ((opts == null ? void 0 : opts.onChange) && !(isInitial && opts.skipInitialOnChange)) opts.onChange(result);
			isInitial = false;
			return result;
		}
		memoizedFunction.updateDeps = (newDeps) => {
			deps = newDeps;
		};
		return memoizedFunction;
	}
	function notUndefined(value, msg) {
		if (value === void 0) throw new Error(`Unexpected undefined${msg ? `: ${msg}` : ""}`);
		else return value;
	}
	var approxEqual = (a, b) => Math.abs(a - b) < 1.01;
	var debounce = (targetWindow, fn, ms) => {
		let timeoutId;
		return Object.assign(function(...args) {
			targetWindow.clearTimeout(timeoutId);
			timeoutId = targetWindow.setTimeout(() => fn.apply(this, args), ms);
		}, { cancel: () => {
			targetWindow.clearTimeout(timeoutId);
		} });
	};
	function classifyScrollEvent({ offset, isScrolling, elementMax, holdOffset, scrollOffset, pendingWrite, clampedMaxAtWrite, ownWriteAt }) {
		var _a;
		if (isScrolling && pendingWrite === null && offset === scrollOffset) return "spurious";
		if (pendingWrite !== null && Math.abs(offset - pendingWrite.target) < 1.5) return "readBack";
		if (pendingWrite !== null && !pendingWrite.smooth && elementMax !== null && pendingWrite.target > elementMax + holdOffset + .5 && Math.abs(offset - (elementMax + holdOffset)) < 1.5) return "clampedReadBack";
		if (pendingWrite !== null && !pendingWrite.smooth && ((_a = pendingWrite.lowMaxes) == null ? void 0 : _a.some((max) => Math.abs(offset - max) < 1.5))) return "clampedReadBack";
		if (clampedMaxAtWrite !== null && Math.abs(offset - clampedMaxAtWrite) < 1.5) return "clampedEcho";
		if (!isScrolling && ownWriteAt !== null && Math.abs(offset - ownWriteAt) < 1.5) return "restEcho";
		return "external";
	}
	var isAnimating = (phase) => phase === "smooth" || phase === "smoothFinishing";
	function externalRetiresCommand({ kind, offset, command, target, prevOffset, maxOffset }) {
		let fresh;
		const freshTarget = () => fresh ?? (fresh = target());
		return kind !== "spurious" && kind !== "readBack" && kind !== "clampedReadBack" && (command == null ? void 0 : command.index) != null && command.phase !== "queued" && !isAnimating(command.phase) && !approxEqual(offset, command.lastTargetOffset) && !approxEqual(offset, freshTarget()) && !(prevOffset > offset && !approxEqual(prevOffset, offset) && approxEqual(offset, maxOffset())) && (kind !== "restEcho" || freshTarget() === command.lastTargetOffset) && kind !== "clampedEcho";
	}
	var FLING_WINDOW_MS = 40;
	function flingSpedUp(samples) {
		const last = samples[samples.length - 1];
		if (last === void 0) return false;
		let j = samples.length - 2;
		while (j >= 0 && last.t - samples[j].t < FLING_WINDOW_MS) j--;
		if (j < 0) return false;
		const mid = samples[j];
		let k = j - 1;
		while (k >= 0 && mid.t - samples[k].t < FLING_WINDOW_MS) k--;
		if (k < 0) return false;
		const first = samples[k];
		const recent = (last.offset - mid.offset) / (last.t - mid.t);
		const before = (mid.offset - first.offset) / (mid.t - first.t);
		return recent * before >= 0 && Math.abs(recent) >= 2 * Math.abs(before) && Math.abs(recent) - Math.abs(before) >= .8;
	}
	function flingCaught(samples) {
		const last = samples[samples.length - 1];
		if (last === void 0) return false;
		let j = samples.length - 2;
		while (j >= 0 && last.t - samples[j].t < FLING_WINDOW_MS) j--;
		if (j < 0) return false;
		const from = samples[j];
		return Math.abs(last.offset - from.offset) / (last.t - from.t) >= .05;
	}
	var _isIOSResult;
	var isIOSWebKit = () => {
		if (_isIOSResult !== void 0) return _isIOSResult;
		if (typeof navigator === "undefined") return _isIOSResult = false;
		if (/iP(hone|od|ad)/.test(navigator.userAgent)) return _isIOSResult = true;
		const mtp = navigator.maxTouchPoints;
		return _isIOSResult = navigator.platform === "MacIntel" && mtp !== void 0 && mtp > 0;
	};
	var _iosMomentumOverridesWritesResult;
	var iosMomentumOverridesWrites = () => {
		if (_iosMomentumOverridesWritesResult !== void 0) return _iosMomentumOverridesWritesResult;
		return _iosMomentumOverridesWritesResult = isIOSWebKit() && typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("overflow-anchor: auto");
	};
	var momentumOverridesWrites = () => !isIOSWebKit() || iosMomentumOverridesWrites();
	var _isWebKitResult;
	var isWebKit = () => {
		if (_isWebKitResult !== void 0) return _isWebKitResult;
		if (typeof navigator === "undefined") return _isWebKitResult = false;
		const ua = navigator.userAgent;
		return _isWebKitResult = /AppleWebKit/.test(ua) && !/Chrome|Chromium|Android|jsdom|HappyDOM/.test(ua);
	};
	var touchListenerOptions = {
		capture: true,
		passive: true
	};
	var IosGesture = class {
		constructor(host) {
			this.host = host;
			this._touch = null;
			this.inMotion = () => this._touch !== null && this._touch.phase !== "lateFling";
			this.dragging = () => {
				var _a;
				return ((_a = this._touch) == null ? void 0 : _a.phase) === "down" && this._touch.moved;
			};
			this.tail = () => {
				var _a;
				return ((_a = this._touch) == null ? void 0 : _a.phase) === "tail" ? this._touch.moved ? "fling" : "tap" : null;
			};
			this.onScroll = ({ isScrolling, ownReadBack, moved, external }) => {
				var _a, _b, _c;
				if (isScrolling && ((_a = this._touch) == null ? void 0 : _a.phase) === "tail") this._openTail(this._touch.moved || !ownReadBack, false);
				else if (((_b = this._touch) == null ? void 0 : _b.phase) === "lateFling") {
					if (this.host.now() > this._touch.until) this._touch = null;
					else if (external && isScrolling && moved) this._openTail(true, false);
				}
				if (!ownReadBack && isScrolling && moved && ((_c = this._touch) == null ? void 0 : _c.phase) === "down") {
					this._touch.moved = true;
					return true;
				}
				return false;
			};
			this.touchStart = () => {
				this.end();
				this._touch = {
					phase: "down",
					moved: false
				};
			};
			this.touchEnd = () => {
				var _a;
				const moved = ((_a = this._touch) == null ? void 0 : _a.phase) === "down" && this._touch.moved;
				this.end();
				this._openTail(moved, moved);
			};
			this.end = () => {
				var _a;
				const win = this.host.getWindow();
				if (((_a = this._touch) == null ? void 0 : _a.phase) === "tail" && win != null) win.clearTimeout(this._touch.timerId);
				this._touch = null;
			};
			this.listen = (target) => {
				const onTouchStart = () => this.touchStart();
				const onTouchEnd = () => this.touchEnd();
				target.addEventListener("touchstart", onTouchStart, touchListenerOptions);
				target.addEventListener("touchend", onTouchEnd, touchListenerOptions);
				target.addEventListener("touchcancel", onTouchEnd, touchListenerOptions);
				return () => {
					target.removeEventListener("touchstart", onTouchStart, touchListenerOptions);
					target.removeEventListener("touchend", onTouchEnd, touchListenerOptions);
					target.removeEventListener("touchcancel", onTouchEnd, touchListenerOptions);
					this.end();
				};
			};
			this._openTail = (moved, awaitingFling) => {
				const win = this.host.getWindow();
				if (win == null) return;
				this.end();
				const tail = {
					phase: "tail",
					moved,
					awaitingFling,
					timerId: win.setTimeout(() => {
						if (this.host.tailStillMoving()) {
							this._openTail(tail.moved, tail.awaitingFling);
							return;
						}
						this._touch = tail.awaitingFling ? {
							phase: "lateFling",
							until: this.host.now() + 1e3
						} : null;
						this.host.onTailClosed();
					}, 150)
				};
				this._touch = tail;
			};
		}
		get touch() {
			return this._touch;
		}
	};
	var getRect = (element) => {
		const { clientWidth, clientHeight } = element;
		return {
			width: clientWidth,
			height: clientHeight
		};
	};
	var createFrameQueue = (targetWindow) => {
		const ids = new Set();
		return {
			schedule: (fn) => {
				const id = targetWindow.requestAnimationFrame(() => {
					ids.delete(id);
					fn();
				});
				ids.add(id);
			},
			cancel: () => {
				ids.forEach((id) => targetWindow.cancelAnimationFrame(id));
				ids.clear();
			}
		};
	};
	var defaultKeyExtractor = (index) => index;
	var defaultRangeExtractor = (range) => {
		const overscan = range.overscan * Math.max(range.lanes ?? 1, 1);
		const start = Math.max(range.startIndex - overscan, 0);
		const len = Math.min(range.endIndex + overscan, range.count - 1) - start + 1;
		const arr = new Array(len);
		for (let i = 0; i < len; i++) arr[i] = start + i;
		return arr;
	};
	var observeElementRect = (instance, cb) => {
		const element = instance.scrollElement;
		if (!element) return;
		const targetWindow = instance.targetWindow;
		if (!targetWindow) return;
		const handler = (rect) => {
			const { width, height } = rect;
			cb({
				width: Math.round(width),
				height: Math.round(height)
			});
		};
		handler(getRect(element));
		if (!targetWindow.ResizeObserver) return () => {};
		const frames = createFrameQueue(targetWindow);
		const observer = new targetWindow.ResizeObserver(() => {
			const run = () => {
				handler(getRect(element));
			};
			instance.options.useAnimationFrameWithResizeObserver ? frames.schedule(run) : run();
		});
		observer.observe(element, { box: "content-box" });
		return () => {
			observer.unobserve(element);
			frames.cancel();
		};
	};
	var addEventListenerOptions = { passive: true };
	var supportsScrollend = typeof window == "undefined" ? true : "onscrollend" in window;
	var observeOffset = (instance, cb, readOffset) => {
		const element = instance.scrollElement;
		if (!element) return;
		const targetWindow = instance.targetWindow;
		if (!targetWindow) return;
		const registerScrollendEvent = instance.options.useScrollendEvent && supportsScrollend;
		let offset = 0;
		const fallback = registerScrollendEvent ? null : debounce(targetWindow, () => cb(readOffset(element), false), instance.options.isScrollingResetDelay);
		const createHandler = (isScrolling) => () => {
			offset = readOffset(element);
			fallback?.();
			cb(offset, isScrolling);
		};
		const handler = createHandler(true);
		const endHandler = createHandler(false);
		element.addEventListener("scroll", handler, addEventListenerOptions);
		if (registerScrollendEvent) element.addEventListener("scrollend", endHandler, addEventListenerOptions);
		return () => {
			element.removeEventListener("scroll", handler);
			if (registerScrollendEvent) element.removeEventListener("scrollend", endHandler);
			fallback?.cancel();
		};
	};
	var observeElementOffset = (instance, cb) => observeOffset(instance, cb, (el) => {
		const { horizontal, isRtl } = instance.options;
		return horizontal ? el.scrollLeft * (isRtl && -1 || 1) : el.scrollTop;
	});
	var measureElement = (element, entry, instance) => {
		if (instance.options.useCachedMeasurements) {
			const index = instance.indexFromElement(element);
			const key = instance.options.getItemKey(index);
			return instance.itemSizeCache.get(key) ?? instance.options.estimateSize(index);
		}
		if (entry == null ? void 0 : entry.borderBoxSize) {
			const box = entry.borderBoxSize[0];
			if (box) return Math.round(box[instance.options.horizontal ? "inlineSize" : "blockSize"]);
		}
		if (!entry) {
			const index = instance.indexFromElement(element);
			const key = instance.options.getItemKey(index);
			const cachedSize = instance.itemSizeCache.get(key);
			if (cachedSize !== void 0) return cachedSize;
		}
		return element[instance.options.horizontal ? "offsetWidth" : "offsetHeight"];
	};
	var scrollWithAdjustments = (offset, { adjustments = 0, behavior }, instance) => {
		var _a;
		const { scrollElement, options } = instance;
		const adjustedOffset = offset + adjustments;
		const isRtl = options.horizontal && options.isRtl;
		(_a = scrollElement == null ? void 0 : scrollElement.scrollTo) == null || _a.call(scrollElement, {
			[options.horizontal ? "left" : "top"]: isRtl ? -adjustedOffset : adjustedOffset,
			behavior
		});
	};
	var elementScroll = scrollWithAdjustments;
	var initialScrollPhase = (behavior, atTarget) => behavior === "smooth" ? atTarget ? "smoothLanded" : "smooth" : "instant";
	var isSmoothScroll = (state) => (state == null ? void 0 : state.phase) === "smooth" || (state == null ? void 0 : state.phase) === "smoothLanded";
	function isAppendWithTrim(prevCount, nextCount, getPreviousKey, getNextKey) {
		if (nextCount === 0) return false;
		const firstKey = getNextKey(0);
		const removedKeys = new Set();
		let removedCount = 0;
		while (removedCount < prevCount) {
			const key = getPreviousKey(removedCount);
			if (key === firstKey) break;
			removedKeys.add(key);
			removedCount++;
		}
		const retainedCount = prevCount - removedCount;
		if (retainedCount === 0 || retainedCount >= nextCount) return false;
		for (let i = 0; i < retainedCount; i++) if (getNextKey(i) !== getPreviousKey(removedCount + i)) return false;
		for (let i = retainedCount; i < nextCount; i++) if (removedKeys.has(getNextKey(i))) return false;
		return true;
	}
	var Virtualizer = class {
		constructor(opts) {
			this.unsubs = [];
			this._ownInitialOffset = false;
			this._detachedFrom = null;
			this._lastSeenOffset = null;
			this.scrollElement = null;
			this.targetWindow = null;
			this.isScrolling = false;
			this._scrollState = null;
			this.measurementsCache = [];
			this._singleLaneMeasurements = null;
			this.itemSizeCache = new Map();
			this.elementKeys = new WeakMap();
			this.itemSizeCacheVersion = 0;
			this.builtMeasurementOptions = null;
			this.builtItemSizeCacheVersion = -1;
			this.pendingResizes = [];
			this.laneAssignments = new Map();
			this.laneLastIndex = [];
			this.pendingMin = null;
			this.prevLanes = void 0;
			this.lanesChangedFlag = false;
			this.lanesSettling = false;
			this.initialMeasurementsCacheApplied = false;
			this.pendingScrollAnchor = null;
			this.scrollRect = null;
			this.scrollOffset = null;
			this.scrollDirection = null;
			this._holdOffset = 0;
			this._wheelTimer = null;
			this._edgeFlushFrame = null;
			this._reportedOverscroll = false;
			this._trailing = 0;
			this._drawnListEnd = Infinity;
			this._iosGesture = new IosGesture({
				getWindow: () => this.targetWindow,
				now: () => this.now(),
				tailStillMoving: () => {
					const state = this.scrollState;
					if ((state == null ? void 0 : state.phase) !== "queued" || this.pendingWrite !== null) return false;
					const now = this._readElementOffset();
					if (now === null || this._lastElementOffset === null || Math.abs(now - this._lastElementOffset) < 1) return false;
					this._lastElementOffset = now;
					state.samples = [...state.samples ?? [], {
						t: this.now(),
						offset: now
					}];
					return true;
				},
				onTailClosed: () => {
					const state = this.scrollState;
					if ((state == null ? void 0 : state.phase) === "queued" && flingCaught(state.samples ?? [])) this.scrollState = null;
					this._flushHoldIfReady(true);
					this._writeAwaitingCommand();
					this._retryClampedAdjustment();
				}
			});
			this._lastElementOffset = null;
			this.pendingWrite = null;
			this._ownWriteAt = null;
			this._clampedAdjustment = null;
			this.elementsCache = new Map();
			this._resizeBatch = null;
			this._dropQueued = false;
			this._remountedNodes = new WeakSet();
			this._measuringRemount = false;
			this.now = () => {
				var _a, _b, _c;
				return ((_c = (_b = (_a = this.targetWindow) == null ? void 0 : _a.performance) == null ? void 0 : _b.now) == null ? void 0 : _c.call(_b)) ?? Date.now();
			};
			this.observer = (() => {
				let _ro = null;
				let _frames = null;
				let delivering = false;
				let observeQueued = false;
				const pendingObservations = new Set();
				const get = () => {
					if (_ro) return _ro;
					const targetWindow = this.targetWindow;
					if (!targetWindow || !targetWindow.ResizeObserver) return null;
					const frames = _frames = createFrameQueue(targetWindow);
					return _ro = new targetWindow.ResizeObserver((entries) => {
						const run = () => {
							const batch = { sync: false };
							this._resizeBatch = batch;
							try {
								entries.forEach(measureEntry);
							} finally {
								this._resizeBatch = null;
								if (batch.notify) {
									this.notify(batch.sync);
									this._noteClampMax();
									this._flushHoldIfReady(true);
									this._retryClampedAdjustment();
									this.measureElement(null);
								}
							}
						};
						if (this.options.useAnimationFrameWithResizeObserver) frames.schedule(run);
						else {
							delivering = true;
							try {
								run();
							} finally {
								delivering = false;
							}
						}
					});
				};
				const measureEntry = (entry) => {
					const node = entry.target;
					const index = this.indexFromElement(node);
					if (!node.isConnected) {
						this.observer.unobserve(node);
						const cacheKey = this.elementKeys.get(node);
						if (cacheKey !== void 0 && this.elementsCache.get(cacheKey) === node) this.elementsCache.delete(cacheKey);
						return;
					}
					if (!this.isIndexInRange(index)) return;
					if (this.shouldMeasureDuringScroll(index)) {
						this._measuringRemount = this._remountedNodes.delete(node);
						try {
							this.resizeItem(index, this.options.measureElement(node, entry, this));
						} finally {
							this._measuringRemount = false;
						}
					}
				};
				return {
					disconnect: () => {
						var _a;
						(_a = get()) == null || _a.disconnect();
						_frames?.cancel();
						pendingObservations.clear();
						observeQueued = false;
						_ro = null;
						_frames = null;
					},
					observe: (target) => {
						const observer = get();
						if (!observer) return;
						if (!delivering) {
							observer.observe(target, { box: "border-box" });
							return;
						}
						pendingObservations.add(target);
						if (!observeQueued) {
							observeQueued = true;
							_frames?.schedule(() => {
								observeQueued = false;
								pendingObservations.forEach((node) => {
									if (node.isConnected) _ro?.observe(node, { box: "border-box" });
								});
								pendingObservations.clear();
							});
						}
					},
					unobserve: (target) => {
						var _a;
						pendingObservations.delete(target);
						(_a = get()) == null || _a.unobserve(target);
					},
					isDelivering: () => delivering,
					asDelivery: (fn) => {
						const prev = delivering;
						delivering = true;
						try {
							fn();
						} finally {
							delivering = prev;
						}
					}
				};
			})();
			this.range = null;
			this.setOptions = (opts2) => {
				var _a, _b;
				const merged = {
					debug: false,
					initialOffset: 0,
					overscan: 1,
					paddingStart: 0,
					paddingEnd: 0,
					scrollPaddingStart: 0,
					scrollPaddingEnd: 0,
					horizontal: false,
					getItemKey: defaultKeyExtractor,
					rangeExtractor: defaultRangeExtractor,
					onChange: () => {},
					measureElement,
					initialRect: {
						width: 0,
						height: 0
					},
					scrollMargin: 0,
					gap: 0,
					indexAttribute: "data-index",
					initialMeasurementsCache: [],
					lanes: 1,
					anchorTo: "start",
					followOnAppend: false,
					scrollEndThreshold: 1,
					isScrollingResetDelay: 150,
					enabled: true,
					isRtl: false,
					useScrollendEvent: false,
					useAnimationFrameWithResizeObserver: false,
					laneAssignmentMode: "estimate",
					useCachedMeasurements: false
				};
				for (const key in opts2) {
					const v = opts2[key];
					if (v !== void 0) merged[key] = v;
				}
				this._ownInitialOffset = opts2.initialOffset !== void 0;
				const prevOptions = this.options;
				let anchor = null;
				let followOnAppend = null;
				let edgeKeysChanged = false;
				if (prevOptions !== void 0 && prevOptions.enabled && merged.enabled && merged.anchorTo === "end" && this.scrollElement !== null) {
					const prevCount = prevOptions.count;
					const nextCount = merged.count;
					const fromPending = prevOptions.lanes === 1 && this.canShiftFromPendingResizes();
					const measurements = fromPending ? this.measurementsCache : this.getMeasurements();
					const previousItems = ((_a = this._singleLaneMeasurements) == null ? void 0 : _a.items) ?? measurements;
					const getPreviousKey = (index) => getMeasurementKey(previousItems[index]);
					const prevFirstKey = prevCount > 0 ? getPreviousKey(0) : null;
					const prevLastKey = prevCount > 0 ? getPreviousKey(prevCount - 1) : null;
					const didEdgeKeysChange = nextCount !== prevCount || prevCount > 0 && nextCount > 0 && (merged.getItemKey(0) !== prevFirstKey || merged.getItemKey(nextCount - 1) !== prevLastKey);
					const didPaddingStartChange = merged.paddingStart !== prevOptions.paddingStart;
					const didGetItemKeyChange = merged.getItemKey !== prevOptions.getItemKey && merged.scrollMargin === prevOptions.scrollMargin && this.scrollState === null && this.pendingScrollAnchor === null && this._clampedAdjustment === null;
					if (didEdgeKeysChange || didPaddingStartChange || didGetItemKeyChange) {
						edgeKeysChanged = didEdgeKeysChange;
						let item = prevCount > 0 ? fromPending ? this.pendingItemForOffset(this.getScrollOffset()) : this.getVirtualItemForOffset(this.getScrollOffset()) ?? measurements[0] : null;
						while (item && !fromPending && measurements[item.index].size === 0 && ((_b = measurements[item.index + 1]) == null ? void 0 : _b.start) === item.start) item = measurements[item.index + 1];
						if (item) anchor = [
							item.key,
							this.getScrollOffset() - item.start,
							item.start,
							item.index
						];
						const behavior = merged.followOnAppend === true ? "auto" : merged.followOnAppend || null;
						if (behavior && nextCount > 0 && (prevCount === 0 || merged.getItemKey(nextCount - 1) !== prevLastKey) && this.isAtEnd(prevOptions.scrollEndThreshold)) {
							if (nextCount > prevCount || isAppendWithTrim(prevCount, nextCount, getPreviousKey, merged.getItemKey)) followOnAppend = behavior;
						}
					}
				}
				this.options = merged;
				if (edgeKeysChanged) {
					this.pendingMin = 0;
					this.itemSizeCacheVersion++;
				}
				let anchorDelta = null;
				if (anchor && this.scrollOffset !== null && !this._awaitingCommandReadBack()) {
					const [anchorKey, anchorOffset, anchorStart, anchorIndex] = anchor;
					const newMeasurements = this.getMeasurements();
					const { count, getItemKey } = this.options;
					let idx = anchorIndex < count && getItemKey(anchorIndex) === anchorKey ? anchorIndex : 0;
					while (idx < count && getItemKey(idx) !== anchorKey) idx++;
					if (idx < count) {
						const anchorItem = newMeasurements[idx];
						if (anchorItem && (edgeKeysChanged || Math.abs(anchorItem.start - anchorStart) > .01)) {
							const newOffset = Math.max(0, anchorItem.start + anchorOffset);
							if (!followOnAppend && newOffset !== this.scrollOffset) {
								anchorDelta = newOffset - this.scrollOffset;
								this.scrollOffset = newOffset;
							}
						}
					}
				}
				if (followOnAppend) this.pendingScrollAnchor = {
					kind: "follow",
					behavior: followOnAppend
				};
				else if (anchorDelta !== null) {
					if (this._canWriteScroll()) this.pendingScrollAnchor = {
						kind: "anchor",
						delta: anchorDelta
					};
					else {
						this._holdOffset += anchorDelta;
						this._followAnchor(anchorDelta);
					}
				}
			};
			this.notify = (sync) => {
				var _a, _b;
				(_b = (_a = this.options).onChange) == null || _b.call(_a, this, sync);
			};
			this.maybeNotify = memo(() => {
				this.calculateRange();
				return [
					this.isScrolling,
					this.range ? this.range.startIndex : null,
					this.range ? this.range.endIndex : null
				];
			}, (isScrolling) => {
				this.notify(isScrolling);
			}, {
				key: false,
				debug: () => this.options.debug,
				initialDeps: [
					this.isScrolling,
					this.range ? this.range.startIndex : null,
					this.range ? this.range.endIndex : null
				]
			});
			this.cleanup = () => {
				var _a;
				this.unsubs.filter(Boolean).forEach((d) => d());
				this.unsubs = [];
				this.scrollState = null;
				this.observer.disconnect();
				if (this.rafId != null && this.targetWindow) {
					this.targetWindow.cancelAnimationFrame(this.rafId);
					this.rafId = null;
				}
				(_a = this._momentumStop) == null || _a.restore();
				this._momentumStop = null;
				this.isScrolling = false;
				this.scrollDirection = null;
				this._holdOffset = 0;
				if (this.targetWindow) {
					if (this._wheelTimer !== null) this.targetWindow.clearTimeout(this._wheelTimer);
					if (this._edgeFlushFrame !== null) this.targetWindow.cancelAnimationFrame(this._edgeFlushFrame);
				}
				this._wheelTimer = null;
				this._edgeFlushFrame = null;
				this._reportedOverscroll = false;
				this._trailing = 0;
				this._clampedAdjustment = null;
				this.pendingWrite = null;
				this._ownWriteAt = null;
				if (this.scrollElement !== null) this._detachedFrom = this.scrollElement;
				this.scrollElement = null;
				this.targetWindow = null;
			};
			this._didMount = () => {
				return () => {
					this.cleanup();
				};
			};
			this._willUpdate = () => {
				var _a;
				const scrollElement = this.options.enabled ? this.options.getScrollElement() : null;
				if (this.scrollElement !== scrollElement) {
					this.cleanup();
					if (!scrollElement) {
						this.maybeNotify();
						return;
					}
					this.scrollElement = scrollElement;
					if (this.scrollElement && "ownerDocument" in this.scrollElement) this.targetWindow = this.scrollElement.ownerDocument.defaultView;
					else this.targetWindow = ((_a = this.scrollElement) == null ? void 0 : _a.window) ?? null;
					if (!this._ownInitialOffset) {
						const offset = this._readElementOffset();
						if (offset !== null) this.scrollOffset = offset;
					} else if (scrollElement === this._detachedFrom && this.scrollOffset !== null) {
						const offset = this._readElementOffset();
						if (offset !== null && this._lastSeenOffset !== null && Math.abs(offset - this._lastSeenOffset) > 1) this.scrollOffset = offset;
					}
					this._detachedFrom = null;
					this.elementsCache.forEach((cached) => {
						this.observer.observe(cached);
					});
					let observing = false;
					this.unsubs.push(this.options.observeElementRect(this, (rect) => {
						if (this.options.useCachedMeasurements) return;
						this.scrollRect = rect;
						this.maybeNotify();
						if (observing) this.measureElement(null);
					}));
					observing = true;
					this.unsubs.push(this.options.observeElementOffset(this, (offset, isScrolling) => {
						var _a2, _b, _c, _d;
						const elementMax = isScrolling ? this._elementMaxScrollOffset() : null;
						this._readTrailing(elementMax);
						const wasOverscrolled = this._reportedOverscroll;
						this._reportedOverscroll = offset < 0 || elementMax !== null && offset > elementMax + 1;
						const elementOffset = offset;
						this._lastElementOffset = elementOffset;
						this._lastSeenOffset = elementOffset;
						offset = this._toLayoutOffset(offset);
						const kind = this._classifyScrollEvent(offset, isScrolling, elementMax);
						if (kind === "spurious") return;
						if (kind === "readBack") offset = this.pendingWrite.target;
						else if (kind === "clampedReadBack" && ((_a2 = this.scrollState) == null ? void 0 : _a2.index) != null && offset < this.getMaxScrollOffset() - 1.5) this.scrollState.lastTargetOffset = offset;
						else if (externalRetiresCommand({
							kind,
							offset,
							command: this.scrollState,
							target: () => this.getScrollStateTarget(this.scrollState),
							prevOffset: this.getScrollOffset(),
							maxOffset: () => this.getMaxScrollOffset()
						})) this.scrollState = null;
						this.pendingWrite = null;
						if (kind === "readBack" || kind === "clampedReadBack" || kind === "clampedEcho") this._ownWriteAt = offset;
						else if (kind !== "restEcho") this._ownWriteAt = null;
						if (this._clampedAdjustment !== null && Math.abs(offset - this._clampedAdjustment.maxAtWrite) >= 1.5) this._clampedAdjustment = null;
						const prevOffset = this.getScrollOffset();
						const prevDirection = this.scrollDirection;
						this.scrollDirection = isScrolling ? prevOffset === offset ? this.scrollDirection : prevOffset < offset ? "forward" : "backward" : null;
						this.scrollOffset = offset;
						this.isScrolling = isScrolling;
						const queued = this.scrollState;
						if ((queued == null ? void 0 : queued.phase) === "queued" && kind === "external" && isScrolling) {
							if (wasOverscrolled || this._reportedOverscroll) queued.samples = [];
							else {
								const t = this.now();
								queued.samples = [...(queued.samples ?? []).filter((sample) => t - sample.t <= 200), {
									t,
									offset: elementOffset
								}];
								if (prevDirection !== null && this.scrollDirection !== prevDirection || flingSpedUp(queued.samples)) this.scrollState = null;
							}
						}
						if (this._iosGesture.onScroll({
							isScrolling,
							ownReadBack: kind === "readBack",
							moved: offset !== prevOffset,
							external: kind === "external" && ((_b = this.scrollState) == null ? void 0 : _b.phase) !== "smooth" && ((_c = this.scrollState) == null ? void 0 : _c.phase) !== "smoothFinishing"
						}) && ((_d = this.scrollState) == null ? void 0 : _d.phase) === "queued") this.scrollState = null;
						this._flushHoldIfReady(true);
						this._flushHoldAtTop();
						if (this.scrollState) this.scheduleScrollReconcile();
						this.maybeNotify();
					}));
					if ("addEventListener" in this.scrollElement) {
						const target = this.scrollElement;
						this.unsubs.push(this._iosGesture.listen(target));
						if (isWebKit()) {
							const onWheel = () => {
								const win = this.targetWindow;
								if (win === null) return;
								if (this._wheelTimer !== null) win.clearTimeout(this._wheelTimer);
								this._wheelTimer = win.setTimeout(() => {
									this._wheelTimer = null;
									this._flushHoldIfReady(true);
									this._retryClampedAdjustment();
								}, 150);
								this._flushHoldAtTop();
							};
							target.addEventListener("wheel", onWheel, addEventListenerOptions);
							this.unsubs.push(() => target.removeEventListener("wheel", onWheel));
						}
					}
					this._scrollToOffset(this.getScrollOffset());
					this._readTrailing(this._elementMaxScrollOffset());
					this.maybeNotify();
				}
				this._noteClampMax();
				const anchor = this.pendingScrollAnchor;
				this.pendingScrollAnchor = null;
				if (anchor && this.scrollElement && this.options.enabled) {
					if (anchor.kind === "anchor") {
						this._clampedAdjustment = this._clampedBy(this.getScrollOffset());
						if (!this._canWriteScroll()) {
							this._holdOffset += anchor.delta;
							this._followAnchor(anchor.delta);
							this.notify(false);
						} else if (isSmoothScroll(this.scrollState) && !this._landedBeforeAnchor(this.scrollState, anchor.delta)) this._clampedAdjustment = null;
						else {
							this._followAnchor(anchor.delta);
							this._scrollToOffset(this.getScrollOffset());
						}
					} else {
						const replaced = this.scrollState;
						const onSettled = (replaced == null ? void 0 : replaced.toEnd) ? replaced.onSettled : void 0;
						if (replaced && onSettled) replaced.onSettled = void 0;
						this.scrollToEnd({
							behavior: anchor.behavior,
							onSettled
						});
					}
				}
				this._flushHoldIfReady(false);
				this._retryClampedAdjustment(true);
			};
			this._classifyScrollEvent = (offset, isScrolling, elementMax) => {
				var _a;
				return classifyScrollEvent({
					offset,
					isScrolling,
					elementMax,
					holdOffset: this._holdOffset,
					scrollOffset: this.scrollOffset,
					pendingWrite: this.pendingWrite,
					clampedMaxAtWrite: ((_a = this._clampedAdjustment) == null ? void 0 : _a.maxAtWrite) ?? null,
					ownWriteAt: this._ownWriteAt
				});
			};
			this._retryClampedAdjustment = (committed = false) => {
				if (!this.scrollElement || !this.options.enabled || !this._canWriteScroll()) return;
				const clamped = this._clampedAdjustment;
				if (clamped !== null) {
					const { target: target2, maxAtWrite } = clamped;
					const max = this.getMaxScrollOffset();
					if (max > maxAtWrite + .5) {
						this._clampedAdjustment = target2 > max + .5 ? {
							target: target2,
							maxAtWrite: max
						} : null;
						this._scrollToOffset(target2);
						return;
					}
				}
				const target = (clamped == null ? void 0 : clamped.target) ?? this.scrollOffset;
				if (committed && target !== null && (clamped !== null || target > 0 && this._holdOffset === 0) && this._isUnscrollable()) {
					this._clampedAdjustment = null;
					const moved = this.scrollOffset !== null && this.scrollOffset > 0;
					if (moved) this.scrollOffset = 0;
					if (this.pendingWrite !== null && approxEqual(this.pendingWrite.target, target)) this.pendingWrite.target = 0;
					if (this.scrollState !== null && this.scrollState.index == null) this.scrollState.lastTargetOffset = 0;
					if (moved) this.notify(false);
				}
			};
			this._writeAwaitingCommand = () => {
				const state = this.scrollState;
				if (state === null || state.phase !== "queued") return;
				const { behavior } = state;
				this.getMeasurements();
				if (state.index != null && state.align === "auto") state.autoEdge = this.getAutoEdge(state.index);
				const offset = this.getScrollStateTarget(state);
				state.lastTargetOffset = offset;
				this._clampedAdjustment = null;
				state.phase = initialScrollPhase(behavior, state.index != null && approxEqual(offset, this.getScrollOffset()));
				this._scrollToOffset(offset, { behavior });
				this.scheduleScrollReconcile();
			};
			this._readElementOffset = () => {
				const el = this.scrollElement;
				if (el == null) return null;
				const { horizontal, isRtl } = this.options;
				if (typeof el.scrollTop === "number") return horizontal ? el.scrollLeft * (isRtl && -1 || 1) : el.scrollTop;
				if (typeof el.scrollY === "number") return horizontal ? el.scrollX * (isRtl && -1 || 1) : el.scrollY;
				return null;
			};
			this._canWriteScroll = () => !(isIOSWebKit() && this._iosGesture.inMotion()) && !this._reportedOverscroll && this._wheelTimer === null;
			this._holdAtTop = () => {
				if (this._holdOffset === 0) return false;
				const offset = this._readElementOffset();
				return offset !== null && Math.min(offset, offset + this._holdOffset) < this.options.scrollMargin + 1;
			};
			this._flushHoldAtTop = () => {
				const win = this.targetWindow;
				if (win === null || this._wheelTimer === null || this._edgeFlushFrame !== null || !this._holdAtTop()) return;
				this._edgeFlushFrame = win.requestAnimationFrame(() => {
					this._edgeFlushFrame = win.requestAnimationFrame(() => {
						this._edgeFlushFrame = null;
						if (this._wheelTimer === null || !this._holdAtTop()) return;
						win.clearTimeout(this._wheelTimer);
						this._wheelTimer = null;
						this._flushHoldIfReady(true);
						this._retryClampedAdjustment();
					});
				});
			};
			this._flushHoldIfReady = (sync) => {
				var _a;
				if (this._holdOffset === 0) return;
				if (!this.scrollElement || !this.options.enabled) return;
				if (!this._canWriteScroll()) return;
				if (((_a = this.scrollState) == null ? void 0 : _a.phase) === "smooth") return;
				this._holdOffset = 0;
				if (this.scrollOffset !== null && this.scrollOffset < 0) this.scrollOffset = 0;
				this.notify(sync);
				const target = this.getCommandWrittenOffset() ?? this.getScrollOffset();
				this._clampedAdjustment = this._clampedBy(target);
				this._scrollToOffset(target);
			};
			this.rafId = null;
			this.getSize = () => {
				if (!this.options.enabled) {
					this.scrollRect = null;
					return 0;
				}
				this.scrollRect = this.scrollRect ?? this.options.initialRect;
				return this.scrollRect[this.options.horizontal ? "width" : "height"];
			};
			this.getScrollOffset = () => {
				if (!this.options.enabled) {
					this.scrollOffset = null;
					return 0;
				}
				this.scrollOffset = this.scrollOffset ?? (typeof this.options.initialOffset === "function" ? this.options.initialOffset(this) : this.options.initialOffset);
				return this.scrollOffset;
			};
			this.getMeasurementOptions = memo(() => [
				this.options.count,
				this.options.paddingStart,
				this.options.scrollMargin,
				this.options.getItemKey,
				this.options.enabled,
				this.options.lanes,
				this.options.laneAssignmentMode,
				this.options.gap
			], (count, paddingStart, scrollMargin, getItemKey, enabled, lanes, laneAssignmentMode, gap) => {
				if (this.prevLanes !== void 0 && this.prevLanes !== lanes) this.lanesChangedFlag = true;
				this.prevLanes = lanes;
				this.pendingMin = null;
				return {
					count,
					paddingStart,
					scrollMargin,
					getItemKey,
					enabled,
					lanes,
					laneAssignmentMode,
					gap
				};
			}, { key: false });
			this.laneKey = (index, key) => this.options.laneAssignmentMode === "measured" ? key : index;
			this.isIndexInRange = (index) => index >= 0 && index < this.options.count;
			this.getMeasurements = memo(() => [this.getMeasurementOptions(), this.itemSizeCacheVersion], (measurementOptions, itemSizeCacheVersion) => {
				var _a;
				const { count, paddingStart, scrollMargin, getItemKey, enabled, lanes, laneAssignmentMode, gap } = measurementOptions;
				const shiftResizes = lanes === 1 && this.pendingResizes.length > 0 && this.canShiftFromPendingResizes() && this.pendingResizes.every(({ index }) => getMeasurementKey(this._singleLaneMeasurements.items[index]) === getItemKey(index)) ? this.pendingResizes : null;
				this.builtMeasurementOptions = measurementOptions;
				this.builtItemSizeCacheVersion = itemSizeCacheVersion;
				this.pendingResizes = [];
				const itemSizeCache = this.itemSizeCache;
				if (!enabled) {
					this.measurementsCache = [];
					this._singleLaneMeasurements = null;
					this.itemSizeCache.clear();
					this.laneAssignments.clear();
					this.initialMeasurementsCacheApplied = false;
					return [];
				}
				if (laneAssignmentMode === "estimate" && this.laneAssignments.size > count) {
					for (const index of this.laneAssignments.keys()) if (typeof index === "number" && index >= count) this.laneAssignments.delete(index);
				}
				if (this.lanesChangedFlag) {
					this.lanesChangedFlag = false;
					this.lanesSettling = true;
					this.measurementsCache = [];
					this._singleLaneMeasurements = null;
					this.itemSizeCache.clear();
					this.laneAssignments.clear();
					this.pendingMin = null;
				}
				if (!this.initialMeasurementsCacheApplied && this.measurementsCache.length === 0 && !this.lanesSettling) {
					this.initialMeasurementsCacheApplied = true;
					this.measurementsCache = this.options.initialMeasurementsCache;
					this.measurementsCache.forEach((item) => {
						this.itemSizeCache.set(item.key, item.size);
						if (lanes > 1 && (laneAssignmentMode === "measured" || item.index >= lanes) && item.index < count && Number.isInteger(item.lane) && item.lane >= 0 && item.lane < lanes && getItemKey(item.index) === item.key) this.laneAssignments.set(this.laneKey(item.index, item.key), item.lane);
					});
				}
				const min = this.lanesSettling ? 0 : this.pendingMin ?? 0;
				this.pendingMin = null;
				if (this.lanesSettling && this.measurementsCache.length === count) this.lanesSettling = false;
				if (lanes === 1 && shiftResizes) {
					const { flat, items, built } = this._singleLaneMeasurements;
					const indices = Array.from(new Set(shiftResizes.map((resize) => resize.index))).sort((a, b) => a - b);
					const deltas = indices.map((index) => {
						const measured = itemSizeCache.get(getMeasurementKey(items[index]));
						const size = typeof measured === "number" ? measured : this.options.estimateSize(index);
						const delta = size - flat[index * 2 + 1];
						flat[index * 2 + 1] = size;
						return delta;
					});
					let shift = 0;
					for (let k = 0; k < indices.length; k++) {
						shift += deltas[k];
						if (shift === 0) continue;
						const end = k + 1 < indices.length ? indices[k + 1] + 1 : count;
						for (let i = indices[k] + 1; i < end; i++) flat[i * 2] += shift;
					}
					let kept = 0;
					for (const index of built) if (index < indices[0]) built[kept++] = index;
					else items[index] = getMeasurementKey(items[index]);
					built.length = kept;
					this._singleLaneMeasurements = {
						flat,
						items,
						built
					};
					const view = createLazyMeasurementsView(items, flat, built);
					this.measurementsCache = view;
					return view;
				}
				if (lanes === 1) {
					const need = count * 2;
					let flat = (_a = this._singleLaneMeasurements) == null ? void 0 : _a.flat;
					if (!flat || flat.length < need) {
						const next = new Float64Array(need);
						if (flat && min > 0) next.set(flat.subarray(0, min * 2));
						flat = next;
					}
					const items = min === 0 ? new Array(count) : this._singleLaneMeasurements.items.slice();
					let runningStart;
					if (min === 0) runningStart = paddingStart + scrollMargin;
					else {
						const prevIdx = min - 1;
						runningStart = flat[prevIdx * 2] + flat[prevIdx * 2 + 1] + gap;
					}
					for (let i = min; i < count; i++) {
						const key = getItemKey(i);
						items[i] = key;
						const measuredSize = itemSizeCache.get(key);
						const size = typeof measuredSize === "number" ? measuredSize : this.options.estimateSize(i);
						flat[i * 2] = runningStart;
						flat[i * 2 + 1] = size;
						runningStart += size + gap;
					}
					const built = min === 0 ? [] : this._singleLaneMeasurements.built.filter((index) => index < min);
					this._singleLaneMeasurements = {
						flat,
						items,
						built
					};
					const view = createLazyMeasurementsView(items, flat, built);
					this.measurementsCache = view;
					return view;
				}
				const measurements = this.measurementsCache.slice(0, min);
				const laneLastIndex = new Array(lanes).fill(void 0);
				const laneEnds = new Float64Array(lanes);
				let filledLanes = 0;
				for (let m = 0; m < min; m++) {
					const item = measurements[m];
					if (item) {
						if (laneLastIndex[item.lane] === void 0) filledLanes++;
						laneLastIndex[item.lane] = m;
						laneEnds[item.lane] = item.end;
					}
				}
				for (let i = min; i < count; i++) {
					const key = getItemKey(i);
					const laneKey = this.laneKey(i, key);
					const cachedLane = this.laneAssignments.get(laneKey);
					let lane;
					let start;
					const shouldCacheLane = laneAssignmentMode === "estimate" || itemSizeCache.has(key);
					if (cachedLane !== void 0 && this.options.lanes > 1) {
						lane = cachedLane;
						const prevIndex = laneLastIndex[lane];
						const prevInLane = prevIndex !== void 0 ? measurements[prevIndex] : void 0;
						start = prevInLane ? prevInLane.end + gap : paddingStart + scrollMargin;
					} else if (filledLanes === lanes) {
						let bestLane = 0;
						let bestEnd = laneEnds[0];
						let bestIdx = laneLastIndex[0];
						for (let l = 1; l < lanes; l++) {
							const e = laneEnds[l];
							if (e < bestEnd || e === bestEnd && laneLastIndex[l] < bestIdx) {
								bestLane = l;
								bestEnd = e;
								bestIdx = laneLastIndex[l];
							}
						}
						lane = bestLane;
						start = bestEnd + gap;
						if (shouldCacheLane) this.laneAssignments.set(laneKey, lane);
					} else {
						lane = laneLastIndex.indexOf(void 0);
						start = paddingStart + scrollMargin;
						if (shouldCacheLane) this.laneAssignments.set(laneKey, lane);
					}
					const measuredSize = itemSizeCache.get(key);
					const size = typeof measuredSize === "number" ? measuredSize : this.options.estimateSize(i);
					const end = start + size;
					measurements[i] = {
						index: i,
						start,
						size,
						end,
						key,
						lane
					};
					if (laneLastIndex[lane] === void 0) filledLanes++;
					laneLastIndex[lane] = i;
					laneEnds[lane] = end;
				}
				this.measurementsCache = measurements;
				this.laneLastIndex = laneLastIndex;
				return measurements;
			}, {
				key: false,
				debug: () => this.options.debug
			});
			this.calculateRange = memo(() => [
				this.getMeasurements(),
				this.getSize(),
				this.getScrollOffset(),
				this.options.lanes,
				this._getLayoutTotalSize() + this.options.scrollMargin,
				this._trailing
			], (measurements, outerSize, scrollOffset, lanes, listEnd, trailing) => {
				if (measurements.length === 0 || outerSize === 0) {
					this.range = null;
					return null;
				}
				const maxScrollOffset = Math.max(listEnd + trailing - outerSize, 0);
				this.range = calculateRangeImpl(measurements, outerSize, Math.min(scrollOffset, maxScrollOffset), lanes, lanes === 1 && this._singleLaneMeasurements !== null ? this._singleLaneMeasurements.flat : null, this.laneLastIndex);
				return this.range;
			}, {
				key: false,
				debug: () => this.options.debug
			});
			this.getVirtualIndexes = memo(() => {
				let startIndex = null;
				let endIndex = null;
				const range = this.calculateRange();
				if (range) {
					startIndex = range.startIndex;
					endIndex = range.endIndex;
				}
				this.maybeNotify.updateDeps([
					this.isScrolling,
					startIndex,
					endIndex
				]);
				return [
					this.options.rangeExtractor,
					this.options.overscan,
					this.options.count,
					startIndex,
					endIndex,
					this.options.lanes
				];
			}, (rangeExtractor, overscan, count, startIndex, endIndex, lanes) => {
				return startIndex === null || endIndex === null ? [] : rangeExtractor({
					startIndex,
					endIndex,
					overscan,
					count,
					lanes
				});
			}, {
				key: false,
				debug: () => this.options.debug
			});
			this.indexFromElement = (node) => {
				const attributeName = this.options.indexAttribute;
				const indexStr = node.getAttribute(attributeName);
				if (!indexStr) {
					console.warn(`Missing attribute name '${attributeName}={index}' on measured element.`);
					return -1;
				}
				return parseInt(indexStr, 10);
			};
			this.shouldMeasureDuringScroll = (index) => {
				var _a, _b;
				if (((_a = this.scrollState) == null ? void 0 : _a.phase) !== "smooth") return true;
				const scrollIndex = this.scrollState.index ?? ((_b = this.getVirtualItemForOffset(this.scrollState.lastTargetOffset)) == null ? void 0 : _b.index);
				if (scrollIndex !== void 0 && this.range) {
					const bufferSize = Math.max(this.options.overscan, Math.ceil((this.range.endIndex - this.range.startIndex) / 2));
					const minIndex = Math.max(0, scrollIndex - bufferSize);
					const maxIndex = Math.min(this.options.count - 1, scrollIndex + bufferSize);
					return index >= minIndex && index <= maxIndex;
				}
				return true;
			};
			this.remeasureMountedRows = () => {
				this.elementsCache.forEach((node) => {
					this.observer.unobserve(node);
					this.observer.observe(node);
				});
			};
			this.dropDisconnected = () => {
				this.elementsCache.forEach((cached, key) => {
					if (!cached.isConnected) {
						this.observer.unobserve(cached);
						this.elementsCache.delete(key);
					}
				});
			};
			this.measureElement = (node) => {
				if (!node) {
					this.dropDisconnected();
					if (!this._dropQueued) {
						this._dropQueued = true;
						queueMicrotask(() => {
							this._dropQueued = false;
							this.dropDisconnected();
						});
					}
					return;
				}
				if (!node.isConnected && !node.getAttribute(this.options.indexAttribute)) {
					const delivering = this.observer.isDelivering();
					queueMicrotask(() => {
						if (!node.getAttribute(this.options.indexAttribute)) this.indexFromElement(node);
						else if (delivering) this.observer.asDelivery(() => this.measureElement(node));
						else this.measureElement(node);
					});
					return;
				}
				const index = this.indexFromElement(node);
				if (!this.isIndexInRange(index)) return;
				const key = this.options.getItemKey(index);
				const prevNode = this.elementsCache.get(key);
				if (prevNode !== node) {
					if (prevNode) this.observer.unobserve(prevNode);
					const prevKey = this.elementKeys.get(node);
					if (prevKey !== void 0 && this.elementsCache.get(prevKey) === node) {
						this.elementsCache.delete(prevKey);
						this.observer.unobserve(node);
					}
					this.observer.observe(node);
					this.elementsCache.set(key, node);
					this.elementKeys.set(node, key);
					if (prevKey !== void 0) this._remountedNodes.delete(node);
					else if (prevNode === void 0 && this.itemSizeCache.has(key)) this._remountedNodes.add(node);
				}
				if (node.isConnected && (!this.isScrolling || this.scrollState) && this.shouldMeasureDuringScroll(index)) this.resizeItem(index, this.options.measureElement(node, void 0, this));
			};
			this.onlyPendingResizesSinceBuild = () => this.itemSizeCacheVersion === this.builtItemSizeCacheVersion + this.pendingResizes.length;
			this.canShiftFromPendingResizes = () => (this.options.lanes === 1 ? this._singleLaneMeasurements !== null : this.options.laneAssignmentMode === "estimate") && !this.lanesChangedFlag && !this.lanesSettling && this.getMeasurementOptions() === this.builtMeasurementOptions && this.onlyPendingResizesSinceBuild();
			this.callbackItem = (index, key, start, size) => {
				const cached = this.measurementsCache[index];
				if (cached && cached.start === start && cached.size === size) return cached;
				return {
					index,
					key,
					start,
					size,
					end: start + size,
					lane: (cached == null ? void 0 : cached.lane) ?? 0
				};
			};
			this.resizeItem = (index, size) => {
				var _a, _b, _c, _d;
				if (!this.isIndexInRange(index)) return;
				if (this.getMeasurementOptions() !== this.builtMeasurementOptions || !this.onlyPendingResizesSinceBuild()) this.getMeasurements();
				let startShift = 0;
				const lane = this.options.lanes === 1 ? 0 : ((_a = this.measurementsCache[index]) == null ? void 0 : _a.lane) ?? 0;
				const endFromPending = this.options.anchorTo === "end" && this.options.lanes === 1 && !isSmoothScroll(this.scrollState) && this.canShiftFromPendingResizes();
				let pendingDelta = 0;
				if (((_b = this._resizeBatch) == null ? void 0 : _b.sync) || endFromPending) {
					if (this.canShiftFromPendingResizes()) for (const resize of this.pendingResizes) {
						if (resize.index < index && resize.lane === lane) startShift += resize.delta;
						pendingDelta += resize.delta;
					}
					else this.getMeasurements();
				}
				let cachedSize;
				let itemStart;
				let key;
				const flat = (_c = this._singleLaneMeasurements) == null ? void 0 : _c.flat;
				if (this.options.lanes === 1 && flat != null) {
					key = this.options.getItemKey(index);
					itemStart = flat[index * 2] + startShift;
					cachedSize = flat[index * 2 + 1];
				} else {
					const item = this.measurementsCache[index];
					if (!item) return;
					key = item.key;
					itemStart = item.start + startShift;
					cachedSize = item.size;
				}
				const itemSize = this.itemSizeCache.get(key) ?? cachedSize;
				const delta = size - itemSize;
				if (delta !== 0) {
					const pendingTotalSize = endFromPending ? this.singleLaneTotalSize(pendingDelta) : void 0;
					const wasAtEnd = this.options.anchorTo === "end" && !isSmoothScroll(this.scrollState) && this.getVirtualDistanceFromEnd(pendingTotalSize) <= this.options.scrollEndThreshold;
					const prevTotalSize = wasAtEnd ? pendingTotalSize ?? this._getLayoutTotalSize() : 0;
					const nextTotalSize = wasAtEnd && endFromPending ? this.singleLaneTotalSize(pendingDelta + delta) : void 0;
					const scrollOffset = this.getScrollOffset();
					const defaultShouldAdjust = this._measuringRemount || !this.itemSizeCache.has(key) ? itemStart < scrollOffset : itemStart + itemSize <= scrollOffset && this.scrollDirection !== "backward";
					const shouldAdjustScroll = !isSmoothScroll(this.scrollState) && (this.shouldAdjustScrollPositionOnItemSizeChange !== void 0 ? this.shouldAdjustScrollPositionOnItemSizeChange(this.callbackItem(index, key, itemStart, itemSize), delta, this) : defaultShouldAdjust);
					if (this.pendingMin === null || index < this.pendingMin) this.pendingMin = index;
					this.itemSizeCache.set(key, size);
					this.itemSizeCacheVersion++;
					this.pendingResizes.push({
						index,
						delta,
						lane
					});
					let adjustedSync = false;
					if (!this._awaitingCommandReadBack()) {
						if (wasAtEnd) adjustedSync = this.applyScrollAdjustment((nextTotalSize ?? this._getLayoutTotalSize()) - prevTotalSize);
						else if (shouldAdjustScroll) adjustedSync = this.applyScrollAdjustment(delta);
					}
					if (this._resizeBatch) {
						this._resizeBatch.notify = true;
						(_d = this._resizeBatch).sync || (_d.sync = adjustedSync);
						return;
					}
					this.notify(adjustedSync);
					this._noteClampMax();
					this._flushHoldIfReady(true);
					this._retryClampedAdjustment();
				} else if (!this.options.useCachedMeasurements) {
					if (!this.itemSizeCache.has(key)) this.itemSizeCache.set(key, size);
					const laneKey = this.laneKey(index, key);
					if (this.options.lanes > 1 && !this.laneAssignments.has(laneKey)) {
						const item = this.getMeasurements()[index];
						if (item) this.laneAssignments.set(laneKey, item.lane);
					}
				}
			};
			this.getVirtualItems = memo(() => [
				this.getVirtualIndexes(),
				this.getMeasurements(),
				this._holdOffset
			], (indexes, measurements, hold) => {
				const virtualItems = [];
				for (let k = 0, len = indexes.length; k < len; k++) {
					const measurement = measurements[indexes[k]];
					virtualItems.push(hold === 0 ? measurement : {
						...measurement,
						start: measurement.start - hold,
						end: measurement.end - hold
					});
				}
				return virtualItems;
			}, {
				key: false,
				debug: () => this.options.debug
			});
			this.getVirtualItemForOffset = (offset) => {
				var _a;
				const measurements = this.getMeasurements();
				if (measurements.length === 0) return;
				const flat = (_a = this._singleLaneMeasurements) == null ? void 0 : _a.flat;
				const useFlat = this.options.lanes === 1 && flat != null;
				return notUndefined(measurements[findNearestBinarySearch(0, measurements.length - 1, useFlat ? (i) => flat[i * 2] : (i) => notUndefined(measurements[i]).start, offset)]);
			};
			this._noteClampMax = () => {
				if (!this._awaitingCommandReadBack()) return;
				const elementMax = this._elementMaxScrollOffset();
				if (elementMax === null) return;
				const write = this.pendingWrite;
				const max = Math.max(elementMax, 0) + this._holdOffset;
				if (max >= write.target) return;
				const lowMaxes = write.lowMaxes ?? (write.lowMaxes = []);
				if (lowMaxes[lowMaxes.length - 1] !== max) lowMaxes.push(max);
			};
			this.getMaxScrollOffset = () => (this._elementMaxScrollOffset() ?? 0) + this._holdOffset;
			this._toLayoutOffset = (elementOffset) => {
				var _a;
				let offset = elementOffset + this._holdOffset;
				if (((_a = this.pendingScrollAnchor) == null ? void 0 : _a.kind) === "anchor") offset += this.pendingScrollAnchor.delta;
				return offset;
			};
			this._readTrailing = (elementMax) => {
				if (elementMax === null) return;
				const trailing = elementMax + this.getSize() - this._drawnListEnd;
				this._trailing = trailing > 0 ? trailing : 0;
			};
			this._elementMaxScrollOffset = () => {
				const el = this.scrollElement;
				if (el === null) return null;
				if ("scrollHeight" in el) return this.options.horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
				if ("document" in el) {
					const doc = el.document.documentElement;
					return this.options.horizontal ? doc.scrollWidth - el.innerWidth : doc.scrollHeight - el.innerHeight;
				}
				return null;
			};
			this._momentumStop = null;
			this._stopMomentum = (done) => {
				const el = this.scrollElement;
				const win = this.targetWindow;
				if (el === null || win === null) return;
				const scroller = "document" in el ? el.document.scrollingElement : el;
				if (!(scroller == null ? void 0 : scroller.style)) return;
				if (this._momentumStop) {
					this._momentumStop.done = done;
					return;
				}
				const { style } = scroller;
				const property = this.options.horizontal ? "overflow-x" : "overflow-y";
				const value = style.getPropertyValue(property);
				const priority = style.getPropertyPriority(property);
				const crossSize = () => this.options.horizontal ? scroller.clientHeight : scroller.clientWidth;
				const crossSizeBefore = crossSize();
				style.setProperty(property, "hidden", "important");
				if (crossSize() !== crossSizeBefore) {
					style.setProperty(property, value, priority);
					return;
				}
				const stop = {
					restore: () => {
						if (style.getPropertyValue(property) !== "hidden" || style.getPropertyPriority(property) !== "important") return false;
						style.setProperty(property, value, priority);
						return true;
					},
					done
				};
				this._momentumStop = stop;
				win.requestAnimationFrame(() => win.requestAnimationFrame(() => {
					if (this._momentumStop !== stop) return;
					this._momentumStop = null;
					if (stop.restore()) stop.done();
				}));
			};
			this._isUnscrollable = () => {
				if (this._getLayoutTotalSize() + this.options.scrollMargin - this.getSize() > 0) return false;
				if (this._drawnListEnd !== Math.max(this._getLayoutTotalSize() - this._holdOffset, 0) + this.options.scrollMargin) return false;
				const elementMax = this._elementMaxScrollOffset();
				return elementMax !== null && elementMax <= .5;
			};
			this._clampedBy = (target) => {
				const elementMax = this._elementMaxScrollOffset();
				if (elementMax === null) return null;
				const maxAtWrite = elementMax + this._holdOffset;
				return target > maxAtWrite + .5 ? {
					target,
					maxAtWrite
				} : null;
			};
			this.getVirtualDistanceFromEnd = (totalSize = this._getLayoutTotalSize()) => {
				return Math.max(totalSize + this.options.scrollMargin - this.getSize() - this.getScrollOffset(), 0);
			};
			this.getDistanceFromEnd = () => {
				return Math.max(this.getMaxScrollOffset() - this.getScrollOffset(), 0);
			};
			this.isAtEnd = (threshold = this.options.scrollEndThreshold) => {
				return this.getDistanceFromEnd() <= threshold;
			};
			this.getOffsetForAlignment = (toOffset, align, itemSize = 0) => {
				if (!this.scrollElement) return 0;
				const size = this.getSize();
				const scrollOffset = this.getScrollOffset();
				if (align === "auto") align = toOffset >= scrollOffset + size ? "end" : "start";
				if (align === "center") toOffset += (itemSize - size) / 2;
				else if (align === "end") toOffset -= size;
				const maxOffset = this.getMaxScrollOffset();
				return Math.max(Math.min(maxOffset, toOffset), 0);
			};
			this.getOffsetForIndex = (index, align = "auto") => this._getOffsetForIndex(index, align);
			this.scrollToOffset = (toOffset, { align = "start", behavior = "auto", onSettled } = {}) => {
				this._startScroll({
					index: null,
					align
				}, this.getOffsetForAlignment(toOffset, align), behavior, "absolute", onSettled);
			};
			this.scrollToIndex = (index, { align: initialAlign = "auto", behavior = "auto", onSettled } = {}) => {
				index = Math.max(0, Math.min(index, this.options.count - 1));
				const offsetInfo = this.getOffsetForIndex(index, initialAlign);
				if (!offsetInfo) {
					if (onSettled) queueMicrotask(() => onSettled(false));
					return;
				}
				const [offset] = offsetInfo;
				const autoEdge = initialAlign === "auto" ? this.getAutoEdge(index) : void 0;
				this._startScroll({
					index,
					align: initialAlign,
					autoEdge
				}, offset, behavior, "absolute", onSettled);
			};
			this.scrollBy = (delta, { behavior = "auto", onSettled } = {}) => {
				const offset = this.getOffsetForAlignment((this.getCommandWrittenOffset() ?? this.getScrollOffset()) + delta, "start");
				this._startScroll({
					index: null,
					align: "start"
				}, offset, behavior, "relative", onSettled);
			};
			this.scrollToEnd = ({ behavior = "auto", onSettled } = {}) => {
				if (this.options.count > 0) {
					this._startScroll({
						index: this.options.count - 1,
						align: "end",
						toEnd: true
					}, Math.max(this.getMaxScrollOffset(), 0), behavior, "absolute", onSettled);
					return;
				}
				this._startScroll({
					index: null,
					align: "start",
					toEnd: true
				}, this.getOffsetForAlignment(Math.max(this.getTotalSize() - this.getSize(), 0), "start"), behavior, "absolute", onSettled);
			};
			this.cancelScroll = () => {
				if (this.rafId != null && this.targetWindow) {
					this.targetWindow.cancelAnimationFrame(this.rafId);
					this.rafId = null;
				}
				this.scrollState = null;
			};
			this.getTotalSize = () => {
				const total = Math.max(this._getLayoutTotalSize() - this._holdOffset, 0);
				this._drawnListEnd = total + this.options.scrollMargin;
				return total;
			};
			this.pendingItemForOffset = (offset) => {
				const { flat, items } = this._singleLaneMeasurements;
				const start = (index2) => {
					let shifted = flat[index2 * 2];
					for (const resize of this.pendingResizes) if (resize.index < index2) shifted += resize.delta;
					return shifted;
				};
				let index = findNearestBinarySearch(0, this.options.count - 1, start, offset);
				while (index + 1 < this.options.count && start(index + 1) === start(index)) index++;
				return {
					key: getMeasurementKey(items[index]),
					start: start(index),
					index
				};
			};
			this.singleLaneTotalSize = (pendingDelta) => {
				const flat = this._singleLaneMeasurements.flat;
				const last = this.options.count - 1;
				return Math.max(flat[last * 2] + flat[last * 2 + 1] + pendingDelta - this.options.scrollMargin + this.options.paddingEnd, 0);
			};
			this._getLayoutTotalSize = () => {
				var _a, _b;
				const measurements = this.getMeasurements();
				let end;
				if (measurements.length === 0) end = this.options.scrollMargin + this.options.paddingStart;
				else if (this.options.lanes === 1) {
					const lastIdx = measurements.length - 1;
					const flat = (_a = this._singleLaneMeasurements) == null ? void 0 : _a.flat;
					if (flat != null) end = flat[lastIdx * 2] + flat[lastIdx * 2 + 1];
					else end = ((_b = measurements[lastIdx]) == null ? void 0 : _b.end) ?? 0;
				} else {
					end = -Infinity;
					for (const index of this.laneLastIndex) if (index !== void 0) end = Math.max(end, measurements[index].end);
				}
				return Math.max(end - this.options.scrollMargin + this.options.paddingEnd, 0);
			};
			this.takeSnapshot = () => {
				var _a;
				const snapshot = [];
				if (this.itemSizeCache.size === 0) return snapshot;
				const m = this.getMeasurements();
				const lazyItems = this.options.lanes === 1 ? (_a = this._singleLaneMeasurements) == null ? void 0 : _a.items : null;
				for (let i = 0; i < m.length; i++) {
					const key = lazyItems ? getMeasurementKey(lazyItems[i]) : m[i].key;
					if (this.itemSizeCache.has(key)) {
						const item = m[i];
						snapshot.push({
							index: item.index,
							key: item.key,
							start: item.start,
							size: item.size,
							end: item.end,
							lane: item.lane
						});
					}
				}
				return snapshot;
			};
			this._scrollToOffset = (offset, { adjustments, behavior } = {}) => {
				const write = {
					target: offset + (adjustments ?? 0),
					smooth: behavior === "smooth"
				};
				this.pendingWrite = write;
				this.options.scrollToFn(offset - this._holdOffset, {
					behavior,
					adjustments
				}, this);
				const seen = this._readElementOffset();
				if (seen !== null) this._lastSeenOffset = seen;
				return write;
			};
			this.getCommandWrittenOffset = () => this.scrollState !== null && this.pendingWrite !== null && !this.pendingWrite.smooth ? this.pendingWrite.target : null;
			this._awaitingCommandReadBack = () => {
				const writtenOffset = this.getCommandWrittenOffset();
				return !(isIOSWebKit() && this._iosGesture.dragging()) && writtenOffset !== null && !approxEqual(writtenOffset, this.getScrollOffset());
			};
			this._followOffsetTarget = (delta) => {
				if (this.scrollState !== null && this.scrollState.index == null) this.scrollState.lastTargetOffset += delta;
			};
			this._landedBeforeAnchor = (state, delta) => state.phase !== "queued" && (state.stableFrames > 0 || approxEqual(this.getScrollOffset() - delta, state.lastTargetOffset));
			this._followAnchor = (delta) => {
				this._followOffsetTarget(delta);
				const state = this.scrollState;
				if ((state == null ? void 0 : state.index) != null && !state.toEnd && this._landedBeforeAnchor(state, delta)) {
					state.reached = true;
					this.scrollState = null;
				}
			};
			this.measure = ({ keepMeasured = false } = {}) => {
				this.pendingMin = null;
				if (!keepMeasured) {
					this.itemSizeCache.clear();
					this.laneAssignments.clear();
				}
				this.itemSizeCacheVersion++;
				this.notify(false);
			};
			this.setOptions(opts);
		}
		get scrollState() {
			return this._scrollState;
		}
		set scrollState(next) {
			const prev = this._scrollState;
			this._scrollState = next;
			if ((prev == null ? void 0 : prev.phase) === "smooth" && (next == null ? void 0 : next.phase) !== "smooth") this.remeasureMountedRows();
			if (prev !== null && prev !== next && prev.onSettled) {
				const { onSettled, reached = false } = prev;
				queueMicrotask(() => onSettled(reached));
			}
		}
		get scrollAdjustments() {
			return 0;
		}
		applyScrollAdjustment(delta, behavior) {
			if (delta === 0) return false;
			this._followOffsetTarget(delta);
			if (!this._canWriteScroll()) {
				this._holdOffset += delta;
				if (this.scrollOffset !== null) this.scrollOffset += delta;
				return true;
			} else {
				const offset = this.getScrollOffset();
				this._clampedAdjustment = this._clampedBy(offset + delta);
				const write = this._scrollToOffset(offset, {
					adjustments: delta,
					behavior
				});
				if (write.target < 0) write.target = 0;
				const state = this.scrollState;
				if (state !== null && state.index == null && state.lastTargetOffset < 0) state.lastTargetOffset = 0;
				if (this.scrollOffset !== null) {
					if (this.pendingWrite === write) this.scrollOffset += delta;
					if (this.scrollOffset < 0) this.scrollOffset = 0;
				}
				return true;
			}
		}
		scheduleScrollReconcile() {
			if (!this.targetWindow) {
				this.scrollState = null;
				return;
			}
			if (this.rafId != null) return;
			this.rafId = this.targetWindow.requestAnimationFrame(() => {
				this.rafId = null;
				this.reconcileScroll();
			});
		}
		getScrollStateTarget(state) {
			const offsetInfo = state.index == null ? void 0 : state.toEnd ? [Math.max(this.getMaxScrollOffset(), 0)] : this._getOffsetForIndex(state.index, state.align, state.autoEdge);
			return offsetInfo ? offsetInfo[0] : state.lastTargetOffset;
		}
		reconcileScroll() {
			if (!this.scrollState) return;
			if (!this.scrollElement) return;
			if (this.options.count === 0 && this.scrollState.index != null && !this.scrollState.toEnd) {
				this.scrollState = null;
				return;
			}
			if (this.now() - this.scrollState.startedAt > 5e3) {
				this.scrollState = null;
				return;
			}
			if (this.scrollState.phase === "queued") {
				this.scheduleScrollReconcile();
				return;
			}
			if (this.scrollState.toEnd && this.scrollState.index == null && this.options.count > 0) {
				this.scrollState.index = this.options.count - 1;
				this.scrollState.align = "end";
			}
			this.getMeasurements();
			const targetOffset = this.getScrollStateTarget(this.scrollState);
			const STABLE_FRAMES = this.scrollState.index == null ? 1 : this.options.useAnimationFrameWithResizeObserver ? 3 : 2;
			const targetChanged = targetOffset !== this.scrollState.lastTargetOffset;
			if (!targetChanged && approxEqual(targetOffset, this.getScrollOffset())) {
				if (this.scrollState.phase === "smooth") {
					this.scrollState.phase = "smoothLanded";
					this.remeasureMountedRows();
				} else if (this.scrollState.phase === "smoothFinishing") this.scrollState.phase = "instant";
				this.scrollState.stableFrames++;
				if (this.scrollState.stableFrames >= STABLE_FRAMES) {
					const state = this.scrollState;
					state.reached = true;
					if (this.getScrollOffset() !== targetOffset) this._scrollToOffset(targetOffset, { behavior: "auto" });
					if (this.scrollState === state) this.scrollState = null;
					return;
				}
			} else {
				this.scrollState.stableFrames = 0;
				if (targetChanged) {
					const viewport = this.getSize() || 600;
					const distance = Math.abs(targetOffset - this.getScrollOffset());
					const keepSmooth = isSmoothScroll(this.scrollState) && distance > viewport;
					this.scrollState.lastTargetOffset = targetOffset;
					if (keepSmooth) this.scrollState.phase = "smooth";
					else if (this.scrollState.phase === "smooth") {
						this.scrollState.phase = "smoothFinishing";
						this.remeasureMountedRows();
					} else if (this.scrollState.phase === "smoothLanded") this.scrollState.phase = "instant";
					this._clampedAdjustment = null;
					this._scrollToOffset(targetOffset, { behavior: keepSmooth ? "smooth" : "auto" });
				} else if (this.scrollState.index != null && this.scrollState.phase === "instant" && this.pendingWrite === null && this._canWriteScroll()) {
					this._clampedAdjustment = null;
					this._scrollToOffset(targetOffset, { behavior: "auto" });
				}
			}
			this.scheduleScrollReconcile();
		}
		getAutoEdge(index) {
			const item = this.getMeasurements()[Math.max(0, Math.min(index, this.options.count - 1))];
			if (!item) return;
			const size = this.getSize();
			const scrollOffset = this.getScrollOffset();
			const viewStart = scrollOffset + this.options.scrollPaddingStart;
			const viewEnd = scrollOffset + size - this.options.scrollPaddingEnd;
			if (size > 0 && item.size > viewEnd - viewStart && item.start <= viewStart && item.end >= viewEnd) return;
			if (item.end >= viewEnd) return "end";
			if (item.start <= viewStart) return "start";
		}
		_getOffsetForIndex(index, align, autoEdge = align === "auto" ? this.getAutoEdge(index) : void 0) {
			index = Math.max(0, Math.min(index, this.options.count - 1));
			const size = this.getSize();
			const scrollOffset = this.getScrollOffset();
			const item = this.getMeasurements()[index];
			if (!item) return;
			if (align === "auto") {
				if (autoEdge === void 0) return [scrollOffset, align];
				const fits = size <= 0 || item.size <= size - this.options.scrollPaddingStart - this.options.scrollPaddingEnd;
				align = autoEdge === "end" && fits ? "end" : "start";
			}
			if (align === "end" && index === this.options.count - 1) {
				const maxOffset = this.getMaxScrollOffset();
				const { lanes, paddingEnd, scrollMargin, scrollPaddingStart, scrollPaddingEnd } = this.options;
				const ownEnd = item.end + scrollPaddingEnd - size;
				let toOffset2 = maxOffset - paddingEnd + scrollPaddingEnd;
				if (lanes > 1 && Math.min(toOffset2, maxOffset) + scrollPaddingStart > item.start) {
					const tallestEnd = this._getLayoutTotalSize() + scrollMargin - paddingEnd;
					toOffset2 = Math.max(toOffset2 - (tallestEnd - item.end), ownEnd);
				}
				toOffset2 = Math.min(toOffset2, maxOffset);
				if (toOffset2 + scrollPaddingStart >= item.end) toOffset2 = ownEnd;
				return [Math.max(Math.min(toOffset2, maxOffset), 0), align];
			}
			const toOffset = align === "end" ? item.end + this.options.scrollPaddingEnd : item.start - this.options.scrollPaddingStart;
			return [this.getOffsetForAlignment(toOffset, align, item.size), align];
		}
		_startScroll(target, offset, behavior, kind, onSettled) {
			if (this._wheelTimer !== null && this.targetWindow) {
				this.targetWindow.clearTimeout(this._wheelTimer);
				this._wheelTimer = null;
				this.scrollState = null;
				this._flushHoldIfReady(true);
			}
			this.pendingScrollAnchor = null;
			this._clampedAdjustment = null;
			const tail = this._iosGesture.tail();
			if (kind === "absolute" && tail !== null) {
				if (tail === "fling" && momentumOverridesWrites()) {
					this._stopMomentum(() => {
						const state = this.scrollState;
						if ((state == null ? void 0 : state.phase) !== "queued" || this._iosGesture.tail() !== "fling" || this._reportedOverscroll) return;
						this._iosGesture.end();
						this._flushHoldIfReady(true);
						this._writeAwaitingCommand();
					});
					this.scrollState = {
						...target,
						startedAt: this.now(),
						lastTargetOffset: offset,
						stableFrames: 0,
						phase: "queued",
						behavior,
						samples: [],
						onSettled
					};
					this.scheduleScrollReconcile();
					return;
				}
				this._iosGesture.end();
			}
			if (offset < this._holdOffset && this._canWriteScroll()) {
				this.scrollState = null;
				this._flushHoldIfReady(true);
				this._clampedAdjustment = null;
				offset = Math.min(offset, Math.max(this.getMaxScrollOffset(), 0));
			}
			this.scrollState = {
				...target,
				startedAt: this.now(),
				lastTargetOffset: offset,
				stableFrames: 0,
				behavior,
				phase: initialScrollPhase(behavior, target.index != null && approxEqual(offset, this.getScrollOffset())),
				onSettled
			};
			this._scrollToOffset(offset, { behavior });
			this.scheduleScrollReconcile();
		}
	};
	var findNearestBinarySearch = (low, high, getCurrentValue, value) => {
		while (low <= high) {
			const middle = (low + high) / 2 | 0;
			const currentValue = getCurrentValue(middle);
			if (currentValue < value) low = middle + 1;
			else if (currentValue > value) high = middle - 1;
			else return middle;
		}
		if (low > 0) return low - 1;
		else return 0;
	};
	function findNearestBinarySearchFlat(flat, high, value) {
		let low = 0;
		while (low <= high) {
			const middle = (low + high) / 2 | 0;
			const currentValue = flat[middle * 2];
			if (currentValue < value) low = middle + 1;
			else if (currentValue > value) high = middle - 1;
			else return middle;
		}
		return low > 0 ? low - 1 : 0;
	}
	function calculateRangeImpl(measurements, outerSize, scrollOffset, lanes, flat, laneLastIndex) {
		const lastIndex = measurements.length - 1;
		if (measurements.length <= lanes) return {
			startIndex: 0,
			endIndex: lastIndex
		};
		if (lanes === 1 && flat !== null) {
			const startIndex2 = findNearestBinarySearchFlat(flat, lastIndex, scrollOffset);
			let endIndex2 = startIndex2;
			const limit = scrollOffset + outerSize;
			while (endIndex2 < lastIndex && flat[endIndex2 * 2] + flat[endIndex2 * 2 + 1] < limit) endIndex2++;
			return {
				startIndex: startIndex2,
				endIndex: endIndex2
			};
		}
		const getStart = (index) => measurements[index].start;
		let startIndex = findNearestBinarySearch(0, lastIndex, getStart, scrollOffset);
		let endIndex = startIndex;
		if (lanes === 1) while (endIndex < lastIndex && measurements[endIndex].end < scrollOffset + outerSize) endIndex++;
		else if (lanes > 1) {
			const endPerLane = Array(lanes).fill(0);
			while (endIndex < lastIndex && endPerLane.some((pos, lane) => pos < scrollOffset + outerSize && (laneLastIndex[lane] ?? -1) >= endIndex)) {
				const item = measurements[endIndex];
				endPerLane[item.lane] = item.end;
				endIndex++;
			}
			const startPerLane = Array(lanes).fill(scrollOffset + outerSize);
			while (startIndex >= 0 && startPerLane.some((pos) => pos >= scrollOffset)) {
				const item = measurements[startIndex];
				startPerLane[item.lane] = item.start;
				startIndex--;
			}
			startIndex = Math.max(0, startIndex - startIndex % lanes);
			endIndex = Math.min(lastIndex, endIndex + (lanes - 1 - endIndex % lanes));
		}
		return {
			startIndex,
			endIndex
		};
	}
	var t$3 = globalThis;
	var e$5 = t$3.ShadowRoot && (void 0 === t$3.ShadyCSS || t$3.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
	var s$3 = Symbol();
	var o$3 = new WeakMap();
	var n$3 = class {
		constructor(t, e, o) {
			if (this._$cssResult$ = !0, o !== s$3) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
			this.cssText = t, this.t = e;
		}
		get styleSheet() {
			let t = this.o;
			const s = this.t;
			if (e$5 && void 0 === t) {
				const e = void 0 !== s && 1 === s.length;
				e && (t = o$3.get(s)), void 0 === t && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), e && o$3.set(s, t));
			}
			return t;
		}
		toString() {
			return this.cssText;
		}
	};
	var r$3 = (t) => new n$3("string" == typeof t ? t : t + "", void 0, s$3);
	var S$1 = (s, o) => {
		if (e$5) s.adoptedStyleSheets = o.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
		else for (const e of o) {
			const o = document.createElement("style"), n = t$3.litNonce;
			void 0 !== n && o.setAttribute("nonce", n), o.textContent = e.cssText, s.appendChild(o);
		}
	};
	var c$4 = e$5 ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((t) => {
		let e = "";
		for (const s of t.cssRules) e += s.cssText;
		return r$3(e);
	})(t) : t;
	var { is: i$5, defineProperty: e$4, getOwnPropertyDescriptor: h$2, getOwnPropertyNames: r$2, getOwnPropertySymbols: o$2, getPrototypeOf: n$2 } = Object, a$1 = globalThis, c$3 = a$1.trustedTypes, l$2 = c$3 ? c$3.emptyScript : "", p$2 = a$1.reactiveElementPolyfillSupport, d$2 = (t, s) => t, u$3 = {
		toAttribute(t, s) {
			switch (s) {
				case Boolean:
					t = t ? l$2 : null;
					break;
				case Object:
				case Array: t = null == t ? t : JSON.stringify(t);
			}
			return t;
		},
		fromAttribute(t, s) {
			let i = t;
			switch (s) {
				case Boolean:
					i = null !== t;
					break;
				case Number:
					i = null === t ? null : Number(t);
					break;
				case Object:
				case Array: try {
					i = JSON.parse(t);
				} catch (t) {
					i = null;
				}
			}
			return i;
		}
	}, f$2 = (t, s) => !i$5(t, s), b$1 = {
		attribute: !0,
		type: String,
		converter: u$3,
		reflect: !1,
		useDefault: !1,
		hasChanged: f$2
	};
	Symbol.metadata ??= Symbol("metadata"), a$1.litPropertyMetadata ??= new WeakMap();
	var y$1 = class extends HTMLElement {
		static addInitializer(t) {
			this._$Ei(), (this.l ??= []).push(t);
		}
		static get observedAttributes() {
			return this.finalize(), this._$Eh && [...this._$Eh.keys()];
		}
		static createProperty(t, s = b$1) {
			if (s.state && (s.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((s = Object.create(s)).wrapped = !0), this.elementProperties.set(t, s), !s.noAccessor) {
				const i = Symbol(), h = this.getPropertyDescriptor(t, i, s);
				void 0 !== h && e$4(this.prototype, t, h);
			}
		}
		static getPropertyDescriptor(t, s, i) {
			const { get: e, set: r } = h$2(this.prototype, t) ?? {
				get() {
					return this[s];
				},
				set(t) {
					this[s] = t;
				}
			};
			return {
				get: e,
				set(s) {
					const h = e?.call(this);
					r?.call(this, s), this.requestUpdate(t, h, i);
				},
				configurable: !0,
				enumerable: !0
			};
		}
		static getPropertyOptions(t) {
			return this.elementProperties.get(t) ?? b$1;
		}
		static _$Ei() {
			if (this.hasOwnProperty(d$2("elementProperties"))) return;
			const t = n$2(this);
			t.finalize(), void 0 !== t.l && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
		}
		static finalize() {
			if (this.hasOwnProperty(d$2("finalized"))) return;
			if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(d$2("properties"))) {
				const t = this.properties, s = [...r$2(t), ...o$2(t)];
				for (const i of s) this.createProperty(i, t[i]);
			}
			const t = this[Symbol.metadata];
			if (null !== t) {
				const s = litPropertyMetadata.get(t);
				if (void 0 !== s) for (const [t, i] of s) this.elementProperties.set(t, i);
			}
			this._$Eh = new Map();
			for (const [t, s] of this.elementProperties) {
				const i = this._$Eu(t, s);
				void 0 !== i && this._$Eh.set(i, t);
			}
			this.elementStyles = this.finalizeStyles(this.styles);
		}
		static finalizeStyles(s) {
			const i = [];
			if (Array.isArray(s)) {
				const e = new Set(s.flat(1 / 0).reverse());
				for (const s of e) i.unshift(c$4(s));
			} else void 0 !== s && i.push(c$4(s));
			return i;
		}
		static _$Eu(t, s) {
			const i = s.attribute;
			return !1 === i ? void 0 : "string" == typeof i ? i : "string" == typeof t ? t.toLowerCase() : void 0;
		}
		constructor() {
			super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
		}
		_$Ev() {
			this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t) => t(this));
		}
		addController(t) {
			(this._$EO ??= new Set()).add(t), void 0 !== this.renderRoot && this.isConnected && t.hostConnected?.();
		}
		removeController(t) {
			this._$EO?.delete(t);
		}
		_$E_() {
			const t = new Map(), s = this.constructor.elementProperties;
			for (const i of s.keys()) this.hasOwnProperty(i) && (t.set(i, this[i]), delete this[i]);
			t.size > 0 && (this._$Ep = t);
		}
		createRenderRoot() {
			const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
			return S$1(t, this.constructor.elementStyles), t;
		}
		connectedCallback() {
			this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
		}
		enableUpdating(t) {}
		disconnectedCallback() {
			this._$EO?.forEach((t) => t.hostDisconnected?.());
		}
		attributeChangedCallback(t, s, i) {
			this._$AK(t, i);
		}
		_$ET(t, s) {
			const i = this.constructor.elementProperties.get(t), e = this.constructor._$Eu(t, i);
			if (void 0 !== e && !0 === i.reflect) {
				const h = (void 0 !== i.converter?.toAttribute ? i.converter : u$3).toAttribute(s, i.type);
				this._$Em = t, null == h ? this.removeAttribute(e) : this.setAttribute(e, h), this._$Em = null;
			}
		}
		_$AK(t, s) {
			const i = this.constructor, e = i._$Eh.get(t);
			if (void 0 !== e && this._$Em !== e) {
				const t = i.getPropertyOptions(e), h = "function" == typeof t.converter ? { fromAttribute: t.converter } : void 0 !== t.converter?.fromAttribute ? t.converter : u$3;
				this._$Em = e;
				const r = h.fromAttribute(s, t.type);
				this[e] = r ?? this._$Ej?.get(e) ?? r, this._$Em = null;
			}
		}
		requestUpdate(t, s, i, e = !1, h) {
			if (void 0 !== t) {
				const r = this.constructor;
				if (!1 === e && (h = this[t]), i ??= r.getPropertyOptions(t), !((i.hasChanged ?? f$2)(h, s) || i.useDefault && i.reflect && h === this._$Ej?.get(t) && !this.hasAttribute(r._$Eu(t, i)))) return;
				this.C(t, s, i);
			}
			!1 === this.isUpdatePending && (this._$ES = this._$EP());
		}
		C(t, s, { useDefault: i, reflect: e, wrapped: h }, r) {
			i && !(this._$Ej ??= new Map()).has(t) && (this._$Ej.set(t, r ?? s ?? this[t]), !0 !== h || void 0 !== r) || (this._$AL.has(t) || (this.hasUpdated || i || (s = void 0), this._$AL.set(t, s)), !0 === e && this._$Em !== t && (this._$Eq ??= new Set()).add(t));
		}
		async _$EP() {
			this.isUpdatePending = !0;
			try {
				await this._$ES;
			} catch (t) {
				Promise.reject(t);
			}
			const t = this.scheduleUpdate();
			return null != t && await t, !this.isUpdatePending;
		}
		scheduleUpdate() {
			return this.performUpdate();
		}
		performUpdate() {
			if (!this.isUpdatePending) return;
			if (!this.hasUpdated) {
				if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
					for (const [t, s] of this._$Ep) this[t] = s;
					this._$Ep = void 0;
				}
				const t = this.constructor.elementProperties;
				if (t.size > 0) for (const [s, i] of t) {
					const { wrapped: t } = i, e = this[s];
					!0 !== t || this._$AL.has(s) || void 0 === e || this.C(s, void 0, i, e);
				}
			}
			let t = !1;
			const s = this._$AL;
			try {
				t = this.shouldUpdate(s), t ? (this.willUpdate(s), this._$EO?.forEach((t) => t.hostUpdate?.()), this.update(s)) : this._$EM();
			} catch (s) {
				throw t = !1, this._$EM(), s;
			}
			t && this._$AE(s);
		}
		willUpdate(t) {}
		_$AE(t) {
			this._$EO?.forEach((t) => t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
		}
		_$EM() {
			this._$AL = new Map(), this.isUpdatePending = !1;
		}
		get updateComplete() {
			return this.getUpdateComplete();
		}
		getUpdateComplete() {
			return this._$ES;
		}
		shouldUpdate(t) {
			return !0;
		}
		update(t) {
			this._$Eq &&= this._$Eq.forEach((t) => this._$ET(t, this[t])), this._$EM();
		}
		updated(t) {}
		firstUpdated(t) {}
	};
	y$1.elementStyles = [], y$1.shadowRootOptions = { mode: "open" }, y$1[d$2("elementProperties")] = new Map(), y$1[d$2("finalized")] = new Map(), p$2?.({ ReactiveElement: y$1 }), (a$1.reactiveElementVersions ??= []).push("2.1.2");
	var t$2 = globalThis;
	var i$4 = (t) => t;
	var s$2 = t$2.trustedTypes;
	var e$3 = s$2 ? s$2.createPolicy("lit-html", { createHTML: (t) => t }) : void 0;
	var h$1 = "$lit$";
	var o$1 = `lit$${Math.random().toFixed(9).slice(2)}$`;
	var n$1 = "?" + o$1;
	var r$1 = `<${n$1}>`;
	var l$1 = document;
	var c$2 = () => l$1.createComment("");
	var a = (t) => null === t || "object" != typeof t && "function" != typeof t;
	var u$2 = Array.isArray;
	var d$1 = (t) => u$2(t) || "function" == typeof t?.[Symbol.iterator];
	var f$1 = "[ 	\n\f\r]";
	var v$1 = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
	var _ = /-->/g;
	var m$1 = />/g;
	var p$1 = RegExp(`>|${f$1}(?:([^\\s"'>=/]+)(${f$1}*=${f$1}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g");
	var g = /'/g;
	var $ = /"/g;
	var y = /^(?:script|style|textarea|title)$/i;
	var x = (t) => (i, ...s) => ({
		_$litType$: t,
		strings: i,
		values: s
	});
	var b = x(1);
	var E = Symbol.for("lit-noChange");
	var A = Symbol.for("lit-nothing");
	var C = new WeakMap();
	var P = l$1.createTreeWalker(l$1, 129);
	function V(t, i) {
		if (!u$2(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
		return void 0 !== e$3 ? e$3.createHTML(i) : i;
	}
	var N = (t, i) => {
		const s = t.length - 1, e = [];
		let n, l = 2 === i ? "<svg>" : 3 === i ? "<math>" : "", c = v$1;
		for (let i = 0; i < s; i++) {
			const s = t[i];
			let a, u, d = -1, f = 0;
			for (; f < s.length && (c.lastIndex = f, u = c.exec(s), null !== u);) f = c.lastIndex, c === v$1 ? "!--" === u[1] ? c = _ : void 0 !== u[1] ? c = m$1 : void 0 !== u[2] ? (y.test(u[2]) && (n = RegExp("</" + u[2], "g")), c = p$1) : void 0 !== u[3] && (c = p$1) : c === p$1 ? ">" === u[0] ? (c = n ?? v$1, d = -1) : void 0 === u[1] ? d = -2 : (d = c.lastIndex - u[2].length, a = u[1], c = void 0 === u[3] ? p$1 : "\"" === u[3] ? $ : g) : c === $ || c === g ? c = p$1 : c === _ || c === m$1 ? c = v$1 : (c = p$1, n = void 0);
			const x = c === p$1 && t[i + 1].startsWith("/>") ? " " : "";
			l += c === v$1 ? s + r$1 : d >= 0 ? (e.push(a), s.slice(0, d) + h$1 + s.slice(d) + o$1 + x) : s + o$1 + (-2 === d ? i : x);
		}
		return [V(t, l + (t[s] || "<?>") + (2 === i ? "</svg>" : 3 === i ? "</math>" : "")), e];
	};
	var S = class S {
		constructor({ strings: t, _$litType$: i }, e) {
			let r;
			this.parts = [];
			let l = 0, a = 0;
			const u = t.length - 1, d = this.parts, [f, v] = N(t, i);
			if (this.el = S.createElement(f, e), P.currentNode = this.el.content, 2 === i || 3 === i) {
				const t = this.el.content.firstChild;
				t.replaceWith(...t.childNodes);
			}
			for (; null !== (r = P.nextNode()) && d.length < u;) {
				if (1 === r.nodeType) {
					if (r.hasAttributes()) for (const t of r.getAttributeNames()) if (t.endsWith(h$1)) {
						const i = v[a++], s = r.getAttribute(t).split(o$1), e = /([.?@])?(.*)/.exec(i);
						d.push({
							type: 1,
							index: l,
							name: e[2],
							strings: s,
							ctor: "." === e[1] ? I : "?" === e[1] ? L : "@" === e[1] ? z : H
						}), r.removeAttribute(t);
					} else t.startsWith(o$1) && (d.push({
						type: 6,
						index: l
					}), r.removeAttribute(t));
					if (y.test(r.tagName)) {
						const t = r.textContent.split(o$1), i = t.length - 1;
						if (i > 0) {
							r.textContent = s$2 ? s$2.emptyScript : "";
							for (let s = 0; s < i; s++) r.append(t[s], c$2()), P.nextNode(), d.push({
								type: 2,
								index: ++l
							});
							r.append(t[i], c$2());
						}
					}
				} else if (8 === r.nodeType) if (r.data === n$1) d.push({
					type: 2,
					index: l
				});
				else {
					let t = -1;
					for (; -1 !== (t = r.data.indexOf(o$1, t + 1));) d.push({
						type: 7,
						index: l
					}), t += o$1.length - 1;
				}
				l++;
			}
		}
		static createElement(t, i) {
			const s = l$1.createElement("template");
			return s.innerHTML = t, s;
		}
	};
	function M$1(t, i, s = t, e) {
		if (i === E) return i;
		let h = void 0 !== e ? s._$Co?.[e] : s._$Cl;
		const o = a(i) ? void 0 : i._$litDirective$;
		return h?.constructor !== o && (h?._$AO?.(!1), void 0 === o ? h = void 0 : (h = new o(t), h._$AT(t, s, e)), void 0 !== e ? (s._$Co ??= [])[e] = h : s._$Cl = h), void 0 !== h && (i = M$1(t, h._$AS(t, i.values), h, e)), i;
	}
	var R = class {
		constructor(t, i) {
			this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = i;
		}
		get parentNode() {
			return this._$AM.parentNode;
		}
		get _$AU() {
			return this._$AM._$AU;
		}
		u(t) {
			const { el: { content: i }, parts: s } = this._$AD, e = (t?.creationScope ?? l$1).importNode(i, !0);
			P.currentNode = e;
			let h = P.nextNode(), o = 0, n = 0, r = s[0];
			for (; void 0 !== r;) {
				if (o === r.index) {
					let i;
					2 === r.type ? i = new k(h, h.nextSibling, this, t) : 1 === r.type ? i = new r.ctor(h, r.name, r.strings, this, t) : 6 === r.type && (i = new Z(h, this, t)), this._$AV.push(i), r = s[++n];
				}
				o !== r?.index && (h = P.nextNode(), o++);
			}
			return P.currentNode = l$1, e;
		}
		p(t) {
			let i = 0;
			for (const s of this._$AV) void 0 !== s && (void 0 !== s.strings ? (s._$AI(t, s, i), i += s.strings.length - 2) : s._$AI(t[i])), i++;
		}
	};
	var k = class k {
		get _$AU() {
			return this._$AM?._$AU ?? this._$Cv;
		}
		constructor(t, i, s, e) {
			this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t, this._$AB = i, this._$AM = s, this.options = e, this._$Cv = e?.isConnected ?? !0;
		}
		get parentNode() {
			let t = this._$AA.parentNode;
			const i = this._$AM;
			return void 0 !== i && 11 === t?.nodeType && (t = i.parentNode), t;
		}
		get startNode() {
			return this._$AA;
		}
		get endNode() {
			return this._$AB;
		}
		_$AI(t, i = this) {
			t = M$1(this, t, i), a(t) ? t === A || null == t || "" === t ? (this._$AH !== A && this._$AR(), this._$AH = A) : t !== this._$AH && t !== E && this._(t) : void 0 !== t._$litType$ ? this.$(t) : void 0 !== t.nodeType ? this.T(t) : d$1(t) ? this.k(t) : this._(t);
		}
		O(t) {
			return this._$AA.parentNode.insertBefore(t, this._$AB);
		}
		T(t) {
			this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
		}
		_(t) {
			this._$AH !== A && a(this._$AH) ? this._$AA.nextSibling.data = t : this.T(l$1.createTextNode(t)), this._$AH = t;
		}
		$(t) {
			const { values: i, _$litType$: s } = t, e = "number" == typeof s ? this._$AC(t) : (void 0 === s.el && (s.el = S.createElement(V(s.h, s.h[0]), this.options)), s);
			if (this._$AH?._$AD === e) this._$AH.p(i);
			else {
				const t = new R(e, this), s = t.u(this.options);
				t.p(i), this.T(s), this._$AH = t;
			}
		}
		_$AC(t) {
			let i = C.get(t.strings);
			return void 0 === i && C.set(t.strings, i = new S(t)), i;
		}
		k(t) {
			u$2(this._$AH) || (this._$AH = [], this._$AR());
			const i = this._$AH;
			let s, e = 0;
			for (const h of t) e === i.length ? i.push(s = new k(this.O(c$2()), this.O(c$2()), this, this.options)) : s = i[e], s._$AI(h), e++;
			e < i.length && (this._$AR(s && s._$AB.nextSibling, e), i.length = e);
		}
		_$AR(t = this._$AA.nextSibling, s) {
			for (this._$AP?.(!1, !0, s); t !== this._$AB;) {
				const s = i$4(t).nextSibling;
				i$4(t).remove(), t = s;
			}
		}
		setConnected(t) {
			void 0 === this._$AM && (this._$Cv = t, this._$AP?.(t));
		}
	};
	var H = class {
		get tagName() {
			return this.element.tagName;
		}
		get _$AU() {
			return this._$AM._$AU;
		}
		constructor(t, i, s, e, h) {
			this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t, this.name = i, this._$AM = e, this.options = h, s.length > 2 || "" !== s[0] || "" !== s[1] ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = A;
		}
		_$AI(t, i = this, s, e) {
			const h = this.strings;
			let o = !1;
			if (void 0 === h) t = M$1(this, t, i, 0), o = !a(t) || t !== this._$AH && t !== E, o && (this._$AH = t);
			else {
				const e = t;
				let n, r;
				for (t = h[0], n = 0; n < h.length - 1; n++) r = M$1(this, e[s + n], i, n), r === E && (r = this._$AH[n]), o ||= !a(r) || r !== this._$AH[n], r === A ? t = A : t !== A && (t += (r ?? "") + h[n + 1]), this._$AH[n] = r;
			}
			o && !e && this.j(t);
		}
		j(t) {
			t === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
		}
	};
	var I = class extends H {
		constructor() {
			super(...arguments), this.type = 3;
		}
		j(t) {
			this.element[this.name] = t === A ? void 0 : t;
		}
	};
	var L = class extends H {
		constructor() {
			super(...arguments), this.type = 4;
		}
		j(t) {
			this.element.toggleAttribute(this.name, !!t && t !== A);
		}
	};
	var z = class extends H {
		constructor(t, i, s, e, h) {
			super(t, i, s, e, h), this.type = 5;
		}
		_$AI(t, i = this) {
			if ((t = M$1(this, t, i, 0) ?? A) === E) return;
			const s = this._$AH, e = t === A && s !== A || t.capture !== s.capture || t.once !== s.once || t.passive !== s.passive, h = t !== A && (s === A || e);
			e && this.element.removeEventListener(this.name, this, s), h && this.element.addEventListener(this.name, this, t), this._$AH = t;
		}
		handleEvent(t) {
			"function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
		}
	};
	var Z = class {
		constructor(t, i, s) {
			this.element = t, this.type = 6, this._$AN = void 0, this._$AM = i, this.options = s;
		}
		get _$AU() {
			return this._$AM._$AU;
		}
		_$AI(t) {
			M$1(this, t);
		}
	};
	var j$1 = {
		M: h$1,
		P: o$1,
		A: n$1,
		C: 1,
		L: N,
		R,
		D: d$1,
		V: M$1,
		I: k,
		H,
		N: L,
		U: z,
		B: I,
		F: Z
	};
	var B = t$2.litHtmlPolyfillSupport;
	B?.(S, k), (t$2.litHtmlVersions ??= []).push("3.3.3");
	var D = (t, i, s) => {
		const e = s?.renderBefore ?? i;
		let h = e._$litPart$;
		if (void 0 === h) {
			const t = s?.renderBefore ?? null;
			e._$litPart$ = h = new k(i.insertBefore(c$2(), t), t, void 0, s ?? {});
		}
		return h._$AI(t), h;
	};
	var s$1 = globalThis;
	var i$3 = class extends y$1 {
		constructor() {
			super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
		}
		createRenderRoot() {
			const t = super.createRenderRoot();
			return this.renderOptions.renderBefore ??= t.firstChild, t;
		}
		update(t) {
			const r = this.render();
			this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = D(r, this.renderRoot, this.renderOptions);
		}
		connectedCallback() {
			super.connectedCallback(), this._$Do?.setConnected(!0);
		}
		disconnectedCallback() {
			super.disconnectedCallback(), this._$Do?.setConnected(!1);
		}
		render() {
			return E;
		}
	};
	i$3._$litElement$ = !0, i$3["finalized"] = !0, s$1.litElementHydrateSupport?.({ LitElement: i$3 });
	var o = s$1.litElementPolyfillSupport;
	o?.({ LitElement: i$3 });
	(s$1.litElementVersions ??= []).push("4.2.2");
	var t$1 = {
		ATTRIBUTE: 1,
		CHILD: 2,
		PROPERTY: 3,
		BOOLEAN_ATTRIBUTE: 4,
		EVENT: 5,
		ELEMENT: 6
	};
	var e$2 = (t) => (...e) => ({
		_$litDirective$: t,
		values: e
	});
	var i$2 = class {
		constructor(t) {}
		get _$AU() {
			return this._$AM._$AU;
		}
		_$AT(t, e, i) {
			this._$Ct = t, this._$AM = e, this._$Ci = i;
		}
		_$AS(t, e) {
			return this.update(t, e);
		}
		update(t, e) {
			return this.render(...e);
		}
	};
	var e$1 = {};
	var i$1 = e$2(class extends i$2 {
		constructor() {
			super(...arguments), this.ot = e$1;
		}
		render(r, t) {
			return t();
		}
		update(t, [s, e]) {
			if (Array.isArray(s)) {
				if (Array.isArray(this.ot) && this.ot.length === s.length && s.every((r, t) => r === this.ot[t])) return E;
			} else if (this.ot === s) return E;
			return this.ot = Array.isArray(s) ? Array.from(s) : s, this.render(s, e);
		}
	}), { I: t } = j$1, i = (o) => o, s = () => document.createComment(""), v = (o, n, e) => {
		const l = o._$AA.parentNode, d = void 0 === n ? o._$AB : n._$AA;
		if (void 0 === e) e = new t(l.insertBefore(s(), d), l.insertBefore(s(), d), o, o.options);
		else {
			const t = e._$AB.nextSibling, n = e._$AM, c = n !== o;
			if (c) {
				let t;
				e._$AQ?.(o), e._$AM = o, void 0 !== e._$AP && (t = o._$AU) !== n._$AU && e._$AP(t);
			}
			if (t !== d || c) {
				let o = e._$AA;
				for (; o !== t;) {
					const t = i(o).nextSibling;
					i(l).insertBefore(o, d), o = t;
				}
			}
		}
		return e;
	}, u$1 = (o, t, i = o) => (o._$AI(t, i), o), m = {}, p = (o, t = m) => o._$AH = t, M = (o) => o._$AH, h = (o) => {
		o._$AR(), o._$AA.remove();
	};
	var u = (e, s, t) => {
		const r = new Map();
		for (let l = s; l <= t; l++) r.set(e[l], l);
		return r;
	};
	var c = e$2(class extends i$2 {
		constructor(e) {
			if (super(e), e.type !== t$1.CHILD) throw Error("repeat() can only be used in text expressions");
		}
		dt(e, s, t) {
			let r;
			void 0 === t ? t = s : void 0 !== s && (r = s);
			const l = [], o = [];
			let i = 0;
			for (const s of e) l[i] = r ? r(s, i) : i, o[i] = t(s, i), i++;
			return {
				values: o,
				keys: l
			};
		}
		render(e, s, t) {
			return this.dt(e, s, t).values;
		}
		update(s, [t, r, c]) {
			const d = M(s), { values: p$3, keys: a } = this.dt(t, r, c);
			if (!Array.isArray(d)) return this.ut = a, p$3;
			const h$3 = this.ut ??= [], v$2 = [];
			let m, y, x = 0, j = d.length - 1, k = 0, w = p$3.length - 1;
			for (; x <= j && k <= w;) if (null === d[x]) x++;
			else if (null === d[j]) j--;
			else if (h$3[x] === a[k]) v$2[k] = u$1(d[x], p$3[k]), x++, k++;
			else if (h$3[j] === a[w]) v$2[w] = u$1(d[j], p$3[w]), j--, w--;
			else if (h$3[x] === a[w]) v$2[w] = u$1(d[x], p$3[w]), v(s, v$2[w + 1], d[x]), x++, w--;
			else if (h$3[j] === a[k]) v$2[k] = u$1(d[j], p$3[k]), v(s, d[x], d[j]), j--, k++;
			else if (void 0 === m && (m = u(a, k, w), y = u(h$3, x, j)), m.has(h$3[x])) if (m.has(h$3[j])) {
				const e = y.get(a[k]), t = void 0 !== e ? d[e] : null;
				if (null === t) {
					const e = v(s, d[x]);
					u$1(e, p$3[k]), v$2[k] = e;
				} else v$2[k] = u$1(t, p$3[k]), v(s, d[x], t), d[e] = null;
				k++;
			} else h(d[j]), j--;
			else h(d[x]), x++;
			for (; k <= w;) {
				const e = v(s, v$2[w + 1]);
				u$1(e, p$3[k]), v$2[k++] = e;
			}
			for (; x <= j;) {
				const e = d[x++];
				null !== e && h(e);
			}
			return this.ut = a, p(s, v$2), E;
		}
	});
	function filterTree(index, query) {
		const needle = query.trim().toLowerCase();
		const included = new Set();
		const autoExpanded = new Set();
		const stack = (index.children.get("") || []).map((path) => ({
			path,
			inherited: false
		}));
		while (stack.length) {
			const { path, inherited } = stack.pop();
			const entry = index.entries.get(path);
			const hit = !needle || path.toLowerCase().includes(needle);
			if (hit || inherited) included.add(path);
			if (hit && !inherited) for (const parent of ancestors(path)) {
				included.add(parent);
				autoExpanded.add(parent);
			}
			if (entry.type === "tree") for (const child of index.children.get(path) || []) stack.push({
				path: child,
				inherited: inherited || hit
			});
		}
		return {
			included,
			autoExpanded
		};
	}
	function visiblePaths(index, included, expanded) {
		const result = [];
		const stack = [...index.children.get("") || []].reverse();
		while (stack.length) {
			const path = stack.pop();
			if (included && !included.has(path)) continue;
			result.push(path);
			if (expanded.has(path)) {
				const children = index.children.get(path) || [];
				for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]);
			}
		}
		return result;
	}
	function visibleDescendants(index, included, expanded, parent) {
		const result = [];
		const stack = [...index.children.get(parent) || []].reverse();
		while (stack.length) {
			const path = stack.pop();
			if (included && !included.has(path)) continue;
			result.push(path);
			if (expanded.has(path)) {
				const children = index.children.get(path) || [];
				for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]);
			}
		}
		return result;
	}
	var emptySnapshot = () => ({
		expanded: [],
		scrollTop: 0,
		anchorPath: null,
		anchorOffset: 0
	});
	function setMembership(values, path, present) {
		const index = values.indexOf(path);
		if (present) {
			if (index < 0) values.push(path);
		} else if (index >= 0) values.splice(index, 1);
	}
	var TreeViewModel = class {
		view = {
			browsing: emptySnapshot(),
			search: null
		};
		filtered = null;
		positionEstablished = false;
		currentIndex = {
			entries: new Map(),
			children: new Map(),
			state: "loading",
			pending: 0
		};
		visible = [];
		open = new Set();
		path = "";
		get index() {
			return this.currentIndex;
		}
		get paths() {
			return this.visible;
		}
		get expanded() {
			return this.open;
		}
		get currentPath() {
			return this.path;
		}
		get query() {
			return this.view.search?.query || "";
		}
		get searching() {
			return this.view.search !== null;
		}
		get scrollTop() {
			const state = this.readingState(), anchor = state.anchorPath ? this.visible.indexOf(state.anchorPath) : -1;
			return anchor >= 0 ? anchor * 24 + state.anchorOffset : state.scrollTop;
		}
		setIndex(index, viewportHeight) {
			return measureSync("tree.model.setIndex", index.entries.size, () => {
				this.currentIndex = index;
				if (index.state === "complete") {
					const keep = (values) => values.filter((path) => index.entries.has(path));
					this.view.browsing.expanded = keep(this.view.browsing.expanded);
					if (this.view.search) {
						this.view.search.view.expanded = keep(this.view.search.view.expanded);
						this.view.search.collapsed = keep(this.view.search.collapsed);
					}
				}
				this.rebuild(true);
				if (!this.positionEstablished && !this.view.search && this.path && index.entries.has(this.path)) {
					this.locate(viewportHeight);
					return true;
				}
				return false;
			});
		}
		setCurrentPath(path, reveal = true) {
			this.path = path;
			if (reveal && !this.view.search) {
				this.view.browsing.expanded = [...new Set([...this.view.browsing.expanded, ...ancestors(path)])];
				this.rebuild();
			}
		}
		setQuery(query) {
			if (!query) this.view.search = null;
			else if (this.view.search) this.view.search.query = query;
			else this.view.search = {
				query,
				view: emptySnapshot(),
				collapsed: []
			};
			this.rebuild(true);
		}
		toggle(path) {
			const wasOpen = this.open.has(path), nextOpen = !wasOpen;
			if (this.view.search) {
				setMembership(this.view.search.view.expanded, path, nextOpen);
				setMembership(this.view.search.collapsed, path, !nextOpen);
			} else setMembership(this.view.browsing.expanded, path, nextOpen);
			if (nextOpen) this.open.add(path);
			else this.open.delete(path);
			const index = this.visible.indexOf(path);
			if (index < 0) {
				this.rebuild();
				return;
			}
			if (wasOpen) {
				const prefix = path + "/";
				let end = index + 1;
				while (end < this.visible.length && this.visible[end].startsWith(prefix)) end++;
				this.visible = this.visible.slice(0, index + 1).concat(this.visible.slice(end));
			} else this.visible = this.visible.slice(0, index + 1).concat(visibleDescendants(this.currentIndex, this.filtered?.included || null, this.open, path), this.visible.slice(index + 1));
			countPerformance("tree.model.visibleRows", this.visible.length);
		}
		captureScroll(scrollTop) {
			const current = this.readingState();
			if (current.anchorPath && !this.currentIndex.entries.has(current.anchorPath) && this.currentIndex.state !== "complete") return;
			current.scrollTop = scrollTop;
			current.anchorPath = this.visible[Math.floor(scrollTop / 24)] || null;
			current.anchorOffset = scrollTop % 24;
		}
		locate(viewportHeight) {
			measureSync("tree.model.locate", this.currentIndex.entries.size, () => {
				this.view.search = null;
				this.view.browsing.expanded = [...new Set([...this.view.browsing.expanded, ...ancestors(this.path)])];
				this.rebuild(true);
				const i = this.visible.indexOf(this.path);
				if (i >= 0) {
					const top = Math.max(0, i * 24 - (viewportHeight || 480) / 3);
					this.view.browsing.scrollTop = top;
					this.view.browsing.anchorPath = this.visible[Math.floor(top / 24)] || null;
					this.view.browsing.anchorOffset = top % 24;
				}
				this.positionEstablished = true;
			});
		}
		restore(view) {
			this.view = structuredClone(view);
			this.positionEstablished = true;
			this.rebuild(true);
		}
		snapshot() {
			return structuredClone(this.view);
		}
		reset() {
			this.view = {
				browsing: emptySnapshot(),
				search: null
			};
			this.filtered = null;
			this.visible = [];
			this.open.clear();
			this.path = "";
			this.positionEstablished = false;
		}
		readingState() {
			return this.view.search?.view || this.view.browsing;
		}
		rebuild(recompute = false) {
			measureSync("tree.model.rebuild", this.currentIndex.entries.size, () => {
				const search = this.view.search;
				if (recompute) this.filtered = search ? measureSync("tree.model.filter", this.currentIndex.entries.size, () => filterTree(this.currentIndex, search.query)) : null;
				this.open = new Set(this.view.browsing.expanded);
				if (this.view.search) {
					for (const path of this.filtered?.autoExpanded || []) this.open.add(path);
					for (const path of this.view.search.view.expanded) this.open.add(path);
					for (const path of this.view.search.collapsed) this.open.delete(path);
				}
				this.visible = measureSync("tree.model.visiblePaths", this.currentIndex.entries.size, () => [...visiblePaths(this.currentIndex, this.filtered?.included || null, this.open)]);
				countPerformance("tree.model.visibleRows", this.visible.length);
			});
		}
	};
	function createTreeRenderer(viewport, spacer, rows, callbacks) {
		let current, iconRevision = 0;
		let lastPaths, lastFirst = -1, lastLast = -1;
		const virtualizer = new Virtualizer({
			count: 0,
			getScrollElement: () => viewport,
			estimateSize: () => 24,
			overscan: 8,
			observeElementRect,
			observeElementOffset,
			scrollToFn: elementScroll,
			onChange: () => paint()
		});
		const stop = virtualizer._didMount();
		virtualizer._willUpdate();
		const content = (entry, open, depth, theme) => b`
    <span class="indent-guides" aria-hidden="true" style=${"width:" + (depth - 1) * 12 + "px"}></span>
    <span class="expander" aria-hidden="true">${i$1([entry.type, open], () => entry.type === "tree" ? svgIcon(open ? "down" : "right") : null)}</span>
    ${i$1([
			entry.path,
			entry.type,
			entry.mode,
			theme,
			open,
			iconRevision
		], () => fileIcon(entry, theme, open))}
    <span class="file-name">${entry.name}</span>`;
		function renderItem(path, top, state) {
			const entry = state.index.entries.get(path), open = state.expanded.has(path), depth = path.split("/").length;
			const selected = path === state.currentPath, style = "top:" + top + "px;padding-left:" + (8 + (depth - 1) * 12) + "px";
			return entry.type === "tree" ? b`
      <button type="button" class=${"tree-row" + (selected ? " current" : "")} data-path=${path} role="treeitem"
        aria-level=${depth} aria-selected=${String(selected)} aria-expanded=${String(open)} aria-label=${entry.name}
        title=${path} style=${style} @click=${() => callbacks.toggle(path)}>${content(entry, open, depth, state.iconTheme)}</button>` : b`
      <a class=${"tree-row" + (selected ? " current" : "")} data-path=${path} role="treeitem" aria-level=${depth}
        aria-selected=${String(selected)} aria-label=${entry.type === "commit" ? t$4("{name} (submodule; open parent directory on GitHub)", { name: entry.name }) : entry.name}
        title=${path} style=${style} href=${state.context ? entry.type === "commit" ? parentDirectoryUrl(state.context, path) : fileUrl(state.context, path) : "#"}
        @click=${(event) => {
				callbacks.capture();
				if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
				event.preventDefault();
				callbacks.navigate(path, event.currentTarget.href);
			}}>${content(entry, open, depth, state.iconTheme)}</a>`;
		}
		function paint() {
			const state = current;
			if (!state) return;
			measureSync("tree.dom.render", state.paths.length, () => {
				virtualizer.setOptions({
					...virtualizer.options,
					count: state.paths.length
				});
				virtualizer.scrollOffset = viewport.scrollTop;
				const items = virtualizer.getVirtualItems(), origin = items[0]?.start || 0;
				const first = items[0]?.index ?? -1, last = items[items.length - 1]?.index ?? -1;
				spacer.style.height = virtualizer.getTotalSize() + "px";
				rows.style.transform = "translateY(" + origin + "px)";
				rows.style.height = items.length ? items[items.length - 1].end - origin + "px" : "0px";
				countPerformance("tree.dom.rows", items.length);
				D(c(items, (item) => state.paths[item.index], (item) => renderItem(state.paths[item.index], item.start - origin, state)), rows);
				if (lastPaths !== state.paths || first !== lastFirst || last !== lastLast) {
					lastPaths = state.paths;
					lastFirst = first;
					lastLast = last;
					callbacks.visible(first < 0 ? [] : state.paths.slice(first, last + 1));
				}
			});
		}
		return {
			render(state) {
				current = state;
				paint();
			},
			repaintIcons(state) {
				current = state;
				iconRevision++;
				paint();
			},
			destroy() {
				current = void 0;
				stop();
				D(null, rows);
			}
		};
	}
	var style_default = ":host{--bg:var(--bgColor-default,var(--color-canvas-default,#fff));--input:var(--bgColor-default,var(--color-canvas-default,#fff));--fg:var(--fgColor-default,var(--color-fg-default,#1f2328));--muted:var(--fgColor-muted,var(--color-fg-muted,#59636e));--border:var(--borderColor-default,var(--color-border-default,#d1d9e0));--accent:var(--fgColor-accent,var(--color-accent-fg,#0969da));--hover:var(--control-transparent-bgColor-hover,var(--color-neutral-muted,#818b981a));--selection:var(--control-transparent-bgColor-selected,var(--bgColor-neutral-muted,#818b9826));--folder:var(--treeViewItem-leadingVisual-iconColor-rest,var(--color-accent-fg,#54aeff));--guide:var(--borderColor-muted,var(--color-border-muted,#d1d9e0b3));--checked:var(--control-checked-bgColor-rest,var(--color-accent-emphasis,#0969da));--on-accent:var(--control-checked-fgColor-rest,var(--color-fg-on-emphasis,#fff));--button-bg:var(--button-default-bgColor-rest,var(--control-bgColor-rest,#f6f8fa));--button-hover:var(--button-default-bgColor-hover,var(--control-bgColor-hover,#eff2f5));--mono:\"SFMono-Regular\",Consolas,\"Liberation Mono\",monospace;color:var(--fg);--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light;font:13px/1.5 -apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif}:host([data-theme=dark]){--bg:var(--bgColor-default,var(--color-canvas-default,#0d1117));--input:var(--bgColor-default,var(--color-canvas-default,#0d1117));--fg:var(--fgColor-default,var(--color-fg-default,#f0f6fc));--muted:var(--fgColor-muted,var(--color-fg-muted,#9198a1));--border:var(--borderColor-default,var(--color-border-default,#3d444d));--accent:var(--fgColor-accent,var(--color-accent-fg,#4493f8));--hover:var(--control-transparent-bgColor-hover,var(--color-neutral-muted,#656c7633));--selection:var(--control-transparent-bgColor-selected,var(--bgColor-neutral-muted,#656c7633));--folder:var(--treeViewItem-leadingVisual-iconColor-rest,var(--color-accent-fg,#54aeff));--guide:var(--borderColor-muted,var(--color-border-muted,#3d444db3));--checked:var(--control-checked-bgColor-rest,var(--color-accent-emphasis,#1f6feb));--button-bg:var(--button-default-bgColor-rest,var(--control-bgColor-rest,#212830));--button-hover:var(--button-default-bgColor-hover,var(--control-bgColor-hover,#262c36));--lightningcss-light: ;--lightningcss-dark:initial;color-scheme:dark}*{box-sizing:border-box}[hidden]{display:none!important}button,input,select{font:inherit;color:inherit}button{cursor:pointer;background:0 0;border:0}button:disabled{cursor:not-allowed;opacity:.5}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,.resize:focus-visible,.viewport:focus-visible{outline:1px solid var(--accent);outline-offset:-1px}svg{pointer-events:none;flex-shrink:0;width:16px;height:16px}button:hover{background:var(--hover)}.shell{background:var(--bg);border-right:1px solid var(--border);width:100%;height:100%;display:flex}:host([data-side=right]) .shell{border-right:0;border-left:1px solid var(--border);justify-content:flex-end}.panel{flex-direction:column;flex:1;min-width:0;height:100%;display:flex}:host([data-side=right]) .collapse svg{transform:rotate(180deg)}.header{flex-shrink:0}.repository-row,.ref-row{border-bottom:1px solid var(--border);align-items:center;gap:4px;min-height:30px;padding:2px 6px;display:flex}.icon-button{width:24px;height:24px;color:var(--muted);border-radius:var(--borderRadius-medium,6px);flex-shrink:0;place-items:center;padding:0;display:grid}.icon-button[aria-pressed=true],.search-toggle[aria-expanded=true]{background:var(--selection);color:var(--fg)}.repository-bar{flex:1;align-items:center;gap:4px;min-width:0;font-size:12px;display:flex}.repository-bar a{color:var(--accent);text-decoration:none}.repository-bar a:hover{text-decoration:underline}.owner,.repository{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}.owner{max-width:40%}.repository{flex:1;font-weight:600}.repository-separator{color:var(--muted)}.ref-icon{width:14px;height:14px;color:var(--muted)}.ref-label{text-overflow:ellipsis;white-space:nowrap;min-width:0;font:11px var(--mono);color:var(--muted);flex:1;overflow:hidden}.search-bar{border:1px solid var(--border);border-radius:var(--borderRadius-medium,6px);background:var(--input);flex-shrink:0;align-items:center;gap:4px;margin:0 6px 6px;padding:0 4px 0 8px;display:flex}.search-bar:focus-within{border-color:var(--accent)}.search-bar input{background:0 0;border:0;outline:none;flex:1;min-width:0;padding:5px 0;font-size:12px}.search-bar input::-webkit-search-cancel-button{display:none}.search-bar input:placeholder-shown+.clear{display:none}.footer{border-top:1px solid var(--border);flex-shrink:0;align-items:center;display:flex}:host([data-side=right]) .footer{flex-direction:row-reverse}.footer .icon-button{margin:0 6px}.footer-info{flex:1;align-items:center;gap:8px;min-width:0;padding:5px 8px;display:flex}.brand{flex-shrink:0;font-size:11px;font-weight:600;line-height:16px}.status{min-width:0;color:var(--muted);white-space:nowrap;text-overflow:ellipsis;flex:1;font-size:10px;line-height:16px;overflow:hidden}.resume,.message-token{border:1px solid var(--border);border-radius:var(--borderRadius-medium,6px);background:var(--button-bg);padding:5px 8px;font-size:12px}.resume{color:var(--accent)}.tree-area{flex-direction:column;flex:1;min-height:0;display:flex;position:relative}.tree-message{border-bottom:1px solid var(--border);overflow-wrap:anywhere;flex-direction:column;flex:0 auto;gap:8px;max-height:100%;padding:12px;font-size:12px;line-height:1.5;display:flex;overflow:auto}.tree-area.has-paths .tree-message{max-height:50%}.tree-message-title{font-weight:600}.tree-message p{color:var(--muted);margin:0}.tree-message-actions{flex-wrap:wrap;gap:6px;display:flex}.viewport{overflow-anchor:none;overscroll-behavior:contain;scrollbar-width:thin;contain:strict;flex:1;min-height:0;position:relative;overflow:auto}.tree-loading{color:var(--muted);text-align:center;flex-direction:column;justify-content:center;align-items:center;gap:8px;padding:16px;font-size:12px;display:flex;position:absolute;inset:0}.tree-loading svg{width:20px;height:20px;color:var(--accent);animation:1s linear infinite ogt-spin}@keyframes ogt-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.tree-loading svg{animation:none}}.canvas{pointer-events:none;width:1px}.tree-rows{pointer-events:none;position:absolute;inset:0 0 auto}.tree-rows .tree-row{pointer-events:auto}.tree-row{border-radius:var(--borderRadius-medium,6px);width:100%;height:24px;font:12px var(--mono);color:var(--fg);text-align:left;background:0 0;border:0;align-items:center;gap:4px;padding-right:8px;text-decoration:none;display:flex;position:absolute;left:0}.tree-row:hover{background:var(--hover);text-decoration:none}.tree-row.current{background:var(--selection);color:var(--fg)}.indent-guides{background:repeating-linear-gradient(to right,var(--guide) 0 1px,transparent 1px 12px);pointer-events:none;position:absolute;top:0;bottom:0;left:14px}.expander{flex-shrink:0;place-items:center;width:12px;display:grid}.expander svg{width:12px;height:12px}.file-icon{width:14px;height:14px;color:var(--muted)}.folder-icon{color:var(--folder)}.file-icon .file-icon-light{display:none}:host([data-theme=light]) .file-icon .file-icon-light{display:block}:host([data-theme=light]) .file-icon .file-icon-normal{display:none}.file-name{white-space:nowrap;text-overflow:ellipsis;position:relative;overflow:hidden}.tree-row[aria-expanded] .file-name{font-weight:500}.no-results{color:var(--muted);flex:1;padding:16px 10px;font-size:12px}.settings{flex:1;min-height:0;padding:0 10px 16px;font-size:12px;overflow:auto}.settings h2{margin:22px 0 10px;font-size:12px;font-weight:600}.option{border-bottom:1px solid var(--border);justify-content:space-between;align-items:center;gap:8px;margin:16px 0;padding-bottom:16px;display:flex}.shortcut-help{color:var(--muted);margin-top:4px;font-size:11px;line-height:1.5;display:block}.option input{appearance:none;border:1px solid var(--muted);background:var(--input);cursor:pointer;border-radius:9px;flex-shrink:0;width:28px;height:16px;margin:0;position:relative}.option input:before{content:\"\";background:var(--muted);border-radius:50%;width:10px;height:10px;position:absolute;top:2px;left:2px}.option input:checked{background:var(--checked);border-color:var(--checked)}.option input:checked:before{background:var(--on-accent);transform:translate(12px)}.language-option{gap:7px;margin:8px 0 16px;display:grid}.language-option select{border:1px solid var(--border);border-radius:var(--borderRadius-medium,6px);background:var(--input);width:100%;min-width:0;padding:5px 7px}.settings button{border:1px solid var(--border);border-radius:var(--borderRadius-medium,6px);background:var(--button-bg);margin:6px 0;padding:6px 8px}.settings button:hover{background:var(--button-hover)}.identity{color:var(--muted);overflow-wrap:anywhere;margin:8px 0}.connection-status{overflow-wrap:anywhere;color:var(--muted)}.connection-status:empty{display:none}.rail{writing-mode:vertical-rl;width:24px;height:100%;color:var(--muted);text-align:start;padding:12px 4px;font-size:11px;display:none}.collapsed .panel,.collapsed .resize{display:none}.collapsed .rail{display:block}.resize{cursor:col-resize;touch-action:none;width:6px;position:absolute;top:0;bottom:0;right:-3px}:host([data-side=right]) .resize{left:-3px;right:auto}.resize:hover,.resize:focus-visible{background:var(--accent);opacity:.5}";
	function element(tag, className = "", text) {
		const node = document.createElement(tag);
		node.className = className;
		if (text !== void 0) node.textContent = text;
		return node;
	}
	function button(text, label, className = "") {
		const node = element("button", className, text);
		node.type = "button";
		node.setAttribute("aria-label", label);
		node.title = label;
		return node;
	}
	function subscribe(listeners, listener) {
		listeners.add(listener);
		return () => listeners.delete(listener);
	}
	function mountSidebar(initialSettings) {
		let settings = { ...initialSettings };
		const translations = createTranslations();
		function text(tag, className, key) {
			return translations.bind(element(tag, className), msg(key));
		}
		function action(text, label, className = "") {
			const node = button("", "", className);
			if (text) translations.bind(node, msg(text));
			translations.bind(node, msg(label), "aria-label");
			translations.bind(node, msg(label), "title");
			return node;
		}
		function iconButton(icon, label, className = "icon-button") {
			const node = action(null, label, className);
			node.append(svgIcon(icon));
			return node;
		}
		const host = element("aside");
		host.id = "opsgittrees";
		translations.bind(host, msg("OpsGitTrees repository navigation"), "aria-label");
		host.lang = getLanguage();
		host.style.cssText = "position:fixed;top:0;bottom:0;z-index:100;";
		const shadow = host.attachShadow({ mode: "open" });
		const style = element("style");
		style.textContent = style_default;
		const shell = element("div", "shell");
		const panel = element("div", "panel");
		const header = element("header", "header");
		const collapse = iconButton("back", "Collapse file navigation", "collapse icon-button");
		const switchSide = button("", "", "icon-button side-toggle");
		const owner = element("a", "owner");
		owner.hidden = true;
		const separator = element("span", "repository-separator", "/");
		separator.hidden = true;
		const repository = element("a", "repository", t$4("Repository"));
		const refLabel = element("div", "ref-label");
		const repositoryBar = element("div", "repository-bar");
		repositoryBar.append(owner, separator, repository);
		const searchBar = element("div", "search-bar");
		searchBar.id = "ogt-search";
		searchBar.hidden = true;
		const search = element("input");
		search.type = "search";
		translations.bind(search, msg("Find a file or path…"), "placeholder");
		translations.bind(search, msg("Find a file or path"), "aria-label");
		search.autocomplete = "off";
		search.spellcheck = false;
		const clear = iconButton("close", "Clear search", "clear icon-button");
		const locate = iconButton("locate", "Locate current file");
		searchBar.append(search, clear);
		const openSearch = iconButton("search", "Find a file or path", "icon-button search-toggle");
		openSearch.setAttribute("aria-controls", searchBar.id);
		openSearch.setAttribute("aria-expanded", "false");
		const settingsIcon = svgIcon("settings"), closeSettingsIcon = svgIcon("close");
		const openSettings = button("", "", "icon-button settings-toggle");
		openSettings.append(settingsIcon);
		const repositoryRow = element("div", "repository-row");
		repositoryRow.append(repositoryBar, openSettings);
		const refRow = element("div", "ref-row");
		refRow.append(svgIcon("branch", "ref-icon"), refLabel, openSearch, locate);
		header.append(repositoryRow, refRow);
		const status = element("div", "status");
		status.setAttribute("role", "status");
		status.setAttribute("aria-live", "polite");
		const footerInfo = element("div", "footer-info");
		footerInfo.append(element("div", "brand", "OpsGitTrees"), status);
		const footer = element("footer", "footer");
		footer.append(collapse, footerInfo, switchSide);
		const resume = action("Continue loading", "Continue directory loading", "resume");
		resume.hidden = true;
		const viewport = element("div", "viewport");
		viewport.setAttribute("role", "tree");
		translations.bind(viewport, msg("Repository files"), "aria-label");
		viewport.tabIndex = 0;
		viewport.style.minHeight = "0";
		const canvas = element("div", "canvas");
		canvas.setAttribute("aria-hidden", "true");
		const rows = element("div", "tree-rows");
		viewport.append(canvas, rows);
		const loading = element("div", "tree-loading");
		loading.setAttribute("aria-hidden", "true");
		loading.append(svgIcon("loading"), text("span", "", "Loading repository index…"));
		const noResults = element("div", "no-results");
		noResults.hidden = true;
		const treeArea = element("div", "tree-area");
		const treeMessage = element("section", "tree-message");
		treeMessage.hidden = true;
		treeMessage.setAttribute("role", "region");
		translations.bind(treeMessage, msg("Directory loading status"), "aria-label");
		const messageTitle = element("strong", "tree-message-title"), messageReason = element("p", "tree-message-reason");
		const retryTime = element("p", "tree-retry-time");
		const authHint = text("p", "tree-auth-hint", "No Token configured: requests use the anonymous API quota. GitHub sign-in does not authorize the script. Wait or configure a read-only Token.");
		const messageToken = action("Manage Token…", "Configure a read-only Token", "message-token");
		const messageActions = element("div", "tree-message-actions");
		messageActions.append(resume, messageToken);
		treeMessage.append(messageTitle, messageReason, retryTime, authHint, messageActions);
		treeArea.append(treeMessage, viewport, loading, noResults);
		const settingsPanel = element("section", "settings");
		settingsPanel.hidden = true;
		const languageLabel = element("label", "language-option");
		languageLabel.append(text("span", "", "Language"));
		const language = element("select");
		translations.bind(language, msg("Interface language"), "aria-label");
		for (const [value, label] of [
			["auto", ""],
			["zh-CN", "简体中文"],
			["en", "English"]
		]) {
			const option = element("option", "", label);
			option.value = value;
			if (value === "auto") translations.bind(option, msg("Follow browser"));
			language.append(option);
		}
		language.value = settings.language;
		languageLabel.append(language);
		settingsPanel.append(languageLabel);
		const iconThemeLabel = element("label", "language-option");
		iconThemeLabel.append(text("span", "", "File icon theme"));
		const iconTheme = element("select");
		translations.bind(iconTheme, msg("File icon theme"), "aria-label");
		for (const [value, label] of [
			["default", "Default icons"],
			["material", "Material Icon Theme"],
			["atom", "Atom Material Icons"]
		]) {
			const option = text("option", "", label);
			option.value = value;
			iconTheme.append(option);
		}
		iconTheme.value = settings.iconTheme;
		iconThemeLabel.append(iconTheme);
		settingsPanel.append(iconThemeLabel);
		const sideLabel = element("label", "language-option");
		sideLabel.append(text("span", "", "Sidebar position"));
		const side = element("select");
		translations.bind(side, msg("Sidebar position"), "aria-label");
		for (const [value, label] of [["left", "Left"], ["right", "Right"]]) {
			const option = text("option", "", label);
			option.value = value;
			side.append(option);
		}
		side.value = settings.side;
		sideLabel.append(side);
		settingsPanel.append(sideLabel);
		const iconThemeStatus = element("p", "icon-theme-status connection-status");
		iconThemeStatus.setAttribute("role", "status");
		settingsPanel.append(iconThemeStatus);
		let iconThemeMessage = "", iconGeneration = 0, destroyed = false;
		const shortcutsLabel = element("label", "option"), shortcuts = element("input");
		shortcuts.type = "checkbox";
		shortcuts.checked = settings.shortcutsEnabled;
		translations.bind(shortcuts, msg("Keyboard shortcuts"), "aria-label");
		translations.bind(shortcuts, msg("Enable Alt+Shift+O / Alt+Shift+F"), "title");
		shortcuts.setAttribute("role", "switch");
		const shortcutHelp = text("span", "shortcut-help", "Alt+Shift+O: expand or collapse the sidebar. Alt+Shift+F: find a file or path.");
		shortcutHelp.id = "ogt-shortcut-help";
		shortcuts.setAttribute("aria-describedby", shortcutHelp.id);
		const shortcutText = element("span");
		shortcutText.append(text("span", "", "Keyboard shortcuts"), shortcutHelp);
		shortcutsLabel.append(shortcutText, shortcuts);
		settingsPanel.append(shortcutsLabel);
		const directoryCache = element("section", "directory-cache");
		const cacheHeading = text("h2", "", "Repository directory cache");
		cacheHeading.id = "ogt-cache-heading";
		directoryCache.setAttribute("aria-labelledby", cacheHeading.id);
		const cacheCount = element("p", "cache-count connection-status");
		cacheCount.setAttribute("role", "status");
		const clearCache = action("Clear directory cache", "Clear directory cache", "clear-directory-cache");
		const cacheHelp = text("p", "connection-status", "All repositories. Keeps the current tree, reading positions, settings, Token and icon themes.");
		const cacheStatus = element("p", "cache-status connection-status");
		cacheStatus.setAttribute("role", "status");
		directoryCache.append(cacheHeading, cacheCount, clearCache, cacheHelp, cacheStatus);
		settingsPanel.append(directoryCache);
		const authHeading = text("h2", "", "GitHub API authentication");
		const identity = element("p", "identity");
		const manageToken = action("Manage Token…", "Open Token configuration dialog");
		const connectionStatus = element("p", "connection-status");
		connectionStatus.setAttribute("role", "status");
		settingsPanel.append(authHeading, identity, manageToken, connectionStatus);
		panel.append(header, searchBar, treeArea, settingsPanel, footer);
		const rail = action("FILES ›", "Open file navigation", "rail");
		const resize = element("div", "resize");
		resize.tabIndex = 0;
		resize.setAttribute("role", "separator");
		translations.bind(resize, msg("Resize file navigation"), "aria-label");
		resize.setAttribute("aria-orientation", "vertical");
		resize.setAttribute("aria-valuemin", "200");
		resize.setAttribute("aria-valuemax", "480");
		shell.append(panel, rail, resize);
		shadow.append(style, shell);
		document.body.append(host);
		let space = reservePageSpace(settings.collapsed ? 24 : settings.width, settings.side);
		const stopTheme = observeTheme((dark) => host.setAttribute("data-theme", dark ? "dark" : "light"));
		const viewListeners = new Set();
		const settingsListeners = new Set();
		const resumeListeners = new Set();
		const manageListeners = new Set();
		const navigateListeners = new Set();
		const visibleListeners = new Set();
		const model = new TreeViewModel();
		let searchOpen = false;
		let context = null, contextKey = "";
		let contextMessage = "", connectionMessage = "";
		let cacheBusy = false, cacheCountMessage = "", cacheStatusMessage = "";
		function renderDirectoryCache() {
			cacheCount.textContent = renderText(cacheCountMessage);
			cacheStatus.textContent = renderText(cacheStatusMessage);
		}
		async function refreshDirectoryCache(clear = false) {
			if (cacheBusy) return;
			cacheBusy = true;
			clearCache.disabled = true;
			cacheCountMessage = msg("Counting cached records…");
			cacheStatusMessage = clear ? msg("Clearing directory cache…") : "";
			renderDirectoryCache();
			if (clear) try {
				await clearDirectoryCache();
				cacheStatusMessage = msg("Directory cache cleared.");
			} catch {
				cacheStatusMessage = msg("Cache cleanup failed. Check manager storage.");
			}
			try {
				cacheCountMessage = msg("{count} cached records", { count: await countDirectoryCache() });
			} catch {
				cacheCountMessage = msg("Could not count directory cache. Check manager storage.");
			}
			cacheBusy = false;
			if (!destroyed) {
				clearCache.disabled = false;
				renderDirectoryCache();
			}
		}
		let auth = {
			id: "anonymous",
			login: null,
			authenticated: false
		};
		function renderAuth() {
			identity.textContent = auth.authenticated ? t$4("Token saved · @{login}", { login: auth.login || "" }) : t$4("No Token configured.");
		}
		function renderStatus() {
			const index = model.index;
			const state = index.state === "complete" ? t$4("Complete") : t$4("Index incomplete — {state}", { state: msg(index.state) });
			status.textContent = contextMessage && index.state === "loading" ? renderText(contextMessage) : index.state === "empty" ? t$4("This repository is empty.") : index.state === "loading" ? t$4("Loading repository index…") : t$4("{count} paths · {state}", {
				count: index.entries.size,
				state
			}) + (index.pending ? " · " + t$4("{count} pending", { count: index.pending }) : "") + (index.reason ? "\n" + renderText(index.reason) : "");
			status.title = status.textContent || "";
			const isLoading = index.state === "loading" && index.entries.size === 0;
			loading.hidden = !isLoading;
			viewport.setAttribute("aria-busy", String(isLoading));
			treeArea.classList.toggle("has-paths", index.entries.size > 0);
			treeMessage.hidden = !(index.state === "paused" || index.state === "failed" || index.state === "partial" && index.reason);
			if (!treeMessage.hidden) {
				messageTitle.textContent = t$4(index.state === "paused" ? "Directory loading paused" : index.state === "failed" ? "Directory loading failed" : "Directory index incomplete");
				messageReason.textContent = index.reason ? renderText(index.reason) : messageTitle.textContent;
				const timedReason = typeof index.reason === "object" && index.reason.values?.time instanceof Date;
				retryTime.hidden = !index.resumeAt || timedReason;
				retryTime.textContent = index.resumeAt ? t$4("Try again after {time}.", { time: new Date(index.resumeAt).toLocaleString(getLanguage()) }) : "";
				const anonymousLimit = index.state === "paused" && !auth.authenticated;
				authHint.hidden = !anonymousLimit;
				messageToken.hidden = !anonymousLimit;
			}
		}
		let scrollFrame = 0, treeFrame = 0;
		let searchTimer, resumeTimer;
		function capture() {
			if (treeFrame || !host.isConnected || settings.collapsed || viewport.hidden || !settingsPanel.hidden) return;
			model.captureScroll(viewport.scrollTop);
		}
		function changed() {
			for (const listener of viewListeners) listener();
		}
		function renderSettingsToggle() {
			const open = !settingsPanel.hidden, label = t$4(open ? "Close navigation settings" : "Open navigation settings");
			openSettings.setAttribute("aria-label", label);
			openSettings.title = label;
			openSettings.setAttribute("aria-pressed", String(open));
			openSettings.replaceChildren(open ? closeSettingsIcon : settingsIcon);
		}
		function renderSearch() {
			searchBar.hidden = !settingsPanel.hidden || !searchOpen;
			openSearch.setAttribute("aria-expanded", String(!searchBar.hidden));
		}
		function setSearchOpen(open) {
			if (searchOpen === open) return;
			capture();
			searchOpen = open;
			renderSearch();
			restorePosition();
			renderWindow();
		}
		function focusSearch() {
			setCollapsed(false);
			showSettings(false);
			setSearchOpen(true);
			search.focus();
		}
		function settingsChanged() {
			for (const listener of settingsListeners) listener({ ...settings });
		}
		function setCollapsed(collapsed) {
			if (settings.collapsed === collapsed) return;
			if (collapsed) capture();
			settings.collapsed = collapsed;
			updateLayout();
			settingsChanged();
		}
		function setSide(next) {
			if (settings.side === next) return;
			capture();
			settings.side = next;
			side.value = next;
			updateLayout(false);
			settingsChanged();
		}
		function renderSideToggle() {
			const target = settings.side === "left" ? "right" : "left";
			const label = t$4(target === "right" ? "Move sidebar to right" : "Move sidebar to left");
			switchSide.setAttribute("aria-label", label);
			switchSide.title = label;
			switchSide.replaceChildren(svgIcon(target === "right" ? "panelRight" : "panelLeft"));
		}
		function updateLayout(render = true) {
			host.style.width = (settings.collapsed ? 24 : settings.width) + "px";
			host.style.left = settings.side === "left" ? "0px" : "";
			host.style.right = settings.side === "right" ? "0px" : "";
			host.dataset.side = settings.side;
			rail.textContent = renderText(msg(settings.side === "right" ? "‹ FILES" : "FILES ›"));
			renderSideToggle();
			shell.classList.toggle("collapsed", settings.collapsed);
			resize.setAttribute("aria-valuenow", String(settings.width));
			space.setWidth(settings.collapsed ? 24 : settings.width);
			space.setSide(settings.side);
			if (render && !settings.collapsed) {
				restorePosition();
				renderWindow();
			}
		}
		const renderState = {
			get index() {
				return model.index;
			},
			get paths() {
				return model.paths;
			},
			get expanded() {
				return model.expanded;
			},
			get context() {
				return context;
			},
			get currentPath() {
				return model.currentPath;
			},
			get iconTheme() {
				return settings.iconTheme;
			}
		};
		const renderer = createTreeRenderer(viewport, canvas, rows, {
			capture,
			toggle,
			navigate(path, href) {
				setCurrentPath(path);
				changed();
				for (const listener of navigateListeners) listener(href);
				relayPageNavigation(href);
			},
			visible(paths) {
				for (const listener of visibleListeners) listener(paths);
			}
		});
		function renderWindow() {
			if (!destroyed && !settings.collapsed) renderer.render(renderState);
		}
		function repaintIcons() {
			if (!destroyed && !settings.collapsed) renderer.repaintIcons(renderState);
		}
		function updateIcons() {
			const theme = settings.iconTheme, generation = ++iconGeneration;
			repaintIcons();
			iconThemeMessage = theme === "default" ? "" : msg("Loading icon theme… Default icons remain available.");
			iconThemeStatus.textContent = renderText(iconThemeMessage);
			if (theme === "default") return;
			loadFileIconTheme(theme).then((ready) => {
				if (destroyed || generation !== iconGeneration) return;
				iconThemeMessage = ready ? "" : msg("Icon theme unavailable. Using default icons. Switch themes or reload to try again.");
				iconThemeStatus.textContent = renderText(iconThemeMessage);
				if (ready) repaintIcons();
			});
		}
		function restorePosition() {
			viewport.scrollTop = model.scrollTop;
		}
		function renderTree() {
			cancelAnimationFrame(treeFrame);
			treeFrame = 0;
			measureSync("sidebar.renderTree", model.paths.length, () => {
				const index = model.index;
				canvas.style.height = model.paths.length * 24 + "px";
				noResults.textContent = model.paths.length ? "" : model.searching ? index.state === "complete" ? t$4("No matching paths.") : t$4("No loaded paths match. The index is incomplete.") : index.state === "complete" ? t$4("No files in this version.") : "";
				noResults.hidden = !noResults.textContent || !settingsPanel.hidden;
				restorePosition();
				renderWindow();
			});
		}
		function toggle(path) {
			capture();
			model.toggle(path);
			if (!treeFrame) treeFrame = requestAnimationFrame(() => {
				treeFrame = 0;
				renderTree();
				changed();
			});
		}
		function queryChanged() {
			capture();
			model.setQuery(search.value.trim());
			if (model.searching) searchOpen = true;
			renderSearch();
			renderTree();
			changed();
		}
		function setCurrentPath(path) {
			model.setCurrentPath(path);
			if (!model.searching) renderTree();
			else renderWindow();
		}
		function locateCurrent() {
			setCollapsed(false);
			showSettings(false);
			capture();
			clearTimeout(searchTimer);
			model.locate(viewport.clientHeight);
			search.value = "";
			searchOpen = false;
			renderSearch();
			renderTree();
			changed();
		}
		function setIndex(next) {
			measureSync("sidebar.setIndex", next.entries.size, () => {
				const positioned = model.setIndex(next, viewport.clientHeight);
				renderStatus();
				clearTimeout(resumeTimer);
				resume.hidden = !next.canResume;
				resume.disabled = !!next.resumeAt && next.resumeAt > Date.now();
				if (resume.disabled && next.resumeAt) resumeTimer = setTimeout(() => {
					resume.disabled = false;
				}, Math.min(2147483647, Math.max(0, next.resumeAt - Date.now())));
				if (positioned) {
					clearTimeout(searchTimer);
					search.value = "";
					renderSearch();
				}
				renderTree();
				if (positioned) changed();
			});
		}
		search.addEventListener("input", () => {
			clearTimeout(searchTimer);
			searchTimer = setTimeout(queryChanged, 80);
		});
		clear.addEventListener("click", () => {
			clearTimeout(searchTimer);
			search.value = "";
			queryChanged();
			search.focus();
		});
		search.addEventListener("keydown", (event) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopPropagation();
			clearTimeout(searchTimer);
			if (search.value || model.searching) {
				search.value = "";
				queryChanged();
			} else {
				setSearchOpen(false);
				openSearch.focus();
			}
		});
		openSearch.addEventListener("click", () => {
			if (settingsPanel.hidden && searchOpen && !search.value.trim()) {
				clearTimeout(searchTimer);
				search.value = "";
				if (model.searching) queryChanged();
				setSearchOpen(false);
				openSearch.focus();
			} else focusSearch();
		});
		locate.addEventListener("click", locateCurrent);
		collapse.addEventListener("click", () => setCollapsed(true));
		rail.addEventListener("click", () => setCollapsed(false));
		switchSide.addEventListener("click", () => setSide(settings.side === "left" ? "right" : "left"));
		function showSettings(open) {
			if (open) {
				capture();
				refreshDirectoryCache();
			}
			settingsPanel.hidden = !open;
			treeArea.hidden = open;
			viewport.hidden = open;
			noResults.hidden = open || !noResults.textContent;
			renderSettingsToggle();
			renderSearch();
			if (!open) {
				restorePosition();
				renderWindow();
			}
		}
		openSettings.addEventListener("click", () => showSettings(settingsPanel.hidden !== false));
		clearCache.addEventListener("click", () => {
			refreshDirectoryCache(true);
		});
		shortcuts.addEventListener("change", () => {
			settings.shortcutsEnabled = shortcuts.checked;
			settingsChanged();
		});
		language.addEventListener("change", () => {
			settings.language = language.value;
			settingsChanged();
		});
		iconTheme.addEventListener("change", () => {
			settings.iconTheme = iconTheme.value;
			updateIcons();
			settingsChanged();
		});
		side.addEventListener("change", () => setSide(side.value));
		resume.addEventListener("click", () => {
			for (const listener of resumeListeners) listener();
		});
		const openToken = () => {
			for (const listener of manageListeners) listener();
		};
		manageToken.addEventListener("click", openToken);
		messageToken.addEventListener("click", openToken);
		viewport.addEventListener("scroll", () => {
			if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
				scrollFrame = 0;
				capture();
				changed();
			});
		}, { passive: true });
		let dragging = false, dragStartX = 0, dragStartWidth = settings.width;
		const setWidth = (width) => {
			settings.width = Math.round(Math.max(200, Math.min(480, width)));
			updateLayout(false);
			settingsChanged();
		};
		resize.addEventListener("pointerdown", (event) => {
			if (event.button !== 0) return;
			dragging = true;
			dragStartX = event.clientX;
			dragStartWidth = settings.width;
			resize.setPointerCapture(event.pointerId);
			event.preventDefault();
		});
		resize.addEventListener("pointermove", (event) => {
			if (dragging) setWidth(dragStartWidth + (settings.side === "left" ? event.clientX - dragStartX : dragStartX - event.clientX));
		});
		resize.addEventListener("pointerup", () => {
			dragging = false;
		});
		resize.addEventListener("lostpointercapture", () => {
			dragging = false;
		});
		resize.addEventListener("keydown", (event) => {
			if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
				const delta = event.key === "ArrowRight" ? 20 : -20;
				setWidth(settings.width + (settings.side === "left" ? delta : -delta));
				event.preventDefault();
			}
		});
		const stopLanguage = observeLanguage(() => {
			translations.refresh();
			host.lang = getLanguage();
			if (!repository.hasAttribute("href")) {
				repository.textContent = t$4("Repository");
				repositoryBar.title = t$4("Repository");
			}
			renderSettingsToggle();
			renderSideToggle();
			renderStatus();
			renderAuth();
			renderDirectoryCache();
			connectionStatus.textContent = renderText(connectionMessage);
			iconThemeStatus.textContent = renderText(iconThemeMessage);
			updateLayout(false);
			renderTree();
		});
		renderSettingsToggle();
		renderSideToggle();
		renderAuth();
		renderStatus();
		updateLayout();
		updateIcons();
		return {
			reconnect() {
				if (host.isConnected) return;
				space.destroy();
				document.body.append(host);
				space = reservePageSpace(settings.collapsed ? 24 : settings.width, settings.side);
				restorePosition();
				renderWindow();
			},
			setContext(state) {
				contextMessage = state.kind === "unresolved" ? state.message : "";
				if (state.kind === "code") {
					const key = state.context.owner + "/" + state.context.repo + ":" + state.context.refKind + ":" + state.context.refName;
					if (key !== contextKey) {
						clearTimeout(searchTimer);
						contextKey = key;
						model.reset();
						search.value = "";
						searchOpen = false;
						renderSearch();
					}
					context = state.context;
					model.setCurrentPath(context.path, false);
				} else context = null;
				const repo = state.kind === "code" ? state.context : state.kind === "empty" ? state : null;
				owner.hidden = separator.hidden = !repo;
				owner.textContent = repo?.owner || "";
				repository.textContent = repo?.repo || t$4("Repository");
				if (repo) {
					const ownerPath = "/" + encodeURIComponent(repo.owner);
					owner.href = ownerPath;
					repository.href = ownerPath + "/" + encodeURIComponent(repo.repo);
				} else {
					owner.removeAttribute("href");
					repository.removeAttribute("href");
				}
				repositoryBar.title = repo ? repo.owner + " / " + repo.repo : t$4("Repository");
				refLabel.textContent = state.kind === "code" ? state.context.refName : "";
				refLabel.title = refLabel.textContent;
				renderStatus();
			},
			setSettings(next) {
				const previousSide = settings.side;
				const layoutChanged = settings.collapsed !== next.collapsed || settings.width !== next.width || settings.side !== next.side;
				const iconThemeChanged = settings.iconTheme !== next.iconTheme;
				if (next.collapsed && !settings.collapsed) capture();
				if (next.side !== previousSide && !next.collapsed) capture();
				settings = { ...next };
				shortcuts.checked = settings.shortcutsEnabled;
				language.value = settings.language;
				iconTheme.value = settings.iconTheme;
				side.value = settings.side;
				if (layoutChanged) updateLayout(false);
				if (iconThemeChanged) updateIcons();
			},
			setCollapsed,
			setIndex,
			setCurrentPath,
			focusSearch,
			locateCurrent,
			getView() {
				capture();
				return model.snapshot();
			},
			restoreView(state) {
				model.restore(state);
				search.value = model.query;
				searchOpen = model.searching;
				renderSearch();
				renderTree();
			},
			onViewChange: (listener) => subscribe(viewListeners, listener),
			onSettingsChange: (listener) => subscribe(settingsListeners, listener),
			onResumePreload: (listener) => subscribe(resumeListeners, listener),
			onNavigate: (listener) => subscribe(navigateListeners, listener),
			onManageToken: (listener) => subscribe(manageListeners, listener),
			onVisiblePaths: (listener) => subscribe(visibleListeners, listener),
			setAuth(scope) {
				auth = scope;
				renderAuth();
				renderStatus();
			},
			setConnectionStatus(message) {
				connectionMessage = message;
				connectionStatus.textContent = renderText(message);
			},
			destroy() {
				destroyed = true;
				clearTimeout(searchTimer);
				clearTimeout(resumeTimer);
				cancelAnimationFrame(scrollFrame);
				cancelAnimationFrame(treeFrame);
				renderer.destroy();
				stopTheme();
				stopLanguage();
				space.destroy();
				host.remove();
				viewListeners.clear();
				settingsListeners.clear();
				resumeListeners.clear();
				manageListeners.clear();
				navigateListeners.clear();
				visibleListeners.clear();
			}
		};
	}
	var safeMessage = (error) => error instanceof ApiError ? error.detail : msg("The operation failed. Check the network and userscript manager storage permissions.");
	function mountNavigationProgress() {
		const style = document.createElement("style");
		style.textContent = "#opsgittrees-progress { position:fixed; top:0; left:0; right:0; z-index:2147483647; height:3px; overflow:hidden; pointer-events:none; background:transparent; } #opsgittrees-progress::after { content:\"\"; position:absolute; inset:0 auto 0 0; width:var(--ogt-progress-width,12%); background:var(--fgColor-accent,var(--color-accent-fg,#0969da)); box-shadow:0 0 8px var(--fgColor-accent,var(--color-accent-fg,#0969da)); transition:width 180ms ease-out; } #opsgittrees-progress[data-state=done]::after { width:100%; } @media (prefers-reduced-motion:reduce) { #opsgittrees-progress::after { transition:none; } }";
		const bar = document.createElement("div");
		bar.id = "opsgittrees-progress";
		bar.hidden = true;
		bar.setAttribute("aria-hidden", "true");
		(document.head || document.documentElement).append(style);
		document.body.append(bar);
		let hideTimer;
		return {
			start() {
				clearTimeout(hideTimer);
				bar.hidden = false;
				bar.dataset.state = "loading";
				bar.style.setProperty("--ogt-progress-width", "12%");
			},
			advance() {
				if (bar.hidden) return false;
				bar.style.setProperty("--ogt-progress-width", "72%");
				return true;
			},
			finish() {
				if (bar.hidden) return;
				bar.dataset.state = "done";
				bar.style.setProperty("--ogt-progress-width", "100%");
				clearTimeout(hideTimer);
				hideTimer = setTimeout(() => {
					bar.hidden = true;
					delete bar.dataset.state;
				}, 180);
			},
			destroy() {
				clearTimeout(hideTimer);
				bar.remove();
				style.remove();
			}
		};
	}
	function isSameRepositoryUrl(url, context) {
		if (url.origin !== "https://github.com") return false;
		const [, owner, repo] = url.pathname.split("/");
		if (!owner || !repo) return false;
		try {
			return decodeURIComponent(owner).toLowerCase() === context.owner.toLowerCase() && decodeURIComponent(repo).toLowerCase() === context.repo.toLowerCase();
		} catch {
			return false;
		}
	}
	async function startApplication() {
		recordPerformanceTiming("application.startSinceNavigation", performance.now());
		const initialUrl = location.href, initialPage = readInitialPage(document, new URL(initialUrl));
		let sidebar = null, active = null;
		const settings = await createSettingsController((next) => {
			setLanguage(next.language);
			sidebar?.setSettings(next);
		}, () => notice(msg("Settings could not be saved.")));
		let auth = await readAuthScope();
		let firstPage = await initialPage;
		let generation = 0, lastUrl = "", verifiedUrl = "", stopped = false;
		let resolving = new AbortController();
		let authenticatedClient = null;
		const anonymousClient = createGitHubClient(null);
		const navigationProgress = mountNavigationProgress();
		const memory = new Map();
		const distrusted = new Set();
		const memoryKey = (context, scope) => context.repoId + ":" + context.rootTreeSha + ":" + (context.visibility === "public" ? "public" : scope.id);
		function notice(message) {
			if (sidebar) sidebar.setConnectionStatus(message);
			else _GM.notification({
				title: "OpsGitTrees",
				text: renderText(message),
				timeout: 8e3
			});
		}
		const credentials = createCredentialManager(notice, checkConnection);
		function flushView() {
			active?.saveView();
		}
		function detach(save = true) {
			active?.stop(save);
			active = null;
			sidebar?.destroy();
			sidebar = null;
		}
		function ensureSidebar() {
			if (sidebar) {
				sidebar.reconnect();
				return sidebar;
			}
			const handle = mountSidebar(settings.current);
			sidebar = handle;
			handle.setAuth(auth);
			handle.onViewChange(() => active?.scheduleViewSave());
			handle.onSettingsChange((next) => settings.change(next));
			handle.onResumePreload(() => {
				if (active?.preload) active.resume();
				else navigate(true);
			});
			handle.onVisiblePaths((paths) => active?.prioritize(paths));
			handle.onNavigate((href) => {
				if (href !== location.href) navigationProgress.start();
			});
			handle.onManageToken(credentials.open);
			return handle;
		}
		async function authClient(scope) {
			if (authenticatedClient?.id === scope.id) return authenticatedClient.client;
			const client = await getGitHubClient(scope);
			authenticatedClient = {
				id: scope.id,
				client
			};
			return client;
		}
		function live(ticket) {
			return !stopped && ticket === generation;
		}
		function distrust(repository, repoId, ticket) {
			if (stopped || distrusted.has(repository)) return;
			distrusted.add(repository);
			for (const key of memory.keys()) if (key.startsWith(repoId + ":")) memory.delete(key);
			if (live(ticket) || active && (active.context.owner + "/" + active.context.repo).toLowerCase() === repository) navigate(true);
		}
		async function navigate(force = false) {
			const url = new URL(location.href);
			if (!force && url.href === lastUrl) {
				sidebar?.reconnect();
				return;
			}
			lastUrl = url.href;
			const ticket = ++generation;
			resolving.abort();
			resolving = new AbortController();
			const signal = resolving.signal;
			verifiedUrl = "";
			let page = firstPage && url.href === initialUrl ? firstPage : readPage(document, url);
			firstPage = null;
			if (page.kind === "outside") {
				navigationProgress.finish();
				detach();
				return;
			}
			let handle = ensureSidebar();
			const retainedView = active ? handle.getView() : null;
			if (page.kind === "unresolved") {
				flushView();
				if (!active || !isSameRepositoryUrl(url, active.context)) {
					handle.setContext(page);
					handle.setIndex({
						entries: new Map(),
						children: new Map(),
						state: "loading",
						pending: 0
					});
				}
			}
			try {
				if (page.kind === "unresolved") {
					page = await measureAsync("page.context.resolve", 0, () => resolvePage(document, url, signal));
					if (!live(ticket)) return;
					if (page.kind === "unresolved" || page.kind === "outside") throw new ApiError("invalid", msg("GitHub page context is not recognized. No branch or commit was guessed."));
				}
				verifiedUrl = url.href;
				if (page.kind === "code" && active && (active.preload || active.index) && active.matches(page.context) && !force) {
					active.updatePage(page.context);
					handle.setContext(page);
					if (retainedView) handle.restoreView(retainedView);
					if (active.index) handle.setIndex(active.index);
					handle.setCurrentPath(page.context.path);
					return;
				}
				if (retainedView) handle.restoreView(retainedView);
				detach();
				handle = ensureSidebar();
				handle.setContext(page);
				const scope = await readAuthScope();
				if (!live(ticket)) return;
				auth = scope;
				handle.setAuth(scope);
				const pageOwner = page.kind === "code" ? page.context.owner : page.owner;
				const pageRepo = page.kind === "code" ? page.context.repo : page.repo;
				const client = scope.authenticated ? await authClient(scope) : anonymousClient;
				const repository = (pageOwner + "/" + pageRepo).toLowerCase();
				const hinted = page.kind === "code" && page.publicRepoId && !distrusted.has(repository) ? page.publicRepoId : 0;
				const verification = measureAsync("api.repository.wait", 0, () => client.getRepository(pageOwner, pageRepo, signal));
				if (hinted) verification.then((actual) => {
					if (actual.repoId !== hinted || actual.visibility !== "public") distrust(repository, hinted, ticket);
				}, (error) => {
					if (error instanceof ApiError && error.kind !== "network" && error.kind !== "rate") distrust(repository, hinted, ticket);
				});
				const metadata = hinted ? {
					owner: pageOwner,
					repo: pageRepo,
					repoId: hinted,
					visibility: "public"
				} : await verification;
				if (!live(ticket)) return;
				if (metadata.visibility !== "public" && !scope.authenticated) throw new ApiError("auth", msg("Configure a fine-grained read-only PAT in Settings → API authentication to read this repository."));
				if (page.kind === "empty") {
					handle.setContext(page);
					handle.setIndex({
						entries: new Map(),
						children: new Map(),
						state: "empty",
						pending: 0
					});
					navigationProgress.finish();
					return;
				}
				const pageContext = page.context;
				const commit = {
					...pageContext,
					...metadata
				};
				let rootTreeSha = null;
				let cacheWarning, setCacheWarning;
				if (metadata.visibility === "public") {
					try {
						rootTreeSha = await measureAsync("cache.commit.read", 0, () => readCommitTree(commit, scope));
					} catch (error) {
						if (!live(ticket) || signal.aborted || isAbortError(error)) return;
						cacheWarning = msg("Persistent cache unavailable; index remains usable in memory.");
					}
					if (!live(ticket) || signal.aborted) return;
				}
				const context = rootTreeSha ? {
					...commit,
					rootTreeSha
				} : await measureAsync("api.commit.resolve", 0, () => client.resolveTree(pageContext, metadata, signal));
				if (!live(ticket) || signal.aborted) return;
				if (metadata.visibility !== "public") {
					const checked = await readAuthScope();
					if (!live(ticket) || signal.aborted || checked.id !== scope.id || !checked.authenticated) return;
				}
				if (metadata.visibility === "public" && !rootTreeSha) measureAsync("cache.commit.write", 0, () => writeCommitTree(context, scope)).catch((error) => {
					if (!isAbortError(error)) {
						cacheWarning = msg("Persistent cache unavailable; index remains usable in memory.");
						setCacheWarning?.(cacheWarning);
					}
				});
				const key = memoryKey(context, scope), cached = memory.get(key);
				let current;
				current = new RepositorySession({
					context,
					scope,
					client,
					sidebar: handle,
					cacheWarning,
					isCurrent: () => live(ticket) && active === current,
					canRender: () => verifiedUrl === location.href,
					onComplete(view) {
						memory.delete(key);
						memory.set(key, view);
						while (memory.size > 2) memory.delete(memory.keys().next().value);
					},
					onPrivateFailure() {
						memory.delete(key);
					}
				});
				setCacheWarning = (message) => current.setCacheWarning(message);
				active = current;
				await current.start(cached);
				if (!live(ticket) || active !== current) return;
				if (cached) {
					memory.delete(key);
					memory.set(key, cached);
					while (memory.size > 2) memory.delete(memory.keys().next().value);
				}
			} catch (error) {
				if (!live(ticket) || isAbortError(error)) return;
				active?.stop(false);
				active = null;
				const canResume = error instanceof ApiError && (error.kind === "network" || error.kind === "rate");
				handle.setIndex({
					entries: new Map(),
					children: new Map(),
					state: error instanceof ApiError && error.kind === "rate" ? "paused" : "failed",
					pending: 0,
					reason: safeMessage(error),
					canResume,
					resumeAt: error instanceof ApiError ? error.resumeAt || void 0 : void 0
				});
			}
		}
		async function checkConnection(cancelSignal) {
			const ticket = generation, signal = AbortSignal.any([cancelSignal, resolving.signal]);
			const page = await resolvePage(document, new URL(location.href), signal);
			if (page.kind !== "code" && page.kind !== "empty") throw new ApiError("invalid", msg("Current GitHub context is unresolved. Reload the page and try again."));
			const scope = await readAuthScope();
			const client = scope.authenticated ? await authClient(scope) : anonymousClient;
			if (scope.authenticated) await client.getIdentity(signal);
			const metadata = await client.getRepository(page.kind === "code" ? page.context.owner : page.owner, page.kind === "code" ? page.context.repo : page.repo, signal);
			if (page.kind === "code") {
				const context = await client.resolveTree(page.context, metadata, signal);
				await client.getTree(context, context.rootTreeSha, false, signal);
			}
			if (!live(ticket) || signal.aborted || !isAuthScopeCurrent(scope)) throw new DOMException("Repository check cancelled", "AbortError");
			return msg(page.kind === "empty" ? "Repository metadata access verified. Empty repository: Contents permission was not exercised." : "Repository read access verified.");
		}
		async function authorizationChanged(next) {
			if (next.id === auth.id && next.authenticated === auth.authenticated) return;
			auth = next;
			generation++;
			resolving.abort();
			detach(false);
			authenticatedClient = null;
			for (const key of memory.keys()) if (!key.endsWith(":public")) memory.delete(key);
			await purgePrivateData();
			if (!stopped) await navigate(true);
		}
		const stopAuth = observeAuthScope((scope) => {
			authorizationChanged(scope).catch(() => notice(msg("Authorization changed; private data stopped. Storage cleanup failed.")));
		});
		const menuCommands = [["OpsGitTrees: Manage Token…", credentials.open], ["OpsGitTrees: Open file navigation", () => {
			if (sidebar) sidebar.setCollapsed(false);
			else navigate(true);
		}]];
		let menuIds = [], menuUpdate = Promise.resolve();
		function updateMenus() {
			menuUpdate = menuUpdate.then(async () => {
				for (const id of menuIds) await _GM.unregisterMenuCommand(id);
				menuIds = [];
				if (!stopped) for (const [key, action] of menuCommands) menuIds.push(await _GM.registerMenuCommand(t$4(key), action));
			}).catch(() => {
				if (!stopped) notice(msg("Script menu could not be updated."));
			});
		}
		const stopLanguage = observeLanguage(updateMenus);
		updateMenus();
		const shortcut = (event) => {
			if (!sidebar || !settings.current.shortcutsEnabled || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;
			if (event.composedPath().some((target) => target instanceof HTMLElement && (target.matches("input,textarea,select,[role=\"textbox\"]") || target.isContentEditable))) return;
			if (event.code === "KeyO") {
				sidebar.setCollapsed(!settings.current.collapsed);
				event.preventDefault();
			}
			if (event.code === "KeyF") {
				sidebar.focusSearch();
				event.preventDefault();
			}
		};
		const pageHide = () => {
			credentials.close();
			flushView();
			settings.flush();
		};
		window.addEventListener("keydown", shortcut);
		window.addEventListener("pagehide", pageHide);
		let pageSettleTimer;
		const pageContentChanged = () => {
			if (!navigationProgress.advance()) return;
			clearTimeout(pageSettleTimer);
			pageSettleTimer = setTimeout(() => {
				pageSettleTimer = void 0;
				navigationProgress.finish();
			}, 300);
		};
		const isPageMutation = (record) => {
			if ((record.target instanceof Element ? record.target : null)?.closest("head")) return false;
			return [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element && node.id !== "opsgittrees" && !node.closest("#opsgittrees"));
		};
		const pageContentObserver = new MutationObserver((records) => {
			if (records.some(isPageMutation)) pageContentChanged();
		});
		pageContentObserver.observe(document.documentElement, {
			childList: true,
			subtree: true
		});
		const pageContentEvents = [
			"turbo:render",
			"turbo:load",
			"pjax:end"
		];
		pageContentEvents.forEach((event) => document.addEventListener(event, pageContentChanged));
		const stopPage = observePage(() => {
			navigate();
		});
		await navigate();
		return { stop() {
			stopped = true;
			generation++;
			resolving.abort();
			credentials.close();
			detach();
			clearTimeout(pageSettleTimer);
			pageContentObserver.disconnect();
			pageContentEvents.forEach((event) => document.removeEventListener(event, pageContentChanged));
			navigationProgress.destroy();
			stopPage();
			stopAuth();
			settings.stop();
			stopLanguage();
			updateMenus();
			window.removeEventListener("keydown", shortcut);
			window.removeEventListener("pagehide", pageHide);
		} };
	}
	window.top === window.self ? startApplication().catch(() => {
		_GM.notification({
			title: "OpsGitTrees",
			text: t$4("Could not start. Check userscript manager permissions and storage."),
			timeout: 8e3
		});
		return null;
	}) : Promise.resolve(null);
})();
