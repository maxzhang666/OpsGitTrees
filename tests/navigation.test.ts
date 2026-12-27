import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { application, pageNavigation, startApplication } from '../src/main';
import { relayPageNavigation } from '../src/page';
import { clearToken, configureToken, readAuthScope } from '../src/credentials';
import { mountSidebar } from '../src/sidebar';
import { readView, writeView } from '../src/storage/repository-store';
import * as storage from '../src/storage/repository-store';
import * as blobStore from '../src/blob-store';
import { defaultSettings, readSettings, writeSettings } from '../src/settings';
import * as settings from '../src/settings';
import { TreeIndex } from '../src/tree-index';
import { TreeViewModel } from '../src/sidebar/tree-view-model';
import type { Settings, SidebarHandle } from '../src/types';
import { codePage, context, entry, settleTree, sha } from './fixtures';
import { setLanguage } from '../src/i18n';
import { deferred, GM, GM_setValue, menus, requests, setHttpHandler, values } from './gm';
import { stores as blobStores } from './indexed-db';
import { loadFileIconTheme } from '../src/file-icons';
beforeAll(async () => {
  (await application)?.stop();
  vi.stubGlobal('crypto', webcrypto);
  setHttpHandler(async request => ({ body: readFileSync(new URL('../src/file-icon-themes/' + (request.url.endsWith('/atom.json') ? 'atom' : 'material') + '.json', import.meta.url), 'utf8') }));
  await Promise.all([loadFileIconTheme('material'), loadFileIconTheme('atom')]);
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')); };
});
let app: Awaited<ReturnType<typeof startApplication>> | undefined;
let sidebar: SidebarHandle | undefined;
afterEach(async () => { app?.stop(); app = undefined; sidebar?.destroy(); sidebar = undefined; setLanguage('auto'); await new Promise(done => setTimeout(done, 0)); });
const root = () => document.querySelector('#opsgittrees')!.shadowRoot!;
const query = () => root().querySelector<HTMLInputElement>('input[type="search"]')!;
const viewport = () => root().querySelector<HTMLElement>('.viewport')!;
const status = () => root().querySelector('.status')!.textContent || '';
const paths = () => [...root().querySelectorAll<HTMLElement>('[data-path]')].map(el => el.dataset.path);
const iconTheme = () => root().querySelectorAll<HTMLSelectElement>('.settings select')[1]!;
const iconMarkup = (path: string) => root().querySelector<SVGElement>('[data-path="' + path + '"] .file-icon')!.innerHTML;
async function search(value: string) { query().value = value; query().dispatchEvent(new Event('input', { bubbles: true })); await new Promise(done => setTimeout(done, 100)); }
function data() { const index = new TreeIndex(); index.add([entry('docs', 'tree'), entry('docs/help.md'), entry('src/auth', 'tree'), ...Array.from({ length: 40 }, (_, i) => entry('src/auth/file' + String(i).padStart(2, '0') + '.ts'))]); return index.view('complete'); }
function api() { setHttpHandler(async ({ url }) => { const u = new URL(url); if (u.pathname.endsWith('/repo')) return { body: { id: 1, visibility: 'public' } }; if (u.pathname.includes('/git/commits/')) return { body: { sha: u.pathname.split('/').pop(), tree: { sha: sha(2) } } }; return { body: { sha: sha(2), truncated: false, tree: [...data().entries.values()].map(value => ({ ...value, sha: value.sha || sha(3) })) } }; }); }

it('keeps the empty-results flex region hidden during initial loading', () => {
  sidebar = mountSidebar(defaultSettings);
  expect(root().querySelector<HTMLElement>('.no-results')?.hidden).toBe(true);
});

it('initial loading releases the tree when paths arrive, even while background loading continues', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context });
  const loading = root().querySelector<HTMLElement>('.tree-loading');
  expect(loading?.hidden).toBe(false); expect(viewport().getAttribute('aria-busy')).toBe('true');
  sidebar.setIndex({ ...data(), state: 'loading', pending: 1 }); await settleTree();
  expect(loading?.hidden).toBe(true); expect(viewport().getAttribute('aria-busy')).toBe('false');
  await settleTree(); expect(paths()).toContain('docs');
});
it('a failed load stops the whole-tree loading indicator and a new load can restart it', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context });
  const loading = root().querySelector<HTMLElement>('.tree-loading');
  sidebar.setIndex({ entries: new Map(), children: new Map(), state: 'failed', pending: 0, reason: 'Connection failed' }); await settleTree();
  expect(loading?.hidden).toBe(true); expect(viewport().getAttribute('aria-busy')).toBe('false');
  expect(root().querySelector('.status')?.getAttribute('title')).toContain('Connection failed');
  expect(root().querySelector('.tree-message')?.textContent || '').toContain('Connection failed');
  sidebar.setIndex({ entries: new Map(), children: new Map(), state: 'loading', pending: 0 }); await settleTree();
  expect(loading?.hidden).toBe(false);
  sidebar.setIndex(data()); await settleTree(); expect(loading?.hidden).toBe(true); expect(viewport().getAttribute('aria-busy')).toBe('false');
  expect(root().querySelector<HTMLElement>('.tree-message')?.hidden).toBe(true);
});
it('rotates the loading icon continuously while the directory index loads', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/style.css'), 'utf8');
  expect(css).toContain('animation:ogt-spin 1s linear infinite');
  expect(css).toContain('@keyframes ogt-spin { to { transform:rotate(360deg); } }');
});

it('keeps visible paths stable when an update only adds entries below a collapsed directory', () => {
  const index = new TreeIndex();
  index.add([entry('src', 'tree'), entry('src/visible.ts')]);
  const model = new TreeViewModel();
  model.setIndex(index.view('complete'), 480);
  const paths = model.paths;
  index.add([entry('src/hidden', 'tree'), entry('src/hidden/file.ts')]);
  model.setIndex(index.view('partial'), 480);
  expect(model.paths).toBe(paths);
  expect(model.paths).toEqual(['src']);
});

it.each(['status-only', 'hidden-update'] as const)('shows visible files even when a %s publication overtakes a directory update', next => {
  const index = new TreeIndex();
  index.add([entry('docs', 'tree'), entry('src', 'tree')]);
  const model = new TreeViewModel();
  model.setIndex(index.view('partial'), 480);
  model.toggle('docs'); model.flushToggles();
  index.add([entry('docs/help.md')]); index.view('partial');
  if (next === 'hidden-update') index.add([entry('src/hidden.ts')]);
  model.setIndex(index.view('partial'), 480);
  expect(model.paths).toEqual(['docs', 'docs/help.md', 'src']);
});

it('updates the empty-search message when only the index status changes', async () => {
  const index = new TreeIndex(); index.add([entry('docs/help.md')]);
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(index.view('partial'));
  await search('unmatched');
  const message = root().querySelector('.no-results');
  expect(message?.textContent).toBe('No loaded paths match. The index is incomplete.');
  sidebar.setIndex(index.view('complete'));
  expect(message?.textContent).toBe('No matching paths.');
});

