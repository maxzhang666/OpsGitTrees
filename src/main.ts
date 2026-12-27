import { GM } from '$';
import { RepositorySession } from './application/repository-session';
import { createSettingsController, type SettingsController } from './application/settings-controller';
import { createCredentialManager } from './credential-window';
import { getGitHubClient, isAbortError as isAbort, isAuthScopeCurrent, observeAuthScope, readAuthScope } from './credentials';
import { ApiError, createGitHubClient } from './github';
import { msg, observeLanguage, renderText, setLanguage, t, type MessageKey, type Text } from './i18n';
import { observePage, readInitialPage, readPage, resolvePage } from './page';
import { mountSidebar } from './sidebar';
import { purgePrivateData, readCommitTree, writeCommitTree } from './storage/repository-store';
import { measureAsync, recordPerformanceTiming } from './performance-diagnostics';
import type { AuthScope, CommitContext, GitHubClient, IndexView, PageState, RepoContext, RepositoryMetadata, Settings, SidebarHandle } from './types';

const safeMessage = (error: unknown): Text => error instanceof ApiError ? error.detail : msg('The operation failed. Check the network and userscript manager storage permissions.');
interface NavigationProgress {
  start(): void;
  advance(): boolean;
  finish(): void;
  destroy(): void;
}
function mountNavigationProgress(): NavigationProgress {
  const style = document.createElement('style');
  style.textContent = '#opsgittrees-progress { position:fixed; top:0; left:0; right:0; z-index:2147483647; height:3px; overflow:hidden; pointer-events:none; background:transparent; } #opsgittrees-progress::after { content:""; position:absolute; inset:0 auto 0 0; width:var(--ogt-progress-width,12%); background:var(--fgColor-accent,var(--color-accent-fg,#0969da)); box-shadow:0 0 8px var(--fgColor-accent,var(--color-accent-fg,#0969da)); transition:width 180ms ease-out; } #opsgittrees-progress[data-state=done]::after { width:100%; } @media (prefers-reduced-motion:reduce) { #opsgittrees-progress::after { transition:none; } }';
  const bar = document.createElement('div'); bar.id = 'opsgittrees-progress'; bar.hidden = true; bar.setAttribute('aria-hidden', 'true');
  (document.head || document.documentElement).append(style); document.body.append(bar);
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  return {
    start() { clearTimeout(hideTimer); bar.hidden = false; bar.dataset.state = 'loading'; bar.style.setProperty('--ogt-progress-width', '12%'); },
    advance() { if (bar.hidden) return false; bar.style.setProperty('--ogt-progress-width', '72%'); return true; },
    finish() { if (bar.hidden) return; bar.dataset.state = 'done'; bar.style.setProperty('--ogt-progress-width', '100%'); clearTimeout(hideTimer); hideTimer = setTimeout(() => { bar.hidden = true; delete bar.dataset.state; }, 180); },
    destroy() { clearTimeout(hideTimer); bar.remove(); style.remove(); },
  };
}

function isSameRepositoryUrl(url: URL, context: RepoContext): boolean {
  if (url.origin !== 'https://github.com') return false;
  const [, owner, repo] = url.pathname.split('/');
  if (!owner || !repo) return false;
  try {
    return decodeURIComponent(owner).toLowerCase() === context.owner.toLowerCase() && decodeURIComponent(repo).toLowerCase() === context.repo.toLowerCase();
  } catch { return false; }
}

export const pageNavigation = { reload(): void { location.reload(); } };

