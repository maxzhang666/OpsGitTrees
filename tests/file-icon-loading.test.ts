import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import manifest from '../src/file-icon-themes/manifest.json';
import { context, entry, settleTree } from './fixtures';
import type { FileIconTheme, SidebarHandle } from '../src/types';
import type * as GmModule from './gm';
import type * as FileIconsModule from '../src/file-icons';
import type { Reply } from './gm';
import { TreeIndex } from '../src/tree-index';

const material = readFileSync(resolve('src/file-icon-themes/material.json'), 'utf8');
const atom = readFileSync(resolve('src/file-icon-themes/atom.json'), 'utf8');
let gm: typeof GmModule;
let icons: typeof FileIconsModule;
let sidebar: SidebarHandle | undefined;
beforeEach(async () => {
  // Cold-load tests must reload module-owned themes; static imports retain earlier cases' state.
  vi.resetModules(); vi.stubGlobal('crypto', webcrypto);
  gm = await import('./gm'); gm.resetGM();
  icons = await import('../src/file-icons');
});
afterEach(() => { sidebar?.destroy(); sidebar = undefined; });
const artwork = (theme: 'default' | 'material' | 'atom') => icons.fileIcon(entry('package.json'), theme).innerHTML;
async function mount(theme: FileIconTheme = 'default') {
  const { mountSidebar } = await import('../src/sidebar');
  sidebar = mountSidebar({ collapsed: false, width: 280, side: 'left', shortcutsEnabled: true, language: 'en', iconTheme: theme });
  const index = new TreeIndex(); index.add([entry('src', 'tree'), entry('src/package.json')]);
  sidebar.setContext({ kind: 'code', context }); sidebar.setIndex(index.view('complete')); sidebar.setCurrentPath('src/package.json');
  await settleTree(); return { handle: sidebar, root: document.querySelector('#opsgittrees')!.shadowRoot! };
}

it('renders default icons without network and keeps unloaded themes usable while one selected request is pending', async () => {
  await icons.loadFileIconTheme('default'); expect(gm.requests).toHaveLength(0);
  const reply = gm.deferred<Reply>(); gm.setHttpHandler(() => reply.promise);
  const plain = artwork('default'), first = icons.loadFileIconTheme('material'), second = icons.loadFileIconTheme('material');
  expect(first).toBe(second); expect(artwork('material')).toBe(plain);
  await vi.waitFor(() => expect(gm.requests).toHaveLength(1));
  const request = gm.requests[0]!;
  expect(request.url).toBe('https://cdn.jsdelivr.net/gh/maxzhang666/OpsGitTrees@' + manifest.revision + '/src/file-icon-themes/material.json');
  expect(request.anonymous).toBe(true); expect(request.redirect).toBe('error'); expect(request.timeout).toBeGreaterThan(0);
  expect(request.headers).toEqual({ Accept: 'application/json' }); expect(request.cookie).toBeUndefined();
  reply.resolve({ body: material }); expect(await first).toBe(true);
  expect(artwork('material')).not.toBe(plain); expect(artwork('atom')).toBe(plain);
  expect(gm.values.get('ogt:icons:v1:material')).toEqual({ sha256: manifest.themes.material.sha256, text: material });
});

it('uses a matching verified cache offline without a request', async () => {
  gm.values.set('ogt:icons:v1:material', { sha256: manifest.themes.material.sha256, text: material });
  expect(await icons.loadFileIconTheme('material')).toBe(true);
  expect(artwork('material')).not.toBe(artwork('default')); expect(gm.requests).toHaveLength(0);
});

it('restores a saved initial theme from verified cache without blocking tree creation', async () => {
  gm.values.set('ogt:icons:v1:material', { sha256: manifest.themes.material.sha256, text: material });
  const { root } = await mount('material');
  const row = root.querySelector<HTMLElement>('[data-path="src/package.json"]')!;
  expect(row).not.toBeNull();
  await vi.waitFor(() => expect(row.querySelector('.file-icon')!.innerHTML).not.toBe(artwork('default')));
  expect(root.querySelectorAll<HTMLSelectElement>('select')[1]!.value).toBe('material');
  expect(gm.requests).toHaveLength(0);
});

it.each(['old-version', 'changed-content'])('replaces %s cache with verified current data', async kind => {
  gm.values.set('ogt:icons:v1:material', { sha256: kind === 'old-version' ? '0'.repeat(64) : manifest.themes.material.sha256, text: kind === 'changed-content' ? material.replace('svg', 'xxx') : material });
  gm.setHttpHandler(async () => ({ body: material }));
  expect(await icons.loadFileIconTheme('material')).toBe(true); expect(gm.requests).toHaveLength(1);
  expect(artwork('material')).not.toBe(artwork('default'));
  expect(gm.values.get('ogt:icons:v1:material')).toEqual({ sha256: manifest.themes.material.sha256, text: material });
});