it('searchRoundTripRestoresBothViews', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 24, anchorPath: 'docs/help.md', anchorOffset: 0 }, search: null }); await settleTree();
  await search('auth'); root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); await settleTree();
  viewport().scrollTop = 48; viewport().dispatchEvent(new Event('scroll')); await new Promise(done => setTimeout(done, 0));
  const file = root().querySelector<HTMLAnchorElement>('[data-path="src/auth/file00.ts"]')!;
  expect(file.href).toBe('https://github.com/example/repo/blob/main/src/auth/file00.ts');
  const pageDelegate = (event: MouseEvent) => { if (event.target instanceof HTMLAnchorElement) event.preventDefault(); };
  document.addEventListener('click', pageDelegate); try { file.click(); } finally { document.removeEventListener('click', pageDelegate); }
  const before = sidebar.getView(), scope = await readAuthScope(); await writeView(context, scope, before); sidebar.destroy();
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.restoreView((await readView(context, scope))!); await settleTree(); sidebar.setIndex(data()); await settleTree();
  expect(query().value).toBe('auth'); expect(sidebar.getView()).toEqual(before); expect(viewport().scrollTop).toBe(48);
  expect(root().querySelector<HTMLElement>('.search-bar')!.hidden).toBe(false);
  root().querySelector<HTMLButtonElement>('[aria-label="Clear search"]')!.click(); await settleTree();
  expect(sidebar.getView().browsing.expanded).toEqual(['docs']); expect(viewport().scrollTop).toBe(24); expect(paths()).toContain('docs/help.md'); expect(paths()).not.toContain('src/auth');
});
it('fileNavigationKeepsQueryAndScroll and reuses the same preload', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('auth'); root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); await settleTree(); viewport().scrollTop = 48; viewport().dispatchEvent(new Event('scroll')); await new Promise(done => setTimeout(done, 0));
  codePage('src/auth/file00.ts'); document.dispatchEvent(new Event('turbo:load'));
  await vi.waitFor(() => expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('src/auth/file00.ts'));
  expect(query().value).toBe('auth'); expect(viewport().scrollTop).toBe(48); expect(requests.filter(r => r.url.includes('/git/trees/'))).toHaveLength(1);
});
it('keeps the navigation progress active until the right page content loads', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  root().querySelector<HTMLButtonElement>('[data-path="docs"]')!.click(); await settleTree();
  const reply = deferred<Response>(); vi.spyOn(globalThis, 'fetch').mockReturnValue(reply.promise);
  root().querySelector<HTMLAnchorElement>('[data-path="docs/help.md"]')!.click(); await settleTree();
  expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('docs/help.md');
  expect(document.querySelector<HTMLElement>('#opsgittrees-progress')?.hidden).toBe(false);
  const progress = document.querySelector<HTMLElement>('#opsgittrees-progress')!;
  const progressStyle = [...document.querySelectorAll('style')].find(style => style.textContent?.includes('#opsgittrees-progress'))?.textContent || '';
  expect(progress.style.getPropertyValue('--ogt-progress-width')).toBe('12%');
  expect(progressStyle).toContain('width:var(--ogt-progress-width,12%)');
  expect(progressStyle).not.toContain('animation:ogt-page-progress');
  try {
    await vi.waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(1));
    expect(location.pathname).toBe('/example/repo/blob/main/docs/help.md');
    expect(status()).toContain('Complete');
    expect(root().querySelector<HTMLElement>('.tree-loading')!.hidden).toBe(true);
    expect(paths()).toContain('docs/help.md');
  } finally {
    const response = new Response(JSON.stringify({ payload: {
      codeViewLayoutRoute: { repo: { name: 'repo', ownerLogin: 'example', isEmpty: false } },
      codeViewBlobLayoutRoute: { path: 'docs/help.md', refInfo: { name: 'main', refType: 'branch', currentOid: sha(1) } },
    } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    Object.defineProperty(response, 'url', { value: 'https://github.com/example/repo/_layout/main/docs/help.md' });
    reply.resolve(response);
  }
  expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('docs/help.md');
  expect(document.querySelector<HTMLElement>('#opsgittrees-progress')?.dataset.state).toBe('loading');
  const transitionMarker = document.createElement('div'); document.body.append(transitionMarker); transitionMarker.remove();
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  expect(document.querySelector<HTMLElement>('#opsgittrees-progress')?.dataset.state).toBe('loading');
  const pageContent = document.createElement('main'); document.body.append(pageContent);
  await vi.waitFor(() => expect(document.querySelector<HTMLElement>('#opsgittrees-progress')?.hidden).toBe(true));
  expect(requests.filter(request => request.url.includes('/git/trees/'))).toHaveLength(1);
});
it('selects a file immediately when its primary link is clicked', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 0, anchorPath: null, anchorOffset: 0 }, search: null }); await settleTree(); sidebar.setIndex(data()); await settleTree();
  try {
    const file = root().querySelector<HTMLAnchorElement>('[data-path="docs/help.md"]')!;
    file.click(); await settleTree();
    expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('docs/help.md');
  } finally { history.replaceState(null, '', 'https://github.com/example/repo'); }
});
it('relays navigation through GitHub history routing', () => {
  const before = location.href;
  let popstates = 0;
  const onPopstate = () => { popstates++; };
  window.addEventListener('popstate', onPopstate);
  try {
    relayPageNavigation('https://github.com/example/repo/blob/main/docs/help.md');
    expect(location.href).toBe('https://github.com/example/repo/blob/main/docs/help.md');
    expect(popstates).toBe(1);
  } finally { window.removeEventListener('popstate', onPopstate); history.replaceState(null, '', before); }
});
it('delegates plain file clicks through a light-DOM anchor', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 0, anchorPath: null, anchorOffset: 0 }, search: null }); await settleTree(); sidebar.setIndex(data()); await settleTree();
  try {
    const file = root().querySelector<HTMLAnchorElement>('[data-path="docs/help.md"]')!;
    file.click();
    expect(location.href).toBe(file.href);
  } finally { history.replaceState(null, '', 'https://github.com/example/repo'); }
});

