import { loadFileIconTheme } from './file-icons';
import { createTranslations, getLanguage, msg, observeLanguage, renderText, t, type MessageKey, type Text } from './i18n';
import { svgIcon, type IconName } from './icons';
import { observeTheme, relayPageNavigation, reservePageSpace } from './page';
import { createTreeRenderer } from './sidebar/tree-renderer';
import { TreeViewModel, rowHeight } from './sidebar/tree-view-model';
import { clearDirectoryCache, countDirectoryCache } from './storage/repository-store';
import css from './style.css?inline';
import type { AuthScope, IndexView, PageContext, PageState, Settings, SidebarHandle, SidebarSide, ViewState } from './types';
import { measureSync } from './performance-diagnostics';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className = className; if (text !== undefined) node.textContent = text; return node;
}
function button(text: string, label: string, className = ''): HTMLButtonElement { const node = element('button', className, text); node.type = 'button'; node.setAttribute('aria-label', label); node.title = label; return node; }
function subscribe<T>(listeners: Set<(value: T) => void>, listener: (value: T) => void): () => void { listeners.add(listener); return () => listeners.delete(listener); }

export function mountSidebar(initialSettings: Settings): SidebarHandle {
  let settings = { ...initialSettings };
  const translations = createTranslations();
  function text<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, key: MessageKey): HTMLElementTagNameMap[K] { return translations.bind(element(tag, className), msg(key)); }
  function action(text: MessageKey | null, label: MessageKey, className = ''): HTMLButtonElement {
    const node = button('', '', className);
    if (text) translations.bind(node, msg(text));
    translations.bind(node, msg(label), 'aria-label'); translations.bind(node, msg(label), 'title'); return node;
  }
  function iconButton(icon: IconName, label: MessageKey, className = 'icon-button'): HTMLButtonElement { const node = action(null, label, className); node.append(svgIcon(icon)); return node; }
  const host = element('aside'); host.id = 'opsgittrees'; translations.bind(host, msg('OpsGitTrees repository navigation'), 'aria-label'); host.lang = getLanguage();
  host.style.cssText = 'position:fixed;top:0;bottom:0;z-index:100;';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = element('style'); style.textContent = css;
  const shell = element('div', 'shell');
  const panel = element('div', 'panel');
  const header = element('header', 'header');
  const collapse = iconButton('back', 'Collapse file navigation', 'collapse icon-button');
  const switchSide = button('', '', 'icon-button side-toggle');
  const owner = element('a', 'owner'); owner.hidden = true;
  const separator = element('span', 'repository-separator', '/'); separator.hidden = true;
  const repository = element('a', 'repository', t('Repository'));
  const refLabel = element('div', 'ref-label');
  const repositoryBar = element('div', 'repository-bar'); repositoryBar.append(owner, separator, repository);
  const searchBar = element('div', 'search-bar'); searchBar.id = 'ogt-search'; searchBar.hidden = true;
  const search = element('input'); search.type = 'search'; translations.bind(search, msg('Find a file or path…'), 'placeholder'); translations.bind(search, msg('Find a file or path'), 'aria-label'); search.autocomplete = 'off'; search.spellcheck = false;
  const clear = iconButton('close', 'Clear search', 'clear icon-button');
  const locate = iconButton('locate', 'Locate current file');
  searchBar.append(search, clear);
  const openSearch = iconButton('search', 'Find a file or path', 'icon-button search-toggle'); openSearch.setAttribute('aria-controls', searchBar.id); openSearch.setAttribute('aria-expanded', 'false');
  const settingsIcon = svgIcon('settings'), closeSettingsIcon = svgIcon('close');
  const openSettings = button('', '', 'icon-button settings-toggle'); openSettings.append(settingsIcon);
  const repositoryRow = element('div', 'repository-row'); repositoryRow.append(repositoryBar, openSettings);
  const refRow = element('div', 'ref-row'); refRow.append(svgIcon('branch', 'ref-icon'), refLabel, openSearch, locate);
  header.append(repositoryRow, refRow);
  const status = element('div', 'status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const footerInfo = element('div', 'footer-info'); footerInfo.append(element('div', 'brand', 'OpsGitTrees'), status);
  const footer = element('footer', 'footer'); footer.append(collapse, footerInfo, switchSide);
  const resume = action('Continue loading', 'Continue directory loading', 'resume'); resume.hidden = true;
  const viewport = element('div', 'viewport'); viewport.setAttribute('role', 'tree'); translations.bind(viewport, msg('Repository files'), 'aria-label'); viewport.tabIndex = 0; viewport.style.minHeight = '0';
  const canvas = element('div', 'canvas'); canvas.setAttribute('aria-hidden', 'true');
  const rows = element('div', 'tree-rows'); viewport.append(canvas, rows);
  const loading = element('div', 'tree-loading'); loading.setAttribute('aria-hidden', 'true'); loading.append(svgIcon('loading'), text('span', '', 'Loading repository index…'));
  const noResults = element('div', 'no-results'); noResults.hidden = true;
  const treeArea = element('div', 'tree-area');
  const treeMessage = element('section', 'tree-message'); treeMessage.hidden = true; treeMessage.setAttribute('role', 'region'); translations.bind(treeMessage, msg('Directory loading status'), 'aria-label');
  const messageTitle = element('strong', 'tree-message-title'), messageReason = element('p', 'tree-message-reason');
  const retryTime = element('p', 'tree-retry-time');
  const authHint = text('p', 'tree-auth-hint', 'Using anonymous quota. Wait, sign in with GitHub or configure a PAT.');
  const messageToken = action('Sign in or configure a PAT', 'Sign in or configure a PAT', 'message-token');
  const messageActions = element('div', 'tree-message-actions'); messageActions.append(resume, messageToken);
  treeMessage.append(messageTitle, messageReason, retryTime, authHint, messageActions); treeArea.append(treeMessage, viewport, loading, noResults);
  const settingsPanel = element('section', 'settings'); settingsPanel.hidden = true;
  const languageLabel = element('label', 'language-option'); languageLabel.append(text('span', '', 'Language'));
  const language = element('select'); translations.bind(language, msg('Interface language'), 'aria-label');
  for (const [value, label] of [['auto', ''], ['zh-CN', '简体中文'], ['en', 'English']]) {
    const option = element('option', '', label); option.value = value!; if (value === 'auto') translations.bind(option, msg('Follow browser')); language.append(option);
  }
  language.value = settings.language; languageLabel.append(language); settingsPanel.append(languageLabel);
  const iconThemeLabel = element('label', 'language-option'); iconThemeLabel.append(text('span', '', 'File icon theme'));
  const iconTheme = element('select'); translations.bind(iconTheme, msg('File icon theme'), 'aria-label');
  for (const [value, label] of [['default', 'Default icons'], ['material', 'Material Icon Theme'], ['atom', 'Atom Material Icons']] as const) {
    const option = text('option', '', label); option.value = value; iconTheme.append(option);
  }
  iconTheme.value = settings.iconTheme; iconThemeLabel.append(iconTheme); settingsPanel.append(iconThemeLabel);
  const sideLabel = element('label', 'language-option'); sideLabel.append(text('span', '', 'Sidebar position'));
  const side = element('select'); translations.bind(side, msg('Sidebar position'), 'aria-label');
  for (const [value, label] of [['left', 'Left'], ['right', 'Right']] as const) { const option = text('option', '', label); option.value = value; side.append(option); }
  side.value = settings.side; sideLabel.append(side); settingsPanel.append(sideLabel);
  const iconThemeStatus = element('p', 'icon-theme-status connection-status'); iconThemeStatus.setAttribute('role', 'status'); settingsPanel.append(iconThemeStatus);
  let iconThemeMessage: Text = '', iconGeneration = 0, destroyed = false;
  function showIconThemeReloading() {
    iconThemeMessage = msg('Switching icon theme… Reloading the page.');
    iconThemeStatus.textContent = renderText(iconThemeMessage);
  }
  const shortcutsLabel = element('label', 'option'), shortcuts = element('input'); shortcuts.type = 'checkbox'; shortcuts.checked = settings.shortcutsEnabled;
  translations.bind(shortcuts, msg('Keyboard shortcuts'), 'aria-label'); translations.bind(shortcuts, msg('Enable Alt+Shift+O / Alt+Shift+F'), 'title'); shortcuts.setAttribute('role', 'switch');
  const shortcutHelp = text('span', 'shortcut-help', 'Alt+Shift+O: expand or collapse the sidebar. Alt+Shift+F: find a file or path.'); shortcutHelp.id = 'ogt-shortcut-help'; shortcuts.setAttribute('aria-describedby', shortcutHelp.id);
  const shortcutText = element('span'); shortcutText.append(text('span', '', 'Keyboard shortcuts'), shortcutHelp);
  shortcutsLabel.append(shortcutText, shortcuts); settingsPanel.append(shortcutsLabel);
  const directoryCache = element('section', 'directory-cache');
  const cacheHeading = text('h2', '', 'Repository directory cache'); cacheHeading.id = 'ogt-cache-heading'; directoryCache.setAttribute('aria-labelledby', cacheHeading.id);
  const cacheCount = element('p', 'cache-count connection-status'); cacheCount.setAttribute('role', 'status');
  const clearCache = action('Clear directory cache', 'Clear directory cache', 'clear-directory-cache');
  const cacheHelp = text('p', 'connection-status', 'All repositories. Keeps the current tree, reading positions, settings, Token and icon themes.');
  const cacheStatus = element('p', 'cache-status connection-status'); cacheStatus.setAttribute('role', 'status');
  directoryCache.append(cacheHeading, cacheCount, clearCache, cacheHelp, cacheStatus); settingsPanel.append(directoryCache);
  const authHeading = text('h2', '', 'GitHub API authentication');
  const identity = element('p', 'identity');
  const manageToken = action('Manage Token…', 'Open Token configuration dialog');
  const connectionStatus = element('p', 'connection-status'); connectionStatus.setAttribute('role', 'status');
  settingsPanel.append(authHeading, identity, manageToken, connectionStatus);
  panel.append(header, searchBar, treeArea, settingsPanel, footer);
  const rail = action('FILES ›', 'Open file navigation', 'rail');
  const resize = element('div', 'resize'); resize.tabIndex = 0; resize.setAttribute('role', 'separator'); translations.bind(resize, msg('Resize file navigation'), 'aria-label'); resize.setAttribute('aria-orientation', 'vertical'); resize.setAttribute('aria-valuemin', '200'); resize.setAttribute('aria-valuemax', '480');
  shell.append(panel, rail, resize); shadow.append(style, shell); document.body.append(host);
  let space = reservePageSpace(settings.collapsed ? 24 : settings.width, settings.side);
  const stopTheme = observeTheme(dark => host.setAttribute('data-theme', dark ? 'dark' : 'light'));
  const viewListeners = new Set<() => void>();
  const settingsListeners = new Set<(value: Settings) => void>();
  const resumeListeners = new Set<(value: void) => void>();
  const manageListeners = new Set<(value: void) => void>();
  const navigateListeners = new Set<(href: string) => void>();
  const visibleListeners = new Set<(value: readonly string[]) => void>();
  const model = new TreeViewModel();
  let searchOpen = false;
  let context: PageContext | null = null, contextKey = '';
  let contextMessage: Text = '', connectionMessage: Text = '';
  let cacheBusy = false, cacheCountMessage: Text = '', cacheStatusMessage: Text = '';
  function renderDirectoryCache() { cacheCount.textContent = renderText(cacheCountMessage); cacheStatus.textContent = renderText(cacheStatusMessage); }
  async function refreshDirectoryCache(clear = false): Promise<void> {
    if (cacheBusy) return;
    cacheBusy = true; clearCache.disabled = true;
    cacheCountMessage = msg('Counting cached records…'); cacheStatusMessage = clear ? msg('Clearing directory cache…') : ''; renderDirectoryCache();
    if (clear) {
      try { await clearDirectoryCache(); cacheStatusMessage = msg('Directory cache cleared.'); }
      catch { cacheStatusMessage = msg('Cache cleanup failed. Check manager storage.'); }
    }
    try { cacheCountMessage = msg('{count} cached records', { count: await countDirectoryCache() }); }
    catch { cacheCountMessage = msg('Could not count directory cache. Check manager storage.'); }
    cacheBusy = false;
    if (!destroyed) { clearCache.disabled = false; renderDirectoryCache(); }
  }
  let auth: AuthScope = { id: 'anonymous', login: null, authenticated: false };
  function renderAuth() {
    identity.textContent = auth.authenticated ? t('{method} · @{login}', { method: auth.method === 'oauth' ? 'OAuth' : 'PAT', login: auth.login || '' })
      : t(auth.patLogin || auth.oauthLogin ? 'Anonymous · saved credentials inactive' : 'No Token configured.');
  }
  function renderStatus() {
    const index = model.index;
    const state = index.state === 'complete' ? t('Complete') : t('Index incomplete — {state}', { state: msg(index.state) });
    status.textContent = contextMessage && index.state === 'loading' ? renderText(contextMessage) : index.state === 'empty' ? t('This repository is empty.') : index.state === 'loading' ? t('Loading repository index…') : t('{count} paths · {state}', { count: index.entries.size, state }) + (index.pending ? ' · ' + t('{count} pending', { count: index.pending }) : '') + (index.reason ? '\n' + renderText(index.reason) : '');
    status.title = status.textContent || '';
    const isLoading = index.state === 'loading' && index.entries.size === 0;
    loading.hidden = !isLoading; viewport.setAttribute('aria-busy', String(isLoading));
    treeArea.classList.toggle('has-paths', index.entries.size > 0);
    treeMessage.hidden = !(index.state === 'paused' || index.state === 'failed' || (index.state === 'partial' && index.reason));
    if (!treeMessage.hidden) {
      messageTitle.textContent = t(index.state === 'paused' ? 'Directory loading paused' : index.state === 'failed' ? 'Directory loading failed' : 'Directory index incomplete');
      messageReason.textContent = index.reason ? renderText(index.reason) : messageTitle.textContent;
      const timedReason = typeof index.reason === 'object' && index.reason.values?.time instanceof Date;
      retryTime.hidden = !index.resumeAt || timedReason;
      retryTime.textContent = index.resumeAt ? t('Try again after {time}.', { time: new Date(index.resumeAt).toLocaleString(getLanguage()) }) : '';
      const anonymousLimit = index.state === 'paused' && !auth.authenticated;
      authHint.hidden = !anonymousLimit; messageToken.hidden = !anonymousLimit;
    }
  }
  let scrollFrame = 0, treeFrame = 0, programmaticScrollTop: number | null = null;
  let searchTimer: ReturnType<typeof setTimeout> | undefined, resumeTimer: ReturnType<typeof setTimeout> | undefined;
  function capture() { if (treeFrame || !host.isConnected || settings.collapsed || viewport.hidden || !settingsPanel.hidden) return; model.captureScroll(viewport.scrollTop); }
  function changed() { for (const listener of viewListeners) listener(); }
  function renderSettingsToggle() {
    const open = !settingsPanel.hidden, label = t(open ? 'Close navigation settings' : 'Open navigation settings');
    openSettings.setAttribute('aria-label', label); openSettings.title = label; openSettings.setAttribute('aria-pressed', String(open));
    openSettings.replaceChildren(open ? closeSettingsIcon : settingsIcon);
  }
  function renderSearch() { searchBar.hidden = !settingsPanel.hidden || !searchOpen; openSearch.setAttribute('aria-expanded', String(!searchBar.hidden)); }
  function setSearchOpen(open: boolean) { if (searchOpen === open) return; capture(); searchOpen = open; renderSearch(); restorePosition(); renderWindow(); }
  function focusSearch() { setCollapsed(false); showSettings(false); setSearchOpen(true); search.focus(); }
  function settingsChanged() { for (const listener of settingsListeners) listener({ ...settings }); }
  function setCollapsed(collapsed: boolean) { if (settings.collapsed === collapsed) return; if (collapsed) capture(); settings.collapsed = collapsed; updateLayout(); settingsChanged(); }
  function setSide(next: SidebarSide) { if (settings.side === next) return; capture(); settings.side = next; side.value = next; updateLayout(false); settingsChanged(); }
  function renderSideToggle() {
    const target = settings.side === 'left' ? 'right' : 'left';
    const label = t(target === 'right' ? 'Move sidebar to right' : 'Move sidebar to left');
    switchSide.setAttribute('aria-label', label); switchSide.title = label;
    switchSide.replaceChildren(svgIcon(target === 'right' ? 'panelRight' : 'panelLeft'));
  }
  function updateLayout(render = true) {
    host.style.width = (settings.collapsed ? 24 : settings.width) + 'px';
    host.style.left = settings.side === 'left' ? '0px' : '';
    host.style.right = settings.side === 'right' ? '0px' : '';
    host.dataset.side = settings.side;
    rail.textContent = renderText(msg(settings.side === 'right' ? '‹ FILES' : 'FILES ›'));
    renderSideToggle();
    shell.classList.toggle('collapsed', settings.collapsed); resize.setAttribute('aria-valuenow', String(settings.width));
    space.setWidth(settings.collapsed ? 24 : settings.width); space.setSide(settings.side);
    if (render && !settings.collapsed) { restorePosition(); renderWindow(); }
  }
  const renderState = {
    get index() { return model.index; },
    get paths() { return model.paths; },
    get expanded() { return model.expanded; },
    get context() { return context; },
    get currentPath() { return model.currentPath; },
    get iconTheme() { return settings.iconTheme; },
  };
  const renderer = createTreeRenderer(viewport, rows, {
    capture, toggle,
    navigate(path, href) { setCurrentPath(path); changed(); for (const listener of navigateListeners) listener(href); relayPageNavigation(href); },
    visible(paths) { for (const listener of visibleListeners) listener(paths); },
  });
  function renderWindow() { if (!destroyed && !settings.collapsed) renderer.render(renderState); }
  function repaintIcons() { if (!destroyed && !settings.collapsed) renderer.repaintIcons(renderState); }
  function updateIcons() {
    const theme = settings.iconTheme, generation = ++iconGeneration;
    repaintIcons();
    iconThemeMessage = theme === 'default' ? '' : msg('Loading icon theme… Default icons remain available.');
    iconThemeStatus.textContent = renderText(iconThemeMessage);
    if (theme === 'default') return;
    void loadFileIconTheme(theme).then(ready => {
      if (destroyed || generation !== iconGeneration) return;
      iconThemeMessage = ready ? '' : msg('Icon theme unavailable. Using default icons. Switch themes or reload to try again.');
      iconThemeStatus.textContent = renderText(iconThemeMessage);
      if (ready) repaintIcons();
    });
  }
  function restorePosition() {
    const top = model.scrollTop;
    let actual = viewport.scrollTop;
    if (actual !== top) { viewport.scrollTop = top; actual = viewport.scrollTop; }
    programmaticScrollTop = actual;
  }
  function renderEmptyMessage() {
    const complete = model.index.state === 'complete';
    const text = model.paths.length ? '' : model.searching ? t(complete ? 'No matching paths.' : 'No loaded paths match. The index is incomplete.') : complete ? t('No files in this version.') : '';
    if (noResults.textContent !== text) noResults.textContent = text;
    noResults.hidden = !text || !settingsPanel.hidden;
  }
  function renderTree() {
    const toggled = treeFrame !== 0;
    cancelAnimationFrame(treeFrame); treeFrame = 0;
    model.flushToggles();
    measureSync('sidebar.renderTree', model.paths.length, () => {
      const height = model.paths.length * rowHeight + 'px';
      if (canvas.style.height !== height) canvas.style.height = height;
      renderEmptyMessage(); restorePosition(); renderWindow();
    });
    if (toggled) changed();
  }
  function toggle(path: string) {
    capture();
    if (!model.toggle(path)) { cancelAnimationFrame(treeFrame); treeFrame = 0; }
    else if (!treeFrame) treeFrame = requestAnimationFrame(renderTree);
  }
  function queryChanged() {
    capture(); model.setQuery(search.value.trim());
    if (model.searching) searchOpen = true;
    renderSearch(); renderTree(); changed();
  }
  function setCurrentPath(path: string) { model.setCurrentPath(path); if (!model.searching) renderTree(); else renderWindow(); }
  function locateCurrent() {
    setCollapsed(false); showSettings(false); capture(); clearTimeout(searchTimer);
    model.locate(viewport.clientHeight); search.value = ''; searchOpen = false;
    renderSearch(); renderTree(); changed();
  }
  function setIndex(next: IndexView) {
    measureSync('sidebar.setIndex', next.entries.size, () => {
      const result = model.setIndex(next, viewport.clientHeight);
      renderStatus();
      clearTimeout(resumeTimer); resume.hidden = !next.canResume; resume.disabled = !!next.resumeAt && next.resumeAt > Date.now();
      if (resume.disabled && next.resumeAt) resumeTimer = setTimeout(() => { resume.disabled = false; }, Math.min(2147483647, Math.max(0, next.resumeAt - Date.now())));
      if (result.positioned) { clearTimeout(searchTimer); search.value = ''; renderSearch(); }
      if (result.changed) renderTree();
      else if (!model.paths.length) renderEmptyMessage();
      if (result.positioned) changed();
    });
  }
  search.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(queryChanged, 80); });
  clear.addEventListener('click', () => { clearTimeout(searchTimer); search.value = ''; queryChanged(); search.focus(); });
  search.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault(); event.stopPropagation(); clearTimeout(searchTimer);
    if (search.value || model.searching) { search.value = ''; queryChanged(); }
    else { setSearchOpen(false); openSearch.focus(); }
  });
  openSearch.addEventListener('click', () => {
    if (settingsPanel.hidden && searchOpen && !search.value.trim()) {
      clearTimeout(searchTimer); search.value = ''; if (model.searching) queryChanged(); setSearchOpen(false); openSearch.focus();
    } else focusSearch();
  });
  locate.addEventListener('click', locateCurrent); collapse.addEventListener('click', () => setCollapsed(true)); rail.addEventListener('click', () => setCollapsed(false));
  switchSide.addEventListener('click', () => setSide(settings.side === 'left' ? 'right' : 'left'));
  function showSettings(open: boolean) {
    if (open) { capture(); void refreshDirectoryCache(); }
    settingsPanel.hidden = !open; treeArea.hidden = open; viewport.hidden = open; noResults.hidden = open || !noResults.textContent; renderSettingsToggle(); renderSearch();
    if (!open) { restorePosition(); renderWindow(); }
  }
  openSettings.addEventListener('click', () => showSettings(settingsPanel.hidden !== false));
  clearCache.addEventListener('click', () => { void refreshDirectoryCache(true); });
  shortcuts.addEventListener('change', () => { settings.shortcutsEnabled = shortcuts.checked; settingsChanged(); });
  language.addEventListener('change', () => { settings.language = language.value as Settings['language']; settingsChanged(); });
  iconTheme.addEventListener('change', () => { settings.iconTheme = iconTheme.value as Settings['iconTheme']; showIconThemeReloading(); settingsChanged(); });
  side.addEventListener('change', () => setSide(side.value as SidebarSide));
  resume.addEventListener('click', () => { for (const listener of resumeListeners) listener(); });
  const openToken = () => { for (const listener of manageListeners) listener(); };
  manageToken.addEventListener('click', openToken); messageToken.addEventListener('click', openToken);
  viewport.addEventListener('scroll', () => {
    if (programmaticScrollTop !== null && viewport.scrollTop === programmaticScrollTop) return;
    programmaticScrollTop = null;
    if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      capture();
      if (!treeFrame && !settings.collapsed) renderer.refresh();
      changed();
    });
  }, { passive: true });
  let dragging = false, dragStartX = 0, dragStartWidth = settings.width;
  const setWidth = (width: number) => { settings.width = Math.round(Math.max(200, Math.min(480, width))); updateLayout(false); settingsChanged(); };
  resize.addEventListener('pointerdown', event => { if (event.button !== 0) return; dragging = true; dragStartX = event.clientX; dragStartWidth = settings.width; resize.setPointerCapture(event.pointerId); event.preventDefault(); });
  resize.addEventListener('pointermove', event => { if (dragging) setWidth(dragStartWidth + (settings.side === 'left' ? event.clientX - dragStartX : dragStartX - event.clientX)); });
  resize.addEventListener('pointerup', () => { dragging = false; }); resize.addEventListener('lostpointercapture', () => { dragging = false; });
  resize.addEventListener('keydown', event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { const delta = event.key === 'ArrowRight' ? 20 : -20; setWidth(settings.width + (settings.side === 'left' ? delta : -delta)); event.preventDefault(); } });
  const stopLanguage = observeLanguage(() => { translations.refresh(); host.lang = getLanguage(); if (!repository.hasAttribute('href')) { repository.textContent = t('Repository'); repositoryBar.title = t('Repository'); } renderSettingsToggle(); renderSideToggle(); renderStatus(); renderAuth(); renderDirectoryCache(); connectionStatus.textContent = renderText(connectionMessage); iconThemeStatus.textContent = renderText(iconThemeMessage); updateLayout(false); renderTree(); });
  renderSettingsToggle(); renderSideToggle(); renderAuth(); renderStatus();
  updateLayout(); updateIcons();
  return {
    reconnect() {
      if (host.isConnected) return;
      space.destroy(); document.body.append(host);
      space = reservePageSpace(settings.collapsed ? 24 : settings.width, settings.side);
      restorePosition(); renderWindow();
    },
    setContext(state: PageState) {
      contextMessage = state.kind === 'unresolved' ? state.message : '';
      if (state.kind === 'code') {
        const key = state.context.owner + '/' + state.context.repo + ':' + state.context.refKind + ':' + state.context.refName;
        if (key !== contextKey) { clearTimeout(searchTimer); contextKey = key; model.reset(); search.value = ''; searchOpen = false; renderSearch(); }
        context = state.context; model.setCurrentPath(context.path, false);
      } else context = null;
      const repo = state.kind === 'code' ? state.context : state.kind === 'empty' ? state : null;
      owner.hidden = separator.hidden = !repo; owner.textContent = repo?.owner || '';
      repository.textContent = repo?.repo || t('Repository');
      if (repo) { const ownerPath = '/' + encodeURIComponent(repo.owner); owner.href = ownerPath; repository.href = ownerPath + '/' + encodeURIComponent(repo.repo); }
      else { owner.removeAttribute('href'); repository.removeAttribute('href'); }
      repositoryBar.title = repo ? repo.owner + ' / ' + repo.repo : t('Repository');
      refLabel.textContent = state.kind === 'code' ? state.context.refName : ''; refLabel.title = refLabel.textContent;
      renderStatus();
    },
    setSettings(next: Settings) {
      const previousSide = settings.side;
      const layoutChanged = settings.collapsed !== next.collapsed || settings.width !== next.width || settings.side !== next.side;
      const iconThemeChanged = settings.iconTheme !== next.iconTheme;
      if (next.collapsed && !settings.collapsed) capture();
      if (next.side !== previousSide && !next.collapsed) capture();
      settings = { ...next }; shortcuts.checked = settings.shortcutsEnabled; language.value = settings.language; iconTheme.value = settings.iconTheme; side.value = settings.side;
      if (layoutChanged) updateLayout(false);
      if (iconThemeChanged) showIconThemeReloading();
    },
    setCollapsed, setIndex,
    setCurrentPath,
    focusSearch,
    locateCurrent,
    getView() { capture(); return model.snapshot(); },
    restoreView(state) { model.restore(state); search.value = model.query; searchOpen = model.searching; renderSearch(); renderTree(); },
    onViewChange: listener => subscribe(viewListeners, listener),
    onSettingsChange: listener => subscribe(settingsListeners, listener),
    onResumePreload: listener => subscribe(resumeListeners, listener),
    onNavigate: listener => subscribe(navigateListeners, listener),
    onManageToken: listener => subscribe(manageListeners, listener),
    onVisiblePaths: listener => subscribe(visibleListeners, listener),
    setAuth(scope: AuthScope) { auth = scope; renderAuth(); renderStatus(); },
    setConnectionStatus(message) { connectionMessage = message; connectionStatus.textContent = renderText(message); },
    setIconThemeStatus(message: Text) { iconThemeMessage = message; iconThemeStatus.textContent = renderText(message); },
    destroy() { destroyed = true; clearTimeout(searchTimer); clearTimeout(resumeTimer); cancelAnimationFrame(scrollFrame); cancelAnimationFrame(treeFrame); renderer.destroy(); stopTheme(); stopLanguage(); space.destroy(); host.remove(); viewListeners.clear(); settingsListeners.clear(); resumeListeners.clear(); manageListeners.clear(); navigateListeners.clear(); visibleListeners.clear(); },
  };
}
