import type { FileIconTheme, IndexView, PageContext, TreeEntry } from '../types';
import { fileUrl, parentDirectoryUrl } from '../page';
import { fileIcon } from '../file-icons';
import { svgIcon } from '../icons';
import { t } from '../i18n';
import { rowHeight } from './tree-view-model';
import { countPerformance, measureSync } from '../performance-diagnostics';

interface TreeRenderState {
  index: IndexView;
  paths: readonly string[];
  expanded: ReadonlySet<string>;
  context: PageContext | null;
  currentPath: string;
  iconTheme: FileIconTheme;
}
interface TreeRowCallbacks {
  capture(): void;
  toggle(path: string): void;
  navigate(path: string, href: string): void;
  visible(paths: readonly string[]): void;
}
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className = className; if (text !== undefined) node.textContent = text; return node;
}

function createRow(entry: TreeEntry, callbacks: TreeRowCallbacks): HTMLElement {
  const row = entry.type === 'tree' ? element('button') : element('a');
  if (row instanceof HTMLButtonElement) {
    row.type = 'button';
    row.addEventListener('click', () => callbacks.toggle(row.dataset.path!));
  } else {
    row.addEventListener('click', event => {
      const link = row as HTMLAnchorElement;
      callbacks.capture();
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); callbacks.navigate(link.dataset.path!, link.href);
    });
  }
  const guides = element('span', 'indent-guides'); guides.setAttribute('aria-hidden', 'true');
  const expander = element('span', 'expander');
  const icon = element('span', 'file-icon');
  const name = element('span', 'file-name');
  row.append(guides, expander, icon, name);
  return row;
}

function updateRow(row: HTMLElement, path: string, entry: TreeEntry, state: TreeRenderState, index: number): void {
  const { expanded, context, currentPath, iconTheme } = state;
  const depth = path.split('/').length;
  row.className = 'tree-row' + (path === currentPath ? ' current' : ''); row.dataset.path = path;
  row.style.top = index * rowHeight + 'px'; row.style.paddingLeft = (8 + (depth - 1) * 12) + 'px';
  row.setAttribute('role', 'treeitem'); row.setAttribute('aria-level', String(depth)); row.setAttribute('aria-selected', String(path === currentPath)); row.title = path;
  const guides = row.querySelector<HTMLElement>('.indent-guides')!; guides.style.width = (depth - 1) * 12 + 'px';
  const open = expanded.has(path), expander = row.querySelector<HTMLElement>('.expander')!;
  const expanderKey = entry.type === 'tree' ? String(open) : '';
  if (row.dataset.expanderKey !== expanderKey) {
    if (entry.type === 'tree') expander.replaceChildren(svgIcon(open ? 'down' : 'right'));
    else expander.replaceChildren();
    row.dataset.expanderKey = expanderKey;
  }
  if (entry.type === 'tree') {
    row.setAttribute('aria-label', entry.name); row.setAttribute('aria-expanded', String(open)); row.removeAttribute('href');
  } else {
    const link = row as HTMLAnchorElement;
    link.href = context ? entry.type === 'commit' ? parentDirectoryUrl(context, path) : fileUrl(context, path) : '#';
    if (entry.type === 'commit') link.setAttribute('aria-label', t('{name} (submodule; open parent directory on GitHub)', { name: entry.name }));
    else link.removeAttribute('aria-label');
    row.removeAttribute('aria-expanded');
  }
  const iconKey = iconTheme + '\0' + path + '\0' + entry.type + '\0' + entry.mode + '\0' + String(open);
  if (row.dataset.iconKey !== iconKey) {
    row.querySelector('.file-icon')?.replaceWith(fileIcon(entry, iconTheme, open));
    row.dataset.iconKey = iconKey;
  }
  const name = row.querySelector<HTMLElement>('.file-name')!;
  if (name.textContent !== entry.name) name.textContent = entry.name;
}

export function createTreeRenderer(viewport: HTMLElement, canvas: HTMLElement, shadow: ShadowRoot, callbacks: TreeRowCallbacks) {
  let lastStart = -1, lastEnd = -1;
  return {
    render(state: TreeRenderState, force = false): void {
      measureSync('tree.dom.render', state.paths.length, () => {
        const { index, paths } = state;
        const start = Math.max(0, Math.floor(viewport.scrollTop / rowHeight) - 8);
        const end = Math.min(paths.length, Math.ceil((viewport.scrollTop + (viewport.clientHeight || 480)) / rowHeight) + 8);
        if (!force && start === lastStart && end === lastEnd) { countPerformance('tree.dom.skipped'); return; }
        countPerformance('tree.dom.rows', end - start);
        lastStart = start; lastEnd = end;
        const focused = (shadow.activeElement as HTMLElement | null)?.dataset.path;
        const old = new Map<string, HTMLElement>();
        for (const child of [...canvas.children] as HTMLElement[]) if (child.dataset.path) old.set(child.dataset.path, child);
        const next = new Set<HTMLElement>();
        for (let i = start; i < end; i++) {
          const path = paths[i]!, entry = index.entries.get(path)!;
          let row = old.get(path);
          const isTree = entry.type === 'tree';
          if (!row || (row instanceof HTMLButtonElement) !== isTree) row = createRow(entry, callbacks) as HTMLElement;
          updateRow(row, path, entry, state, i); next.add(row);
          const localIndex = i - start;
          if (canvas.children[localIndex] !== row) canvas.insertBefore(row, canvas.children[localIndex] || null);
        }
        for (const child of [...canvas.children] as HTMLElement[]) if (!next.has(child)) child.remove();
        if (focused && (shadow.activeElement as HTMLElement | null)?.dataset.path !== focused) measureSync('tree.focus.restore', 1, () => {
          const target = [...canvas.querySelectorAll<HTMLElement>('[data-path]')].find(el => el.dataset.path === focused);
          if (target) { target.focus({ preventScroll: true }); countPerformance('tree.focus.restored'); }
        });
        callbacks.visible(paths.slice(start, end));
      });
    },
    repaintIcons(state: TreeRenderState): void {
      measureSync('tree.icons.repaint', canvas.childElementCount, () => {
        for (const row of [...canvas.children] as HTMLElement[]) {
          const path = row.dataset.path!, entry = state.index.entries.get(path);
          if (!entry) continue;
          row.dataset.iconKey = '';
          updateRow(row, path, entry, state, Number.parseInt(row.style.top, 10) / rowHeight);
        }
      });
    },
  };
}