it.each([
  { label: 'Ctrl', ctrlKey: true }, { label: 'Meta', metaKey: true }, { label: 'Shift', shiftKey: true }, { label: 'Alt', altKey: true }, { label: 'middle', button: 1 },
])('$label-clicks keep native link handling', async ({ ctrlKey, metaKey, shiftKey, altKey, button }) => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 0, anchorPath: null, anchorOffset: 0 }, search: null }); await settleTree(); sidebar.setIndex(data()); await settleTree();
  let relayed = 0;
  const delegate = (event: MouseEvent) => { if (event.target instanceof HTMLAnchorElement) { relayed++; event.preventDefault(); } else event.preventDefault(); };
  document.addEventListener('click', delegate);
  const shadowGuard = (event: Event) => event.preventDefault(); root().addEventListener('click', shadowGuard);
  try {
    const file = root().querySelector<HTMLAnchorElement>('[data-path="docs/help.md"]')!;
    file.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button, ctrlKey, metaKey, shiftKey, altKey }));
    expect(relayed).toBe(0);
  } finally { document.removeEventListener('click', delegate); root().removeEventListener('click', shadowGuard); }
});
it.each([
  { view: 'root', url: '/example/repo', endpoint: '/example/repo', route: 'codeViewRepoRoute', path: '/', ref: 'main', file: 'https://github.com/example/repo/blob/main/docs/help.md' },
  { view: 'tree', url: '/example/repo/tree/feature/a/src/auth', endpoint: '/example/repo/tree/feature/a/src/auth', route: 'codeViewTreeRoute', path: 'src/auth', ref: 'feature/a', file: 'https://github.com/example/repo/blob/feature%2Fa/docs/help.md' },
  { view: 'blob', url: '/example/repo/blob/feature/a/src/auth/file00.ts', endpoint: '/example/repo/_layout/feature/a/src/auth/file00.ts', route: 'codeViewBlobLayoutRoute', path: 'src/auth/file00.ts', ref: 'feature/a', file: 'https://github.com/example/repo/blob/feature%2Fa/docs/help.md' },
])('logged-in $view page loads the tree and checks repository access without embedded JSON', async ({ url, endpoint, route, path, ref, file }) => {
  history.replaceState(null, '', url); api();
  const payloads: Record<string, object> = {
    '/example/repo/_layout': { codeViewLayoutRoute: { repo: { name: 'repo', ownerLogin: 'example', isEmpty: false } } },
    [endpoint]: { [route]: { path, refInfo: { name: ref, refType: 'branch', currentOid: sha(1) } } },
  };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const target = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const payload = payloads[target.pathname];
    const response = new Response(JSON.stringify({ payload }), { status: payload ? 200 : 404, headers: { 'Content-Type': 'application/json' } });
    Object.defineProperty(response, 'url', { value: target.href }); return response;
  });
  app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  root().querySelector<HTMLButtonElement>('[data-path="docs"]')!.click(); await settleTree();
  expect(root().querySelector<HTMLAnchorElement>('[data-path="docs/help.md"]')!.href).toBe(file);
  root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!.click();
  root().querySelector<HTMLButtonElement>('[aria-label="Open Token configuration dialog"]')!.click();
  const dialog = document.querySelector('#opsgittrees-credentials')!.shadowRoot!;
  [...dialog.querySelectorAll('button')].find(button => button.textContent === 'Check current repository')!.click();
  await vi.waitFor(() => expect(dialog.querySelector('.result')?.getAttribute('data-kind')).toBe('success'));
});
it('stale SPA embedded data resolves the actual page and keeps the current reading state', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('auth'); root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); await settleTree();
  viewport().scrollTop = 48; viewport().dispatchEvent(new Event('scroll')); await new Promise(done => setTimeout(done, 0));
  const doc = document.implementation.createHTMLDocument();
  const source = document.querySelector('react-app')!.cloneNode(true) as Element;
  const script = source.querySelector('script')!;
  script.textContent = JSON.stringify({ payload: { codeViewLayoutRoute: { repo: { name: 'repo', ownerLogin: 'example', isEmpty: false } }, codeViewBlobLayoutRoute: { path: 'src/auth/file00.ts', refInfo: { name: 'main', refType: 'branch', currentOid: sha(1) } } } });
  doc.body.append(source);
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, url: 'https://github.com/example/repo/blob/main/src/auth/file00.ts', headers: new Headers({ 'Content-Type': 'text/html' }), text: async () => doc.documentElement.outerHTML } as Response);
  history.replaceState(null, '', '/example/repo/blob/main/src/auth/file00.ts'); document.dispatchEvent(new Event('turbo:load'));
  await vi.waitFor(() => expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('src/auth/file00.ts'));
  expect(query().value).toBe('auth'); expect(viewport().scrollTop).toBe(48); expect(requests.filter(r => r.url.includes('/git/trees/'))).toHaveLength(1);
});
it('branchSwitchRestoresOnlyItsOwnState', async () => {
  const scope = await readAuthScope();
  await writeView(context, scope, { browsing: { expanded: ['docs'], scrollTop: 0, anchorPath: 'docs', anchorOffset: 0 }, search: null });
  await writeView({ ...context, refName: 'dev' }, scope, { browsing: { expanded: ['src', 'src/auth'], scrollTop: 0, anchorPath: 'docs', anchorOffset: 0 }, search: null });
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete')); expect(paths()).toContain('docs/help.md'); expect(paths()).not.toContain('src/auth/file00.ts');
  codePage('', 'dev'); document.dispatchEvent(new Event('turbo:load'));
  await vi.waitFor(() => expect(paths()).toContain('src/auth/file00.ts')); expect(paths()).not.toContain('docs/help.md');
  codePage(); document.dispatchEvent(new Event('turbo:load')); await vi.waitFor(() => expect(paths()).toContain('docs/help.md')); expect(paths()).not.toContain('src/auth/file00.ts');
});
it('staleContextResolutionCannotReattachSidebar', async () => {
  codePage(); const reply = deferred<{ body: unknown }>(); setHttpHandler(() => reply.promise);
  const starting = startApplication(); await vi.waitFor(() => expect(requests).toHaveLength(1));
  history.replaceState(null, '', '/example/repo/issues'); document.dispatchEvent(new Event('turbo:load'));
  await vi.waitFor(() => expect(document.querySelector('#opsgittrees')).toBeNull());
  reply.resolve({ body: { id: 1, visibility: 'public' } }); app = await starting;
  expect(document.querySelector('#opsgittrees')).toBeNull(); expect(document.body.style.marginLeft).toBe('');
});
it('disabledShortcutsStayDisabledAfterReload but manager menu still reopens', async () => {
  await writeSettings({ ...defaultSettings, collapsed: true, shortcutsEnabled: false }); codePage(); api();
  app = await startApplication();
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', altKey: true, shiftKey: true, bubbles: true })); expect(root().querySelector('.shell')?.classList.contains('collapsed')).toBe(true);
  app.stop(); app = await startApplication();
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyO', altKey: true, shiftKey: true, bubbles: true })); expect(root().querySelector('.shell')?.classList.contains('collapsed')).toBe(true);
  menus.get('OpsGitTrees: Open file navigation')!(); expect(root().querySelector('.shell')?.classList.contains('collapsed')).toBe(false);
});
it('clearedGenerationRejectsLatePrivateResults', async () => {
  setHttpHandler(async () => ({ body: { id: 1, login: 'api-user' } })); await configureToken('private-test-token');
  codePage(); const tree = deferred<{ body: unknown }>();
  setHttpHandler(async options => { if (!options.headers?.Authorization) return { status: 404, body: {} }; if (options.url.includes('/git/trees/')) return tree.promise; if (options.url.includes('/git/commits/')) return { body: { sha: sha(1), tree: { sha: sha(2) } } }; return { body: { id: 1, visibility: 'private' } }; });
  app = await startApplication(); await vi.waitFor(() => expect(requests.some(r => r.url.includes('/git/trees/'))).toBe(true));
  await clearToken(); await vi.waitFor(() => expect(root().querySelector('.identity')?.textContent).toContain('No Token'));
  tree.resolve({ body: { sha: sha(2), truncated: false, tree: [entry('sensitive.ts')] } }); await new Promise(done => setTimeout(done, 0));
  expect(paths()).not.toContain('sensitive.ts'); expect([...values.entries()].some(([key, value]) => (key.startsWith('ogt:data:') || key.startsWith('ogt:cache:')) && JSON.stringify(value).includes('sensitive.ts'))).toBe(false);
});
it('same-version persistent cache avoids commit and tree requests but still verifies metadata', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  app.stop(); requests.length = 0; app = await startApplication();
  await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(requests.map(r => new URL(r.url).pathname)).toEqual(['/repos/example/repo']);
  await search('help.md'); expect(paths()).toContain('docs/help.md');
});
async function warmPublicHint() {
  codePage('', 'main', sha(1), 1); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  app.stop(); requests.length = 0;
}
it('a public page hint shows the cached tree before repository verification completes', async () => {
  await warmPublicHint(); const metadata = deferred<{ body: unknown }>();
  setHttpHandler(async ({ url }) => { if (new URL(url).pathname === '/repos/example/repo') return metadata.promise; throw new Error('unexpected ' + url); });
  app = await startApplication();
  await vi.waitFor(() => { expect(status()).toContain('Complete'); expect(paths()).toContain('docs'); });
  expect(requests.map(r => new URL(r.url).pathname)).toEqual(['/repos/example/repo']);
  metadata.resolve({ body: { id: 1, visibility: 'public' } }); await new Promise(done => setTimeout(done, 0));
  expect(paths()).toContain('docs'); expect(requests).toHaveLength(1);
});
it('restores a warm streamed page before metadata resolves without refetching page context', async () => {
  await warmPublicHint();
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  document.querySelector('react-app')!.remove();
  const metadata = deferred<{ body: unknown }>();
  setHttpHandler(async ({ url }) => { if (new URL(url).pathname === '/repos/example/repo') return metadata.promise; throw new Error('unexpected ' + url); });
  const fetchPage = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Page context must come from the initial document'));
  const starting = startApplication();
  const script = document.createElement('script'); script.type = 'application/json'; script.setAttribute('data-tsr-stream-part', '');
  script.textContent = '$_TSR.router=($R=>$R[0]={repo:$R[1]={id:1,ownerLogin:"example",name:"repo",public:!0,private:!1},payload:$R[2]={path:"/",refInfo:$R[3]={name:"main",refType:"branch",currentOid:"' + sha(1) + '"}}})($R["tsr"]);';
  document.body.append(script); script.remove(); await Promise.resolve(); document.dispatchEvent(new Event('DOMContentLoaded'));
  app = await starting;
  await vi.waitFor(() => { expect(status()).toContain('Complete'); expect(paths()).toContain('docs'); });
  expect(fetchPage).not.toHaveBeenCalled();
  expect(requests.map(r => new URL(r.url).pathname)).toEqual(['/repos/example/repo']);
  metadata.resolve({ body: { id: 1, visibility: 'public' } });
});
it('a contradicted public page hint drops the cached tree and reloads strictly', async () => {
  await warmPublicHint(); const metadata = deferred<{ body: unknown }>(); let calls = 0;
  setHttpHandler(async ({ url }) => { if (new URL(url).pathname !== '/repos/example/repo') throw new Error('unexpected ' + url); return ++calls === 1 ? metadata.promise : { body: { id: 1, visibility: 'private' } }; });
  app = await startApplication(); await vi.waitFor(() => expect(paths()).toContain('docs'));
  metadata.resolve({ body: { id: 1, visibility: 'private' } });
  await vi.waitFor(() => expect(paths()).toEqual([])); expect(calls).toBe(2);
});
it('a public page hint keeps the cached tree when verification fails on the network', async () => {
  await warmPublicHint();
  setHttpHandler(async () => { throw new Error('offline'); });
  app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await new Promise(done => setTimeout(done, 0)); expect(paths()).toContain('docs');
});
it('privateCacheStillChecksContents on a warm hit and refuses cached paths after denial', async () => {
  let denied = false;
  setHttpHandler(async ({ url }) => {
    const path = new URL(url).pathname;
    if (path === '/user') return { body: { id: 1, login: 'api-user' } };
    if (path === '/repos/example/repo') return { body: { id: 1, visibility: 'private' } };
    if (path.includes('/git/commits/')) return denied ? { status: 403, body: {} } : { body: { sha: sha(1), tree: { sha: sha(2) } } };
    return { body: { sha: sha(2), truncated: false, tree: [entry('sensitive.ts')] } };
  });
  await configureToken('private-test-token'); codePage(); app = await startApplication();
  await vi.waitFor(() => expect(paths()).toContain('sensitive.ts'));
  await vi.waitFor(() => expect(status()).toContain('Complete'));

  app.stop(); requests.length = 0; app = await startApplication();
  await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(paths()).toContain('sensitive.ts');
  expect(requests.map(r => new URL(r.url).pathname)).toEqual(['/repos/example/repo', '/repos/example/repo/git/commits/' + sha(1)]);
  app.stop(); denied = true; requests.length = 0; app = await startApplication();
  await search('sensitive.ts'); expect(paths()).not.toContain('sensitive.ts');
  expect(requests.map(r => new URL(r.url).pathname)).toEqual(['/repos/example/repo', '/repos/example/repo/git/commits/' + sha(1)]);
});
it('ignores malformed saved view and continues loading the repository tree', async () => {
  const key = 'ogt:data:v1:' + JSON.stringify(['view', context.repoId, context.refKind, context.refName, 'public']);
  values.set(key, JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 1, view: { browsing: {} } }));
  codePage(); api(); app = await startApplication();
  await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(paths()).toContain('docs');
});