export async function startApplication(): Promise<{ stop(): void }> {
  recordPerformanceTiming('application.startSinceNavigation', performance.now());
  const initialUrl = location.href, initialPage = readInitialPage(document, new URL(initialUrl));
  let sidebar: SidebarHandle | null = null, active: RepositorySession | null = null;
  let appliedIconTheme: Settings['iconTheme'] | undefined, settings!: SettingsController;
  function applySettings(next: Settings): void {
    setLanguage(next.language); sidebar?.setSettings(next);
    if (appliedIconTheme === undefined) { appliedIconTheme = next.iconTheme; return; }
    if (next.iconTheme === appliedIconTheme) return;
    appliedIconTheme = next.iconTheme;
    // Loading a theme re-hashes and parses up to 3.3 MB on the main thread; apply it on a fresh page instead.
    void (async () => {
      settings.flush();
      if (await settings.whenSaved()) pageNavigation.reload();
      else sidebar?.setIconThemeStatus(msg('Settings could not be saved.'));
    })();
  }
  settings = await createSettingsController(applySettings, () => notice(msg('Settings could not be saved.')));
  let auth = await readAuthScope();
  let firstPage: PageState | null = await initialPage;
  let generation = 0, lastUrl = '', verifiedUrl = '', stopped = false;
  let resolving = new AbortController();
  let authenticatedClient: { id: string; client: GitHubClient } | null = null;
  const anonymousClient = createGitHubClient(null);
  const navigationProgress = mountNavigationProgress();
  const memory = new Map<string, IndexView>();
  const distrusted = new Set<string>();
  const memoryKey = (context: RepoContext, scope: AuthScope) => context.repoId + ':' + context.rootTreeSha + ':' + (context.visibility === 'public' ? 'public' : scope.id);
  function notice(message: Text) { if (sidebar) sidebar.setConnectionStatus(message); else void GM.notification({ title: 'OpsGitTrees', text: renderText(message), timeout: 8000 }); }
  const credentials = createCredentialManager(notice, checkConnection);
  function flushView(): void { active?.saveView(); }
  function detach(save = true): void { active?.stop(save); active = null; sidebar?.destroy(); sidebar = null; }
  function ensureSidebar(): SidebarHandle {
    if (sidebar) { sidebar.reconnect(); return sidebar; }
    const handle = mountSidebar(settings.current); sidebar = handle; handle.setAuth(auth);
    handle.onSettingsChange(next => settings.change(next));
    handle.onResumePreload(() => { if (active?.preload) active.resume(); else void navigate(true); });
    handle.onVisiblePaths(paths => active?.prioritize(paths));
    handle.onNavigate(href => { if (href !== location.href) navigationProgress.start(); });
    handle.onManageToken(credentials.open);
    return handle;
  }
  async function authClient(scope: AuthScope): Promise<GitHubClient> {
    if (authenticatedClient?.id === scope.id) return authenticatedClient.client;
    const client = await getGitHubClient(scope); authenticatedClient = { id: scope.id, client }; return client;
  }
  function live(ticket: number): boolean { return !stopped && ticket === generation; }
  function distrust(repository: string, repoId: number, ticket: number): void {
    if (stopped || distrusted.has(repository)) return;
    distrusted.add(repository);
    for (const key of memory.keys()) if (key.startsWith(repoId + ':')) memory.delete(key);
    if (live(ticket) || (active && (active.context.owner + '/' + active.context.repo).toLowerCase() === repository)) void navigate(true);
  }
  async function navigate(force = false): Promise<void> {
    const url = new URL(location.href);
    if (!force && url.href === lastUrl) { sidebar?.reconnect(); return; }
    lastUrl = url.href;
    const ticket = ++generation;
    resolving.abort(); resolving = new AbortController(); const signal = resolving.signal;
    verifiedUrl = '';
    let page = firstPage && url.href === initialUrl ? firstPage : readPage(document, url); firstPage = null;
    if (page.kind === 'outside') { navigationProgress.finish(); detach(); return; }
    let handle = ensureSidebar();
    const retainedView = active ? handle.getView() : null;
    if (page.kind === 'unresolved') {
      flushView();
      if (!active || !isSameRepositoryUrl(url, active.context)) {
        handle.setContext(page);
        handle.setIndex({ entries: new Map(), children: new Map(), state: 'loading', pending: 0 });
      }
    }
    try {
      if (page.kind === 'unresolved') {
        page = await measureAsync('page.context.resolve', 0, () => resolvePage(document, url, signal));
        if (!live(ticket)) return;
        if (page.kind === 'unresolved' || page.kind === 'outside') throw new ApiError('invalid', msg('GitHub page context is not recognized. No branch or commit was guessed.'));
      }
      verifiedUrl = url.href;
      if (page.kind === 'code' && active && (active.preload || active.index) && active.matches(page.context) && !force) {
        active.updatePage(page.context);
        handle.setContext(page);
        if (retainedView) handle.restoreView(retainedView);
        if (active.index) handle.setIndex(active.index);
        handle.setCurrentPath(page.context.path);
        return;
      }
      if (retainedView) handle.restoreView(retainedView);
      detach();
      handle = ensureSidebar(); handle.setContext(page);
      const scope = await readAuthScope(); if (!live(ticket)) return;
      auth = scope; handle.setAuth(scope);
      const pageOwner = page.kind === 'code' ? page.context.owner : page.owner;
      const pageRepo = page.kind === 'code' ? page.context.repo : page.repo;
      const client = scope.authenticated ? await authClient(scope) : anonymousClient;
      const repository = (pageOwner + '/' + pageRepo).toLowerCase();
      const hinted = page.kind === 'code' && page.publicRepoId && !distrusted.has(repository) ? page.publicRepoId : 0;
      const verification = measureAsync('api.repository.wait', 0, () => client.getRepository(pageOwner, pageRepo, signal));
      if (hinted) verification.then(actual => { if (actual.repoId !== hinted || actual.visibility !== 'public') distrust(repository, hinted, ticket); }, error => { if (error instanceof ApiError && error.kind !== 'network' && error.kind !== 'rate') distrust(repository, hinted, ticket); });
      const metadata: RepositoryMetadata = hinted ? { owner: pageOwner, repo: pageRepo, repoId: hinted, visibility: 'public' } : await verification;
      if (!live(ticket)) return;
      if (metadata.visibility !== 'public' && !scope.authenticated) throw new ApiError('auth', msg('Sign in with private repository access or configure a read-only PAT in Settings → GitHub API authentication.'));
      if (page.kind === 'empty') { handle.setContext(page); handle.setIndex({ entries: new Map(), children: new Map(), state: 'empty', pending: 0 }); navigationProgress.finish(); return; }
      const pageContext = page.context;
      const commit: CommitContext = { ...pageContext, ...metadata };
      let rootTreeSha: string | null = null;
      let cacheWarning: Text | undefined, setCacheWarning: ((message: Text) => void) | undefined;
      if (metadata.visibility === 'public') {
        try { rootTreeSha = await measureAsync('cache.commit.read', 0, () => readCommitTree(commit, scope)); }
        catch (error) {
          if (!live(ticket) || signal.aborted || isAbort(error)) return;
          cacheWarning = msg('Persistent cache unavailable; index remains usable in memory.');
        }
        if (!live(ticket) || signal.aborted) return;
      }
      const context: RepoContext = rootTreeSha ? { ...commit, rootTreeSha } : await measureAsync('api.commit.resolve', 0, () => client.resolveTree(pageContext, metadata, signal));
      if (!live(ticket) || signal.aborted) return;
      if (metadata.visibility !== 'public') {
        const checked = await readAuthScope();
        if (!live(ticket) || signal.aborted || checked.id !== scope.id || !checked.authenticated) return;
      }
      if (metadata.visibility === 'public' && !rootTreeSha) {
        void measureAsync('cache.commit.write', 0, () => writeCommitTree(context, scope)).catch(error => { if (!isAbort(error)) { cacheWarning = msg('Persistent cache unavailable; index remains usable in memory.'); setCacheWarning?.(cacheWarning); } });
      }
      const key = memoryKey(context, scope), cached = memory.get(key);
      let current!: RepositorySession;
      current = new RepositorySession({
        context, scope, client, sidebar: handle, cacheWarning,
        isCurrent: () => live(ticket) && active === current,
        canRender: () => verifiedUrl === location.href,
        onComplete(view) { memory.delete(key); memory.set(key, view); while (memory.size > 2) memory.delete(memory.keys().next().value!); },
        onPrivateFailure() { memory.delete(key); },
      });
      setCacheWarning = message => current.setCacheWarning(message);
      active = current;
      await current.start(cached);
      if (!live(ticket) || active !== current) return;
      if (cached) { memory.delete(key); memory.set(key, cached); while (memory.size > 2) memory.delete(memory.keys().next().value!); }
    } catch (error) {
      if (!live(ticket) || isAbort(error)) return;
      active?.stop(false); active = null;
      const canResume = error instanceof ApiError && (error.kind === 'network' || error.kind === 'rate');
      handle.setIndex({ entries: new Map(), children: new Map(), state: error instanceof ApiError && error.kind === 'rate' ? 'paused' : 'failed', pending: 0, reason: safeMessage(error), canResume, resumeAt: error instanceof ApiError ? error.resumeAt || undefined : undefined });
    }
  }
  async function checkConnection(cancelSignal: AbortSignal): Promise<Text> {
    const ticket = generation, signal = AbortSignal.any([cancelSignal, resolving.signal]);
    const page = await resolvePage(document, new URL(location.href), signal);
    if (page.kind !== 'code' && page.kind !== 'empty') throw new ApiError('invalid', msg('Current GitHub context is unresolved. Reload the page and try again.'));
    const scope = await readAuthScope(); const client = scope.authenticated ? await authClient(scope) : anonymousClient;
    if (scope.authenticated) await client.getIdentity(signal);
    const metadata = await client.getRepository(page.kind === 'code' ? page.context.owner : page.owner, page.kind === 'code' ? page.context.repo : page.repo, signal);
    if (page.kind === 'code') { const context = await client.resolveTree(page.context, metadata, signal); await client.getTree(context, context.rootTreeSha, false, signal); }
    if (!live(ticket) || signal.aborted || !isAuthScopeCurrent(scope)) throw new DOMException('Repository check cancelled', 'AbortError');
    return msg(page.kind === 'empty' ? 'Repository metadata access verified. Empty repository: Contents permission was not exercised.' : 'Repository read access verified.');
  }
  async function authorizationChanged(next: AuthScope): Promise<void> {
    if (next.id === auth.id && next.method === auth.method && next.authenticated === auth.authenticated) { auth = next; return; }
    auth = next; generation++; resolving.abort(); detach(false); authenticatedClient = null;
    for (const key of memory.keys()) if (!key.endsWith(':public')) memory.delete(key);
    await purgePrivateData();
    if (!stopped) await navigate(true);
  }
  const stopAuth = observeAuthScope(scope => { void authorizationChanged(scope).catch(() => notice(msg('Authorization changed; private data stopped. Storage cleanup failed.'))); });
  const menuCommands: [MessageKey, () => void][] = [
    ['OpsGitTrees: Manage Token…', credentials.open],
    ['OpsGitTrees: Open file navigation', () => { if (sidebar) sidebar.setCollapsed(false); else void navigate(true); }],
  ];
  let menuIds: (string | number)[] = [], menuUpdate = Promise.resolve();
  function updateMenus(): void {
    menuUpdate = menuUpdate.then(async () => {
      for (const id of menuIds) await GM.unregisterMenuCommand(id);
      menuIds = [];
      if (!stopped) for (const [key, action] of menuCommands) menuIds.push(await GM.registerMenuCommand(t(key), action));
    }).catch(() => { if (!stopped) notice(msg('Script menu could not be updated.')); });
  }
  const stopLanguage = observeLanguage(updateMenus); updateMenus();
  const shortcut = (event: KeyboardEvent) => {
    if (!sidebar || !settings.current.shortcutsEnabled || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.composedPath().some(target => target instanceof HTMLElement && (target.matches('input,textarea,select,[role="textbox"]') || target.isContentEditable))) return;
    if (event.code === 'KeyO') { sidebar.setCollapsed(!settings.current.collapsed); event.preventDefault(); }
    if (event.code === 'KeyF') { sidebar.focusSearch(); event.preventDefault(); }
  };
  const pageHide = () => { credentials.close(); flushView(); settings.flush(); };
  // Reading state is written only when the page is hidden or left: every userscript-manager
  // write rewrites the script's whole value record, which made each toggle and scroll stall.
  const visibilityChange = () => { if (document.visibilityState === 'hidden') flushView(); };
  window.addEventListener('keydown', shortcut); window.addEventListener('pagehide', pageHide);
  document.addEventListener('visibilitychange', visibilityChange);
  let pageSettleTimer: ReturnType<typeof setTimeout> | undefined;
  const pageContentChanged = () => {
    if (!navigationProgress.advance()) return;
    clearTimeout(pageSettleTimer);
    pageSettleTimer = setTimeout(() => { pageSettleTimer = undefined; navigationProgress.finish(); }, 300);
  };
  const isPageMutation = (record: MutationRecord) => {
    const target = record.target instanceof Element ? record.target : null;
    if (target?.closest('head')) return false;
    return [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element && node.id !== 'opsgittrees' && !node.closest('#opsgittrees'));
  };
  const pageContentObserver = new MutationObserver(records => { if (records.some(isPageMutation)) pageContentChanged(); });
  pageContentObserver.observe(document.documentElement, { childList: true, subtree: true });
  const pageContentEvents = ['turbo:render', 'turbo:load', 'pjax:end'];
  pageContentEvents.forEach(event => document.addEventListener(event, pageContentChanged));

  const stopPage = observePage(() => { void navigate(); });
  await navigate();
  return { stop() { stopped = true; generation++; resolving.abort(); credentials.close(); detach(); clearTimeout(pageSettleTimer); pageContentObserver.disconnect(); pageContentEvents.forEach(event => document.removeEventListener(event, pageContentChanged)); navigationProgress.destroy(); stopPage(); stopAuth(); settings.stop(); stopLanguage(); updateMenus(); window.removeEventListener('keydown', shortcut); window.removeEventListener('pagehide', pageHide); document.removeEventListener('visibilitychange', visibilityChange); } };
}

export const application = window.top === window.self ? startApplication().catch(() => { void GM.notification({ title: 'OpsGitTrees', text: t('Could not start. Check userscript manager permissions and storage.'), timeout: 8000 }); return null; }) : Promise.resolve(null);