it.each(['http', 'redirect', 'modified-svg', 'oversized', 'timeout'])('keeps defaults and no bad cache on %s failure, then permits an explicit later retry', async failure => {
  gm.setHttpHandler(async () => {
    if (failure === 'timeout') throw new DOMException('Timed out', 'TimeoutError');
    return { body: failure === 'modified-svg' ? material.replace('svg', 'xxx') : failure === 'oversized' ? material + ' ' : material, status: failure === 'http' ? 503 : 200, finalUrl: failure === 'redirect' ? 'https://example.com/theme.json' : undefined };
  });
  expect(await icons.loadFileIconTheme('material')).toBe(false); expect(artwork('material')).toBe(artwork('default'));
  expect(gm.values.has('ogt:icons:v1:material')).toBe(false); expect(gm.requests).toHaveLength(1);
  gm.setHttpHandler(async () => ({ body: material }));
  expect(await icons.loadFileIconTheme('material')).toBe(true); expect(artwork('material')).not.toBe(artwork('default'));
});

it('uses verified artwork despite cache read and write denial', async () => {
  vi.spyOn(gm.GM, 'getValue').mockRejectedValue(new Error('denied'));
  vi.spyOn(gm.GM, 'setValue').mockRejectedValue(new Error('quota'));
  gm.setHttpHandler(async () => ({ body: atom }));
  expect(await icons.loadFileIconTheme('atom')).toBe(true); expect(artwork('atom')).not.toBe(artwork('default'));
  await icons.loadFileIconTheme('atom'); expect(gm.requests).toHaveLength(1);
});

it('does not let a late theme response replace a newer choice or the focused tree rows', async () => {
  const materialReply = gm.deferred<Reply>();
  gm.setHttpHandler(async request => request.url.endsWith('/atom.json') ? { body: atom } : materialReply.promise);
  const { handle, root } = await mount(), row = root.querySelector<HTMLElement>('[data-path="src/package.json"]')!;
  row.focus(); const before = handle.getView(), select = root.querySelectorAll<HTMLSelectElement>('select')[1]!;
  select.value = 'material'; select.dispatchEvent(new Event('change'));
  expect(row.querySelector('.file-icon')!.innerHTML).toBe(artwork('default'));
  select.value = 'atom'; select.dispatchEvent(new Event('change'));
  await icons.loadFileIconTheme('atom');
  await vi.waitFor(() => expect(row.querySelector('.file-icon')!.innerHTML).toBe(artwork('atom')));
  const chosen = row.querySelector('.file-icon')!;
  materialReply.resolve({ body: material }); await icons.loadFileIconTheme('material'); await Promise.resolve();
  expect(row.querySelector('.file-icon')).toBe(chosen); expect(select.value).toBe('atom');
  expect(root.querySelector('[data-path="src/package.json"]')).toBe(row); expect(root.activeElement).toBe(row); expect(handle.getView()).toEqual(before);
});

it('loads a remotely selected theme against the replacement index after collapse', async () => {
  const reply = gm.deferred<Reply>(); gm.setHttpHandler(() => reply.promise);
  const { handle, root } = await mount(); handle.setCollapsed(true);
  handle.setSettings({ collapsed: true, width: 280, side: 'left', shortcutsEnabled: true, language: 'en', iconTheme: 'material' });
  const index = new TreeIndex(); index.add([entry('replacement.ts')]); handle.setIndex(index.view('complete'));
  reply.resolve({ body: material }); await icons.loadFileIconTheme('material'); handle.setCollapsed(false); await settleTree();
  const row = root.querySelector<HTMLElement>('[data-path="replacement.ts"]')!;
  expect(row).not.toBeNull(); expect(row.querySelector('.file-icon')!.innerHTML).toBe(icons.fileIcon(entry('replacement.ts'), 'material').innerHTML);
  expect(root.querySelector('[data-path="src/package.json"]')).toBeNull();
});

it('keeps a failed selection and reading position, and does not repaint a destroyed sidebar', async () => {
  gm.setHttpHandler(async () => { throw new Error('offline'); });
  const { handle, root } = await mount(), before = handle.getView(), select = root.querySelectorAll<HTMLSelectElement>('select')[1]!;
  select.value = 'material'; select.dispatchEvent(new Event('change'));
  await vi.waitFor(() => expect(root.querySelector('.icon-theme-status')!.textContent).toMatch(/unavailable|无法加载/));
  expect(select.value).toBe('material'); expect(handle.getView()).toEqual(before);
  expect(root.querySelector('[data-path="src/package.json"] .file-icon')!.innerHTML).toBe(artwork('default'));
  const reply = gm.deferred<Reply>(); gm.setHttpHandler(() => reply.promise);
  select.value = 'atom'; select.dispatchEvent(new Event('change')); handle.destroy();
  reply.resolve({ body: atom }); await icons.loadFileIconTheme('atom'); await Promise.resolve();
  expect(root.querySelector('.file-icon')).toBeNull(); expect(document.querySelector('#opsgittrees')).toBeNull();
});