it('does not store a private commit mapping that navigation never reads', async () => {
  setHttpHandler(async ({ url }) => {
    const path = new URL(url).pathname;
    if (path === '/user') return { body: { id: 1, login: 'api-user' } };
    if (path === '/repos/example/repo') return { body: { id: 1, visibility: 'private' } };
    if (path.includes('/git/commits/')) return { body: { sha: sha(1), tree: { sha: sha(2) } } };
    return { body: { sha: sha(2), truncated: false, tree: [entry('private.ts')] } };
  });
  await configureToken('private-test-token'); codePage(); app = await startApplication();
  await vi.waitFor(() => expect(status()).toContain('Complete'));
  const scope = await readAuthScope();
  const key = 'ogt:cache:v2:' + JSON.stringify(['commit', context.repoId, context.commitSha, scope.id]);
  expect(blobStores.get('blobs')!.has(key)).toBe(false);
});
it('a repository becoming private cannot reuse its old public directory block', async () => {
  let privateNow = false;
  setHttpHandler(async ({ url }) => {
    const path = new URL(url).pathname;
    if (path === '/user') return { body: { id: 1, login: 'api-user' } };
    if (path === '/repos/example/repo') return { body: { id: 1, visibility: privateNow ? 'private' : 'public' } };
    if (path.includes('/git/commits/')) return { body: { sha: sha(1), tree: { sha: sha(2) } } };
    return privateNow ? { status: 403, body: {} } : { body: { sha: sha(2), truncated: false, tree: [entry('formerly-public.ts')] } };
  });
  codePage(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(paths()).toContain('formerly-public.ts'); app.stop();
  await configureToken('private-test-token'); privateNow = true; requests.length = 0; app = await startApplication();
  await search('formerly-public'); expect(paths()).not.toContain('formerly-public.ts');
  expect(requests.filter(r => r.url.includes('/git/trees/'))).toHaveLength(1);
});
it('commitSwitchReusesOnlyMatchingSubtrees without keeping paths from the old root', async () => {
  setHttpHandler(async ({ url }) => {
    const u = new URL(url), object = u.pathname.split('/').pop();
    if (u.pathname === '/repos/example/repo') return { body: { id: 1, visibility: 'public' } };
    if (u.pathname.includes('/git/commits/')) return { body: { sha: object, tree: { sha: object === sha(1) ? sha(2) : sha(8) } } };
    if (object === sha(4)) return { body: { sha: object, truncated: false, tree: [entry('shared.ts')] } };
    return { body: { sha: object, truncated: u.searchParams.has('recursive'), tree: u.searchParams.has('recursive') ? [] : [entry('same', 'tree', 4), entry(object === sha(2) ? 'old.ts' : 'new.ts')] } };
  });
  codePage(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(paths()).toContain('old.ts'); requests.length = 0;
  codePage('', 'dev', sha(9)); await vi.waitFor(() => expect(paths()).toContain('new.ts'));
  await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(requests.filter(r => new URL(r.url).pathname.endsWith('/git/trees/' + sha(4)))).toHaveLength(0);
  await search('shared.ts'); expect(paths()).toContain('same/shared.ts');
  await search('old.ts'); expect(paths()).not.toContain('old.ts');
});
it('a late commit-cache result cannot replace a newer branch', async () => {
  await storage.writeCommitTree(context, await readAuthScope());
  const entered = deferred<void>(), release = deferred<void>();
  const read = storage.readCommitTree;
  vi.spyOn(storage, 'readCommitTree').mockImplementation(async (current, scope) => {
    const result = await read(current, scope);
    if (current.commitSha === sha(1)) { entered.resolve(); await release.promise; }
    return result;
  });
  setHttpHandler(async ({ url }) => {
    const path = new URL(url).pathname;
    if (path === '/repos/example/repo') return { body: { id: 1, visibility: 'public' } };
    if (path.includes('/git/commits/')) return { body: { sha: sha(9), tree: { sha: sha(8) } } };
    return { body: { sha: sha(8), truncated: false, tree: [entry('new.ts')] } };
  });
  codePage(); const starting = startApplication();
  try {
    await entered.promise; codePage('', 'dev', sha(9));
    await vi.waitFor(() => expect(paths()).toContain('new.ts'));
  } finally { release.resolve(); app = await starting; }
  await search('new.ts'); expect(paths()).toContain('new.ts');
  expect(requests.filter(r => new URL(r.url).pathname.endsWith('/git/trees/' + sha(2)))).toHaveLength(0);
});
it('commit and block cache I/O failure still permits usable network-loaded paths', async () => {
  const read = blobStore.readBlob, write = blobStore.writeBlob;
  vi.spyOn(blobStore, 'readBlob').mockImplementation(async key => {
    if (key.startsWith('ogt:cache:v2:')) throw new Error('cache read unavailable');
    return read(key);
  });
  vi.spyOn(blobStore, 'writeBlob').mockImplementation(async (key, value) => {
    if (key.startsWith('ogt:cache:v2:')) throw new Error('cache write unavailable');
    return write(key, value);
  });
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('help.md'); expect(paths()).toContain('docs/help.md');
  expect(requests.filter(r => r.url.includes('/git/commits/'))).toHaveLength(1);
  expect(requests.filter(r => r.url.includes('/git/trees/'))).toHaveLength(1);
  expect([...blobStores.get('blobs')!.keys()].some(key => key.startsWith('ogt:cache:v2:'))).toBe(false);
});
it('startup reads only the active repository cache without enumerating other repositories', async () => {
  const otherKey = 'ogt:cache:v2:' + JSON.stringify(['tree', 2, sha(99), true, 'public']);
  blobStores.get('blobs')!.set(otherKey, 'another repository');
  const listValues = vi.spyOn(GM, 'listValues'), getValue = vi.spyOn(GM, 'getValue');
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(paths()).toContain('docs');
  expect(listValues).not.toHaveBeenCalled();
  expect(getValue.mock.calls.map(([key]) => key)).not.toContain(otherKey);
  expect(blobStores.get('blobs')!.get(otherKey)).toBe('another repository');
});
it('initial deep-file positioning never overrides a saved collapsed preference', async () => {
  await writeSettings({ ...defaultSettings, collapsed: true }); codePage('src/auth/file00.ts'); api();
  app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(root().querySelector('.shell')?.classList.contains('collapsed')).toBe(true);
  menus.get('OpsGitTrees: Open file navigation')!(); await settleTree();
  expect(paths()).toContain('src/auth/file00.ts');
});
it('leaving a repository for account settings restores the original layout', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  history.replaceState(null, '', '/settings/profile'); document.dispatchEvent(new Event('turbo:load'));
  await vi.waitFor(() => expect(document.querySelector('#opsgittrees')).toBeNull());
  expect(document.body.style.marginLeft).toBe('');
});
it('reattaches after GitHub replaces page nodes without losing the current search or index', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('auth'); root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); await settleTree();
  document.getElementById('opsgittrees')!.remove();
  codePage('src/auth/file00.ts'); document.dispatchEvent(new Event('turbo:load'));
  await vi.waitFor(() => expect(document.querySelector('#opsgittrees')).not.toBeNull());
  await vi.waitFor(() => expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('src/auth/file00.ts'));
  expect(query().value).toBe('auth'); expect(requests.filter(r => r.url.includes('/git/trees/'))).toHaveLength(1);
});

it('a Token configured in another tab is used for public API requests without an extra preference', async () => {
  values.set('ogt:settings:v1', { ...defaultSettings, useTokenForPublic: false }); codePage();
  setHttpHandler(async options => {
    if (options.headers?.Authorization !== 'Bearer public-test-token') return { status: 403, headers: 'x-ratelimit-remaining: 0\nx-ratelimit-reset: ' + Math.ceil(Date.now() / 1000 + 3600), body: {} };
    if (options.url.endsWith('/user')) return { body: { id: 1, login: 'api-user' } };
    if (options.url.endsWith('/repo')) return { body: { id: 1, visibility: 'public' } };
    if (options.url.includes('/git/commits/')) return { body: { sha: sha(1), tree: { sha: sha(2) } } };
    return { body: { sha: sha(2), truncated: false, tree: [entry('available.ts')] } };
  });
  app = await startApplication(); expect(status()).toContain('paused');
  const message = root().querySelector<HTMLElement>('.tree-message');
  expect(message?.hidden).toBe(false); expect(message?.textContent || '').toMatch(/rate limit/i);
  expect(root().querySelector<HTMLElement>('.tree-auth-hint')?.hidden).toBe(false);
  expect(root().querySelector<HTMLButtonElement>('.resume')?.disabled).toBe(true);
  await configureToken('public-test-token');
  await vi.waitFor(() => expect(paths()).toContain('available.ts'));
  expect(root().querySelector('.identity')?.textContent).toContain('@api-user');
  app.stop(); app = await startApplication();
  await vi.waitFor(() => expect(paths()).toContain('available.ts'));
  await clearToken();
  await vi.waitFor(() => expect(status()).toContain('paused'));
  expect(paths()).not.toContain('available.ts');
});
it('a quota notice preserves loaded paths and hides anonymous advice once a Token is present', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context });
  sidebar.setIndex({ ...data(), state: 'paused', reason: 'Request quota is low', canResume: true, resumeAt: Date.now() + 60000 }); await settleTree();
  const message = root().querySelector<HTMLElement>('.tree-message');
  expect(message?.textContent || '').toContain('Request quota is low'); expect(message?.hidden).toBe(false);
  expect(root().querySelector<HTMLElement>('.tree-retry-time')?.hidden).toBe(false);
  expect(viewport().getAttribute('aria-busy')).toBe('false');
  root().querySelector<HTMLButtonElement>('[data-path="docs"]')!.click(); await settleTree(); expect(paths()).toContain('docs/help.md');
  sidebar.setAuth({ id: 'token-user', login: 'api-user', authenticated: true });
  expect(root().querySelector<HTMLElement>('.tree-auth-hint')?.hidden).toBe(true);
  root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!.click();
  expect(root().querySelector<HTMLElement>('.tree-area')?.hidden).toBe(true);
});
it('a rate-limit retry stays disabled until the advertised recovery time', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(1800000000000);
    sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context });
    sidebar.setIndex({ entries: new Map(), children: new Map(), state: 'paused', pending: 0, reason: 'API rate limit reached', canResume: true, resumeAt: Date.now() + 60000 });
    const resume = root().querySelector<HTMLButtonElement>('.resume');
    expect(root().querySelector<HTMLElement>('.tree-message')?.hidden).toBe(false);
    expect(resume?.disabled).toBe(true); vi.advanceTimersByTime(59999); expect(resume?.disabled).toBe(true);
    vi.advanceTimersByTime(1); expect(resume?.disabled).toBe(false);
  } finally { vi.useRealTimers(); }
});

