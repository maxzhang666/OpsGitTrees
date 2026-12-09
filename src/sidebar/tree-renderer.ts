import type { FileIconTheme, IndexView, PageContext } from '../types';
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

export function createTreeRenderer(viewport: HTMLElement, canvas: HTMLElement, shadow: ShadowRoot, callbacks: TreeRowCallbacks) {
  let lastStart = -1, lastEnd = -1;
  return {
    render(state: TreeRenderState, force = false): void {
      measureSync('tree.dom.render', state.paths.length, () => {
        const { index, paths, expanded, context, currentPath, iconTheme } = state;
        const start = Math.max(0, Math.floor(viewport.scrollTop / rowHeight) - 8);
        const end = Math.min(paths.length, Math.ceil((viewport.scrollTop + (viewport.clientHeight || 480)) / rowHeight) + 8);
        if (!force && start === lastStart && end === lastEnd) { countPerformance('tree.dom.skipped'); return; }
        countPerformance('tree.dom.rows', end - start);
        lastStart = start; lastEnd = end;
        const focused = (shadow.activeElement as HTMLElement | null)?.dataset.path;
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
          const path = paths[i]!, entry = index.entries.get(path)!;
          const row = entry.type === 'tree' ? element('button') : element('a');
          if (row instanceof HTMLButtonElement) { row.type = 'button'; row.setAttribute('aria-label', entry.name); }
          row.className = 'tree-row' + (path === currentPath ? ' current' : ''); row.dataset.path = path;
          const depth = path.split('/').length;
          row.style.top = i * rowHeight + 'px'; row.style.paddingLeft = (8 + (depth - 1) * 12) + 'px';
          row.setAttribute('role', 'treeitem'); row.setAttribute('aria-level', String(depth)); row.setAttribute('aria-selected', String(path === currentPath)); row.title = path;
          const guides = element('span', 'indent-guides'); guides.setAttribute('aria-hidden', 'true'); guides.style.width = (depth - 1) * 12 + 'px'; row.append(guides);
          const expander = element('span', 'expander'); if (entry.type === 'tree') expander.append(svgIcon(expanded.has(path) ? 'down' : 'right'));
          const icon = fileIcon(entry, iconTheme, expanded.has(path));
          const name = element('span', 'file-name', entry.name); row.append(expander, icon, name);
          if (entry.type === 'tree') {
            row.setAttribute('aria-expanded', String(expanded.has(path)));
            row.addEventListener('click', () => callbacks.toggle(path));
          } else {
            const link = row as HTMLAnchorElement;
            link.href = context ? entry.type === 'commit' ? parentDirectoryUrl(context, path) : fileUrl(context, path) : '#';
            if (entry.type === 'commit') row.setAttribute('aria-label', t('{name} (submodule; open parent directory on GitHub)', { name: entry.name }));
            link.addEventListener('click', event => {
              callbacks.capture();
              if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); callbacks.navigate(path, link.href);
            });
          }
          fragment.append(row);
        }
        canvas.replaceChildren(fragment);
        if (focused) measureSync('tree.focus.restore', 1, () => {
          const target = [...canvas.querySelectorAll<HTMLElement>('[data-path]')].find(el => el.dataset.path === focused);
          if (target) { target.focus({ preventScroll: true }); countPerformance('tree.focus.restored'); }
        });
        callbacks.visible(paths.slice(start, end));
      });
    },
    repaintIcons(state: TreeRenderState): void {
      measureSync('tree.icons.repaint', canvas.childElementCount, () => {
        for (const row of canvas.children) {
          const path = (row as HTMLElement).dataset.path!, entry = state.index.entries.get(path);
          if (entry) row.querySelector('.file-icon')?.replaceWith(fileIcon(entry, state.iconTheme, state.expanded.has(path)));
        }
      });
    },
  };
}