it('a local shortcut and page exit cannot overwrite another tab’s unrelated preferences', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  GM_setValue('ogt:settings:v1', { ...defaultSettings, shortcutsEnabled: false, width: 340 });
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyO', altKey: true, shiftKey: true }));
  window.dispatchEvent(new Event('pagehide'));
  await vi.waitFor(async () => expect(await readSettings()).toMatchObject({ collapsed: true, shortcutsEnabled: false, width: 340 }));
  app.stop(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(root().querySelector('.shell')!.classList.contains('collapsed')).toBe(true);
});

it('leaving an untouched tab does not roll back a newly saved global preference', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  GM_setValue('ogt:settings:v1', { ...defaultSettings, shortcutsEnabled: false });
  window.dispatchEvent(new Event('pagehide'));
  expect((await readSettings()).shortcutsEnabled).toBe(false);
});

it('browser Chinese, saved English and remote language changes preserve the current file search', async () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-CN', 'en-US']);
  codePage(); api(); app = await startApplication();
  await vi.waitFor(() => expect(status()).toContain('完整'));
  expect(query().placeholder).toBe('查找文件或路径…');
  expect(iconTheme().getAttribute('aria-label')).toBe('文件图标主题');
  expect([...iconTheme().options].map(option => option.textContent)).toEqual(['默认图标', 'Material Icon Theme', 'Atom Material Icons']);
  await search('auth');
  const before = [...paths()], requestCount = requests.length;
  const language = root().querySelector<HTMLSelectElement>('select')!;
  language.value = 'en'; language.dispatchEvent(new Event('change'));
  await vi.waitFor(async () => expect((await readSettings()).language).toBe('en'));
  expect(query().placeholder).toBe('Find a file or path…');
  expect(iconTheme().getAttribute('aria-label')).toBe('File icon theme'); expect(iconTheme().options[0]!.textContent).toBe('Default icons');
  expect(query().value).toBe('auth'); expect(paths()).toEqual(before);
  await writeSettings({ language: 'zh-CN' });
  await vi.waitFor(() => expect(query().placeholder).toBe('查找文件或路径…'));
  await vi.waitFor(() => expect(menus.has('OpsGitTrees：管理 Token…')).toBe(true));
  expect(menus.has('OpsGitTrees: Manage Token…')).toBe(false);
  expect(query().value).toBe('auth'); expect(paths()).toEqual(before); expect(requests).toHaveLength(requestCount);
  app.stop(); app = await startApplication();
  await vi.waitFor(() => expect(status()).toContain('完整'));
  expect(query().value).toBe('auth'); expect(root().querySelector<HTMLSelectElement>('select')!.value).toBe('zh-CN');
});

it.each(['material', 'atom'] as const)('selecting %s icon theme reloads instead of repainting and keeps the current filtered view', async theme => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 24, anchorPath: 'docs/help.md', anchorOffset: 0 }, search: null }); await settleTree();
  await search('auth'); root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); await settleTree();
  viewport().scrollTop = 240; viewport().dispatchEvent(new Event('scroll')); await vi.waitFor(() => expect(paths()).toContain('src/auth/file30.ts'));
  sidebar.setCurrentPath('src/auth/file10.ts'); await settleTree();
  const file = root().querySelector<HTMLAnchorElement>('[data-path="src/auth/file10.ts"]')!; file.focus();
  const before = sidebar.getView(), beforePaths = paths(), beforeIcon = iconMarkup('src/auth/file10.ts'), requestCount = requests.length;
  let visibleChanges = 0, viewChanges = 0; const settingsChanges: string[] = [];
  sidebar.onVisiblePaths(() => { visibleChanges++; }); sidebar.onViewChange(() => { viewChanges++; }); sidebar.onSettingsChange(next => settingsChanges.push(next.iconTheme));
  iconTheme().value = theme; iconTheme().dispatchEvent(new Event('change'));
  expect(root().querySelector('.icon-theme-status')!.textContent).toMatch(/Reloading|重新加载/);
  expect(iconMarkup('src/auth/file10.ts')).toBe(beforeIcon);
  expect(root().querySelector('[data-path="src/auth/file10.ts"]')).toBe(file); expect(root().activeElement).toBe(file);
  expect(file.getAttribute('aria-selected')).toBe('true'); expect(file.href).toBe('https://github.com/example/repo/blob/main/src/auth/file10.ts');
  expect(sidebar.getView()).toEqual(before); expect(paths()).toEqual(beforePaths); expect(query().value).toBe('auth'); expect(viewport().scrollTop).toBe(240);
  iconTheme().value = 'default'; iconTheme().dispatchEvent(new Event('change'));
  expect(iconMarkup('src/auth/file10.ts')).toBe(beforeIcon); expect(settingsChanges).toEqual([theme, 'default']);
  expect(visibleChanges).toBe(0); expect(viewChanges).toBe(0); expect(requests).toHaveLength(requestCount);
});

it('remote icon notifications update the control and request a reload without changing layout or reading state', async () => {
  const reload = vi.spyOn(pageNavigation, 'reload').mockImplementation(() => {});
  codePage('src/auth/file10.ts'); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('auth'); viewport().scrollTop = 240; viewport().dispatchEvent(new Event('scroll')); await vi.waitFor(() => expect(paths()).toContain('src/auth/file30.ts'));
  const file = root().querySelector<HTMLAnchorElement>('[data-path="src/auth/file10.ts"]')!; file.focus();
  const beforePaths = paths(), beforeIcon = iconMarkup('src/auth/file10.ts'), requestCount = requests.length;
  const width = document.querySelector<HTMLElement>('#opsgittrees')!.style.width;
  GM_setValue('ogt:settings:v1', { ...await readSettings(), iconTheme: 'material' });
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  expect(iconTheme().value).toBe('material');
  expect(iconMarkup('src/auth/file10.ts')).toBe(beforeIcon); expect(root().querySelector('[data-path="src/auth/file10.ts"]')).toBe(file);
  expect(root().activeElement).toBe(file); expect(file.getAttribute('aria-selected')).toBe('true');
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.style.width).toBe(width);
  expect(paths()).toEqual(beforePaths); expect(query().value).toBe('auth'); expect(viewport().scrollTop).toBe(240);
  GM_setValue('ogt:settings:v1', { ...await readSettings(), iconTheme: 'future-theme' });
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
  expect(iconTheme().value).toBe('default');
  expect(iconMarkup('src/auth/file10.ts')).toBe(beforeIcon); expect(root().activeElement).toBe(file);
  expect(paths()).toEqual(beforePaths); expect(viewport().scrollTop).toBe(240); expect(requests).toHaveLength(requestCount);
});
it('remote sidebar position notifications move the live layout without replacing the tree or reading state', async () => {
  codePage('src/auth/file10.ts'); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('auth'); viewport().scrollTop = 240; viewport().dispatchEvent(new Event('scroll'));
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  await vi.waitFor(() => expect(viewport().scrollTop).toBe(240));
  const file = root().querySelector<HTMLAnchorElement>('[data-path="src/auth/file10.ts"]')!; file.focus();
  const beforePaths = paths(), requestCount = requests.length;
  GM_setValue('ogt:settings:v1', { ...await readSettings(), side: 'right' });
  await vi.waitFor(() => expect(root().querySelectorAll<HTMLSelectElement>('.settings select')[2]!.value).toBe('right'));
  const host = document.querySelector<HTMLElement>('#opsgittrees')!;
  expect(host.style.left).toBe(''); expect(host.style.right).toBe('0px'); expect(document.body.style.marginRight).toBe('calc(288px)');
  expect(root().querySelector('[data-path="src/auth/file10.ts"]')).toBe(file); expect(root().activeElement).toBe(file);
  expect(paths()).toEqual(beforePaths); expect(query().value).toBe('auth');
  expect(viewport().scrollTop).toBe(240); expect(requests).toHaveLength(requestCount);
});

it('a remote theme change while collapsed does not repaint the replacement index before reload', async () => {
  const initial = new TreeIndex(); initial.add([entry('initial.ts')]);
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(initial.view('complete')); await settleTree();
  const defaultIcon = iconMarkup('initial.ts');
  sidebar.setCollapsed(true);
  sidebar.setIndex(new TreeIndex().view('loading')); await settleTree();
  sidebar.setSettings({ ...defaultSettings, collapsed: true, iconTheme: 'atom' });
  const replacement = new TreeIndex(); replacement.add([entry('replacement.ts')]); sidebar.setIndex(replacement.view('complete')); await settleTree();
  sidebar.setCollapsed(false); await settleTree();
  expect(paths()).toEqual(['replacement.ts']); expect(iconTheme().value).toBe('atom');
  expect(iconMarkup('replacement.ts')).not.toBe(defaultIcon);
  expect(root().querySelector('.icon-theme-status')!.textContent).toMatch(/Reloading|重新加载/);
});

it('an immediate icon choice survives an older acknowledgement, concurrent preference changes and refresh', async () => {
  const firstStarted = deferred<void>(), nextStarted = deferred<void>(), releaseFirst = deferred<void>(), releaseNext = deferred<void>();
  const original = GM.setValue; let writes = 0;
  vi.spyOn(GM, 'setValue').mockImplementation(async (key, value) => {
    if (key === 'ogt:settings:v1') {
      if (++writes === 1) { firstStarted.resolve(); await releaseFirst.promise; }
      else if (writes === 3) { nextStarted.resolve(); await releaseNext.promise; }
    }
    await original(key, value);
  });
  codePage('src/auth/file10.ts'); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  await search('auth'); viewport().scrollTop = 240; viewport().dispatchEvent(new Event('scroll')); await vi.waitFor(() => expect(paths()).toContain('src/auth/file30.ts'));
  const beforePaths = paths(), defaultIcon = iconMarkup('src/auth/file10.ts'), requestCount = requests.length;
  root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!.click(); iconTheme().focus();
  const reload = vi.spyOn(pageNavigation, 'reload').mockImplementation(() => {});
  const submit = vi.spyOn(settings, 'writeSettings'); let concurrent: Promise<void> | undefined;
  try {
    iconTheme().value = 'material'; iconTheme().dispatchEvent(new Event('change'));
    expect(submit).toHaveBeenLastCalledWith({ iconTheme: 'material' }); await firstStarted.promise;
    expect(iconMarkup('src/auth/file10.ts')).toBe(defaultIcon); expect(reload).not.toHaveBeenCalled();
    iconTheme().value = 'atom'; iconTheme().dispatchEvent(new Event('change'));
    expect(root().activeElement).toBe(iconTheme()); expect(reload).not.toHaveBeenCalled();
    concurrent = writeSettings({ width: 340, shortcutsEnabled: false }); releaseFirst.resolve(); await concurrent; await nextStarted.promise;
    expect(submit).toHaveBeenLastCalledWith({ iconTheme: 'atom' }); expect(iconTheme().value).toBe('atom');
    expect(document.querySelector<HTMLElement>('#opsgittrees')!.style.width).toBe('340px');
  } finally {
    releaseFirst.resolve(); releaseNext.resolve(); await concurrent;
    await vi.waitFor(async () => expect(await readSettings()).toEqual({ collapsed: false, width: 340, side: 'left', shortcutsEnabled: false, language: 'auto', iconTheme: 'atom' }));
  }
  await vi.waitFor(() => expect(reload).toHaveBeenCalled());
  root().querySelector<HTMLButtonElement>('[aria-label="Close navigation settings"]')!.click();
  expect(query().value).toBe('auth'); expect(paths()).toEqual(beforePaths); expect(viewport().scrollTop).toBe(240); expect(requests).toHaveLength(requestCount);
  app.stop(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(iconTheme().value).toBe('atom'); expect(iconMarkup('src/auth/file10.ts')).not.toBe(defaultIcon);
  expect(query().value).toBe('auth'); expect(paths()).toEqual(beforePaths); expect(viewport().scrollTop).toBe(240);
  expect(root().querySelector('.current')?.getAttribute('data-path')).toBe('src/auth/file10.ts');
});

it('an existing API failure is translated without another request when switching language', async () => {
  codePage(); setHttpHandler(async () => ({ status: 404, body: {} })); app = await startApplication();
  const language = root().querySelector<HTMLSelectElement>('select')!, requestCount = requests.length;
  language.value = 'zh-CN'; language.dispatchEvent(new Event('change'));
  expect(status()).toContain('仓库或对象不存在'); expect(status()).toContain('失败');
  language.value = 'en'; language.dispatchEvent(new Event('change'));
  expect(status()).toContain('Repository or object not found'); expect(requests).toHaveLength(requestCount);
});

it.each([[200, 'success'], [404, 'error']] as const)('repository check HTTP %i reports inside the Token dialog', async (httpStatus, kind) => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  if (httpStatus === 404) setHttpHandler(async () => ({ status: 404, body: {} }));
  root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!.click();
  root().querySelector<HTMLButtonElement>('[aria-label="Open Token configuration dialog"]')!.click();
  const dialog = document.querySelector('#opsgittrees-credentials')!.shadowRoot!;
  [...dialog.querySelectorAll('button')].find(button => button.textContent === 'Check current repository')!.click();
  await vi.waitFor(() => expect(dialog.querySelector('.result')?.getAttribute('data-kind')).toBe(kind));
  expect(dialog.querySelector('.result')!.textContent).toContain(httpStatus === 200 ? 'Repository read access verified' : 'Repository or object not found');
  expect(dialog.querySelector<HTMLElement>('.result')!.hidden).toBe(false);
  expect(root().querySelector('.connection-status')!.textContent).toBe('');
});

it('closing the Token dialog cancels a repository check and its late response cannot update a reopened dialog', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  const reply = deferred<{ body: unknown }>(); setHttpHandler(() => reply.promise);
  root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!.click();
  root().querySelector<HTMLButtonElement>('[aria-label="Open Token configuration dialog"]')!.click();
  const dialog = document.querySelector('#opsgittrees-credentials')!.shadowRoot!;
  const before = requests.length;
  [...dialog.querySelectorAll('button')].find(button => button.textContent === 'Check current repository')!.click();
  await vi.waitFor(() => expect(requests.length).toBe(before + 1));
  dialog.querySelector<HTMLButtonElement>('.close')!.click();
  root().querySelector<HTMLButtonElement>('[aria-label="Open Token configuration dialog"]')!.click();
  reply.resolve({ body: { id: 1, visibility: 'public' } });
  await new Promise(done => setTimeout(done, 0));
  const reopened = document.querySelector('#opsgittrees-credentials')!.shadowRoot!;
  expect(reopened.querySelector<HTMLElement>('.result')!.hidden).toBe(true);
  expect(requests).toHaveLength(before + 1);
});

it('the header settings round trip keeps the filtered tree and its reading position', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  await search('auth');
  root().querySelector('[data-path="src/auth"] svg')!.dispatchEvent(new MouseEvent('click', { bubbles: true })); await settleTree();
  viewport().scrollTop = 48; viewport().dispatchEvent(new Event('scroll')); await new Promise(done => setTimeout(done, 0));
  const before = sidebar.getView();
  root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!.click();
  expect(viewport().hidden).toBe(true);
  root().querySelector<HTMLButtonElement>('button[aria-label="Close navigation settings"]')!.click();
  expect(viewport().hidden).toBe(false); expect(query().value).toBe('auth');
  expect(root().querySelector<HTMLElement>('.search-bar')!.hidden).toBe(false);
  expect(sidebar.getView()).toEqual(before); expect(viewport().scrollTop).toBe(48);
});
it('switching sidebar side preserves the live tree, focus and reading state without replacing rows', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  await search('auth'); root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); await settleTree();
  viewport().scrollTop = 48; viewport().dispatchEvent(new Event('scroll')); await settleTree(); await vi.waitFor(() => expect(sidebar!.getView().search?.view.scrollTop).toBe(48));
  const file = root().querySelector<HTMLAnchorElement>('[data-path="src/auth/file10.ts"]')!; file.focus();
  const before = sidebar.getView(), beforePaths = paths(), requestCount = requests.length;
  const submitted: Settings['side'][] = []; sidebar.onSettingsChange(next => submitted.push(next.side));
  const settingsButton = root().querySelector<HTMLButtonElement>('[aria-label="Open navigation settings"]')!; settingsButton.click();
  const side = root().querySelectorAll<HTMLSelectElement>('.settings select')[2]!;
  side.value = 'right'; side.dispatchEvent(new Event('change'));
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.style.left).toBe('');
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.style.right).toBe('0px');
  expect(root().querySelector('[data-path="src/auth/file10.ts"]')).toBe(file);
  expect(root().activeElement).toBe(file); expect(sidebar.getView()).toEqual(before); expect(paths()).toEqual(beforePaths);
  expect(query().value).toBe('auth'); expect(viewport().scrollTop).toBe(48); expect(requests).toHaveLength(requestCount); expect(submitted).toEqual(['right']);
});
it('right-side resize follows visual direction and collapsed rail stays on the right', () => {
  sidebar = mountSidebar(defaultSettings);
  const resize = root().querySelector<HTMLElement>('.resize')!;
  const side = root().querySelectorAll<HTMLSelectElement>('.settings select')[2]!;
  side.value = 'right'; side.dispatchEvent(new Event('change'));
  const changes: number[] = []; sidebar.onSettingsChange(next => changes.push(next.width));
  resize.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  expect(changes).toEqual([300]);
  sidebar.setCollapsed(true);
  expect(root().querySelector('.rail')?.textContent).toBe('‹ FILES');
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.dataset.side).toBe('right');
});
it('reuses unaffected tree rows when a directory is expanded and collapsed', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  const docs = root().querySelector<HTMLElement>('[data-path="docs"]')!;
  const source = root().querySelector<HTMLButtonElement>('[data-path="src"]')!;
  source.click(); await settleTree();
  expect(root().querySelector<HTMLElement>('[data-path="docs"]')).toBe(docs);
  source.click(); await settleTree();
  expect(root().querySelector<HTMLElement>('[data-path="docs"]')).toBe(docs);
});
it.each(['browsing', 'search'] as const)('does not traverse or save the %s tree when same-frame folder toggles cancel', async mode => {
  const index = data();
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(index); await settleTree();
  if (mode === 'search') await search('auth');
  const before = sidebar.getView(), children = vi.spyOn(index.children, 'get'), save = vi.fn();
  sidebar.onViewChange(save);
  const path = mode === 'search' ? 'src' : 'docs';
  const folder = root().querySelector<HTMLButtonElement>('[data-path="' + path + '"]')!;
  folder.click(); folder.click(); await settleTree();
  expect(children).not.toHaveBeenCalled(); expect(save).not.toHaveBeenCalled();
  expect(folder.getAttribute('aria-expanded')).toBe(String(mode === 'search')); expect(sidebar.getView()).toEqual(before);
});
it('ignores a programmatic scroll clamped to the viewport bounds but saves a user scroll', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  const element = viewport();
  let offset = 0;
  Object.defineProperty(element, 'scrollTop', { get: () => offset, set: (top: number) => { offset = Math.min(top, 24); } });
  const changes = vi.fn(); sidebar.onViewChange(changes);
  sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 48, anchorPath: 'src', anchorOffset: 0 }, search: null });
  expect(element.scrollTop).toBe(24);
  element.dispatchEvent(new Event('scroll')); await settleTree();
  expect(changes).not.toHaveBeenCalled();
  element.scrollTop = 0; element.dispatchEvent(new Event('scroll')); await settleTree();
  expect(changes).toHaveBeenCalledTimes(1);
});
it('keeps a child expansion queued in the same frame as its parent closes', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data());
  const parent = root().querySelector<HTMLButtonElement>('[data-path="src"]')!;
  parent.click(); await settleTree();
  root().querySelector<HTMLButtonElement>('[data-path="src/auth"]')!.click(); parent.click(); await settleTree();
  expect(paths()).toEqual(['docs', 'src']); expect(sidebar.getView().browsing.expanded).toEqual(['src/auth']);
  parent.click(); await settleTree();
  expect(paths()).toContain('src/auth/file00.ts');
});
it('saves the last folder toggle on pagehide before its frame paints', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  root().querySelector<HTMLButtonElement>('[data-path="docs"]')!.click();
  window.dispatchEvent(new Event('pagehide'));
  expect(paths()).not.toContain('docs/help.md');
  expect((await readView(context, await readAuthScope()))?.browsing.expanded).toEqual(['docs']);
});
it('does not rewrite reading state on every folder toggle', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  const writes = vi.spyOn(values, 'set'), viewWrites = () => writes.mock.calls.filter(([key]) => String(key).startsWith('ogt:data:v1:["view"'));
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  try {
    root().querySelector<HTMLButtonElement>('[data-path="docs"]')!.click();
    await vi.advanceTimersByTimeAsync(400);
    expect(paths()).toContain('docs/help.md'); expect(viewWrites()).toEqual([]);
  } finally { vi.useRealTimers(); }
  window.dispatchEvent(new Event('pagehide'));
  await vi.waitFor(async () => expect((await readView(context, await readAuthScope()))?.browsing.expanded).toEqual(['docs']));
  expect(viewWrites()).toHaveLength(1);
});
it('keeps the scroll anchor and window when a single row is inserted above it in a long tree', async () => {
  const index = new TreeIndex();
  index.add([entry('a', 'tree'), entry('a/one.ts'), ...Array.from({ length: 9_999 }, (_, i) => entry('file' + String(i).padStart(4, '0') + '.ts'))]);
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(index.view('complete')); await settleTree();
  viewport().scrollTop = 126; viewport().dispatchEvent(new Event('scroll')); await settleTree();
  expect(sidebar.getView().browsing).toMatchObject({ anchorPath: 'file0004.ts', anchorOffset: 6 });
  const folder = root().querySelector<HTMLButtonElement>('[data-path="a"]')!;
  folder.click(); await settleTree();
  expect(viewport().scrollTop).toBe(150); expect(paths()).toContain('a/one.ts');
  expect(root().querySelector<HTMLElement>('.canvas')!.style.height).toBe('240024px');
  expect(paths().length).toBeLessThan(50);
  folder.click(); await settleTree();
  expect(viewport().scrollTop).toBe(126); expect(paths()).not.toContain('a/one.ts');
});

it.each(['default', 'material', 'atom'] as const)('coalesces rapid folder toggles with %s icons and bounds rendered rows while scrolling', async theme => {
  const index = new TreeIndex();
  index.add([entry('a', 'tree'), ...Array.from({ length: 1000 }, (_, i) => entry('a/file' + String(i).padStart(4, '0') + '.ts')), entry('z', 'tree'), entry('z/last.ts')]);
  sidebar = mountSidebar({ ...defaultSettings, iconTheme: theme }); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(index.view('complete')); await settleTree();
  const folder = root().querySelector<HTMLButtonElement>('[data-path="a"]')!, icon = folder.querySelector('.file-icon');
  folder.focus(); const requestCount = requests.length;
  for (let i = 0; i < 31; i++) folder.click();
  await settleTree();
  expect(folder.getAttribute('aria-expanded')).toBe('true'); expect(paths()).toContain('a/file0000.ts');
  expect(root().activeElement).toBe(folder); expect(root().querySelector('[data-path="a"]')).toBe(folder);
  expect(root().querySelectorAll('.tree-row').length).toBeLessThan(150);
  viewport().scrollTop = 20000; viewport().dispatchEvent(new Event('scroll')); await settleTree();
  expect(paths()).toContain('a/file0833.ts'); expect(paths()).not.toContain('a/file0000.ts');
  expect(root().querySelectorAll('.tree-row').length).toBeLessThan(150);
  const file = root().querySelector<HTMLAnchorElement>('[data-path="a/file0833.ts"]')!;
  expect(file.href).toBe('https://github.com/example/repo/blob/main/a/file0833.ts');
  viewport().scrollTop = 0; viewport().dispatchEvent(new Event('scroll')); await settleTree();
  const reopened = root().querySelector<HTMLButtonElement>('[data-path="a"]')!;
  reopened.click(); await settleTree();
  expect(paths()).toEqual(['a', 'z']); expect(sidebar.getView().browsing.expanded).not.toContain('a');
  expect(root().querySelector<HTMLElement>('.canvas')!.style.height).toBe('48px');
  expect(requests).toHaveLength(requestCount); expect(icon?.isConnected).toBe(false);
});

it('footer position button flips docking side and submits the global setting', () => {
  sidebar = mountSidebar(defaultSettings);
  const changes: Settings['side'][] = []; sidebar.onSettingsChange(next => changes.push(next.side));
  const footer = root().querySelector<HTMLElement>('.footer')!;
  const collapse = root().querySelector<HTMLButtonElement>('[aria-label="Collapse file navigation"]')!;
  const switchSide = root().querySelector<HTMLButtonElement>('[aria-label="Move sidebar to right"]')!;
  expect([...footer.children]).toEqual([collapse, footer.querySelector('.footer-info'), switchSide]);
  expect(switchSide).not.toBeNull();
  expect(switchSide!.querySelector('svg rect')?.getAttribute('x')).toBe('3');
  expect(switchSide!.querySelector('svg path')?.getAttribute('d')).toBe('M15 3v18');
  switchSide!.click();
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.dataset.side).toBe('right');
  expect(document.body.style.marginRight).toBe('calc(288px)');
  const switchLeft = root().querySelector<HTMLButtonElement>('[aria-label="Move sidebar to left"]');
  expect(switchLeft).not.toBeNull();
  expect(switchLeft!.querySelector('svg rect')?.getAttribute('x')).toBe('3');
  expect(switchLeft!.querySelector('svg path')?.getAttribute('d')).toBe('M9 3v18');
  switchLeft!.click();
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.dataset.side).toBe('left');
  expect(document.body.style.marginLeft).toBe('calc(288px)');
  expect(changes).toEqual(['right', 'left']);
});
it('footer side button keeps its destination label in the selected language', () => {
  sidebar = mountSidebar(defaultSettings);
  setLanguage('zh-CN');
  expect(root().querySelector<HTMLButtonElement>('[aria-label="将侧栏移至右侧"]')).not.toBeNull();
  root().querySelector<HTMLButtonElement>('[aria-label="将侧栏移至右侧"]')!.click();
  expect(root().querySelector<HTMLButtonElement>('[aria-label="将侧栏移至左侧"]')).not.toBeNull();
  setLanguage('en');
  expect(root().querySelector<HTMLButtonElement>('[aria-label="Move sidebar to left"]')).not.toBeNull();
});

it('sidebar side changes persist through the settings controller and refresh', async () => {
  codePage(); api(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  const switchSide = root().querySelector<HTMLButtonElement>('[aria-label="Move sidebar to right"]')!;
  switchSide.click();
  await vi.waitFor(async () => expect((await readSettings()).side).toBe('right'));
  expect(root().querySelectorAll<HTMLSelectElement>('.settings select')[2]!.value).toBe('right');
  app.stop(); app = await startApplication(); await vi.waitFor(() => expect(status()).toContain('Complete'));
  expect(document.querySelector<HTMLElement>('#opsgittrees')!.dataset.side).toBe('right');
  expect(root().querySelectorAll<HTMLSelectElement>('.settings select')[2]!.value).toBe('right');
});
it('settings clear directory caches without losing the live filtered tree or saved reading state', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  await search('auth'); viewport().scrollTop = 48;
  const before = sidebar.getView(), beforePaths = paths(), scope = await readAuthScope();
  await writeView(context, scope, before);
  await storage.writeCommitTree(context, scope);
  await storage.writeTreeBlock(context, scope, context.rootTreeSha, true, { sha: context.rootTreeSha, truncated: false, tree: [entry('cached.ts')] });
  values.set('ogt:data:v1:' + JSON.stringify(['tree', 2, sha(99), 'public']), 'legacy directory cache');
  root().querySelector<HTMLButtonElement>('.settings-toggle')!.click();
  await vi.waitFor(() => expect(root().querySelector('.cache-count')!.textContent).toContain('3'));
  setLanguage('zh-CN');
  expect(root().querySelector('.clear-directory-cache')!.textContent).toBe('清理目录缓存');
  expect(root().querySelector('.cache-count')!.textContent).toContain('3');
  root().querySelector<HTMLButtonElement>('.clear-directory-cache')!.click();
  await vi.waitFor(() => expect(root().querySelector('.cache-count')!.textContent).toContain('0'));
  expect(await storage.countDirectoryCache()).toBe(0); expect(await readView(context, scope)).toEqual(before);
  expect(root().querySelector('.cache-status')!.textContent).toContain('已清理');
  root().querySelector<HTMLButtonElement>('.settings-toggle')!.click();
  expect(query().value).toBe('auth'); expect(sidebar.getView()).toEqual(before); expect(paths()).toEqual(beforePaths);
});

it('a failed manual clear reports the failure and keeps the remaining cache count', async () => {
  const scope = await readAuthScope(); await storage.writeCommitTree(context, scope);
  sidebar = mountSidebar(defaultSettings);
  root().querySelector<HTMLButtonElement>('.settings-toggle')!.click();
  const clear = root().querySelector<HTMLButtonElement>('.clear-directory-cache')!;
  await vi.waitFor(() => expect(clear.disabled).toBe(false));
  vi.spyOn(blobStore, 'deleteBlob').mockRejectedValueOnce(new Error('Storage deletion denied'));
  clear.click(); expect(clear.disabled).toBe(true);
  await vi.waitFor(() => expect(root().querySelector('.cache-status')!.textContent).toMatch(/failed/i));
  expect(root().querySelector('.cache-count')!.textContent).toContain('1');
  expect(clear.disabled).toBe(false); expect(await storage.countDirectoryCache()).toBe(1);
});

it('a cache-count failure does not claim zero or prevent a later manual clear', async () => {
  const scope = await readAuthScope(); await storage.writeCommitTree(context, scope);
  vi.spyOn(GM, 'listValues').mockRejectedValueOnce(new Error('Cache listing unavailable'));
  sidebar = mountSidebar(defaultSettings);
  root().querySelector<HTMLButtonElement>('.settings-toggle')!.click();
  await vi.waitFor(() => expect(root().querySelector('.cache-count')!.textContent).toMatch(/could not count/i));
  const clear = root().querySelector<HTMLButtonElement>('.clear-directory-cache')!;
  expect(clear.disabled).toBe(false); clear.click();
  await vi.waitFor(() => expect(root().querySelector('.cache-count')!.textContent).toContain('0'));
  expect(await storage.countDirectoryCache()).toBe(0);
});


it('on-demand search keeps active filters visible and Escape restores browsing before closing', async () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(data()); await settleTree();
  sidebar.restoreView({ browsing: { expanded: ['docs'], scrollTop: 24, anchorPath: 'docs/help.md', anchorOffset: 0 }, search: null }); await settleTree();
  const bar = root().querySelector<HTMLElement>('.search-bar')!;
  expect(bar.hidden).toBe(true);
  sidebar.focusSearch(); expect(bar.hidden).toBe(false); expect(root().activeElement).toBe(query());
  await search('auth');
  const toggle = root().querySelector<HTMLButtonElement>('button[aria-label="Find a file or path"]')!;
  toggle.click(); expect(bar.hidden).toBe(false); expect(query().value).toBe('auth');
  query().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await settleTree();
  expect(query().value).toBe(''); expect(sidebar.getView().search).toBeNull();
  expect(paths()).toContain('docs/help.md'); expect(viewport().scrollTop).toBe(24); expect(bar.hidden).toBe(false);
  query().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  expect(bar.hidden).toBe(true); expect(root().activeElement).toBe(toggle);
  toggle.click(); expect(bar.hidden).toBe(false); expect(root().activeElement).toBe(query());
  toggle.click(); expect(bar.hidden).toBe(true);
});

it('repository navigation follows code and empty contexts and clears stale unresolved links', () => {
  sidebar = mountSidebar(defaultSettings); sidebar.setContext({ kind: 'code', context });
  const links = () => [...root().querySelectorAll<HTMLAnchorElement>('.repository-bar a[href]')].map(link => ({ text: link.textContent, href: link.getAttribute('href') }));
  expect(links()).toEqual([{ text: 'example', href: '/example' }, { text: 'repo', href: '/example/repo' }]);
  sidebar.setContext({ kind: 'code', context: { ...context, owner: 'another-org', repo: 'another-repo', refName: 'feature/navigation' } });
  setLanguage('zh-CN');
  expect(links()).toEqual([{ text: 'another-org', href: '/another-org' }, { text: 'another-repo', href: '/another-org/another-repo' }]);
  sidebar.setContext({ kind: 'empty', owner: 'another-org', repo: 'empty-repo' });
  expect(links()).toEqual([{ text: 'another-org', href: '/another-org' }, { text: 'empty-repo', href: '/another-org/empty-repo' }]);
  sidebar.setContext({ kind: 'unresolved', message: 'Resolving repository' });
  expect(links()).toEqual([]);
});

it('an older settings acknowledgement cannot re-collapse a sidebar that was just reopened', async () => {
  const firstStarted = deferred<void>(), secondStarted = deferred<void>(), releaseFirst = deferred<void>(), releaseSecond = deferred<void>();
  const original = GM.setValue; let writes = 0;
  vi.spyOn(GM, 'setValue').mockImplementation(async (key, value) => {
    if (key === 'ogt:settings:v1') {
      if (++writes === 1) { firstStarted.resolve(); await releaseFirst.promise; }
      else if (writes === 2) { secondStarted.resolve(); await releaseSecond.promise; }
    }
    await original(key, value);
  });
  codePage(); api(); app = await startApplication();
  root().querySelector<HTMLButtonElement>('[aria-label="Collapse file navigation"]')!.click();
  window.dispatchEvent(new Event('pagehide')); await firstStarted.promise;
  try {
    root().querySelector<HTMLButtonElement>('[aria-label="Open file navigation"]')!.click();
    window.dispatchEvent(new Event('pagehide')); releaseFirst.resolve(); await secondStarted.promise;
    expect(root().querySelector('.shell')!.classList.contains('collapsed')).toBe(false);
  } finally {
    releaseFirst.resolve(); releaseSecond.resolve();
    await vi.waitFor(async () => expect((await readSettings()).collapsed).toBe(false));
  }
});
