import { html, render } from 'lit';
import { guard } from 'lit/directives/guard.js';
import { repeat } from 'lit/directives/repeat.js';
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

const overscan = 8;

export function createTreeRenderer(viewport: HTMLElement, rows: HTMLElement, callbacks: TreeRowCallbacks) {
  let current: TreeRenderState | undefined, iconRevision = 0, dirty = false;
  let windowStart = 0, windowPaths: readonly string[] = [];
  const observer = new ResizeObserver(() => paint());
  observer.observe(viewport);
  const content = (entry: TreeEntry, open: boolean, depth: number, theme: FileIconTheme) => html`
    <span class="indent-guides" aria-hidden="true" style=${'width:' + (depth - 1) * 12 + 'px'}></span>
    <span class="expander" aria-hidden="true">${guard([entry.type, open], () => entry.type === 'tree' ? svgIcon(open ? 'down' : 'right') : null)}</span>
    ${guard([entry.path, entry.type, entry.mode, theme, open, iconRevision], () => fileIcon(entry, theme, open))}
    <span class="file-name">${entry.name}</span>`;
  function renderItem(path: string, top: number, state: TreeRenderState) {
    const entry = state.index.entries.get(path)!, open = state.expanded.has(path), depth = path.split('/').length;
    const selected = path === state.currentPath, style = 'top:' + top + 'px;padding-left:' + (8 + (depth - 1) * 12) + 'px';
    return entry.type === 'tree' ? html`
      <button type="button" class=${'tree-row' + (selected ? ' current' : '')} data-path=${path} role="treeitem"
        aria-level=${depth} aria-selected=${String(selected)} aria-expanded=${String(open)} aria-label=${entry.name}
        title=${path} style=${style} @click=${() => callbacks.toggle(path)}>${content(entry, open, depth, state.iconTheme)}</button>` : html`
      <a class=${'tree-row' + (selected ? ' current' : '')} data-path=${path} role="treeitem" aria-level=${depth}
        aria-selected=${String(selected)} aria-label=${entry.type === 'commit' ? t('{name} (submodule; open parent directory on GitHub)', { name: entry.name }) : entry.name}
        title=${path} style=${style} href=${state.context ? entry.type === 'commit' ? parentDirectoryUrl(state.context, path) : fileUrl(state.context, path) : '#'}
        @click=${(event: MouseEvent) => {
          callbacks.capture();
          if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); callbacks.navigate(path, (event.currentTarget as HTMLAnchorElement).href);
        }}>${content(entry, open, depth, state.iconTheme)}</a>`;
  }
  function paint(): void {
    const state = current;
    if (!state) return;
    const paths = state.paths, height = viewport.clientHeight;
    if (!height && paths.length) return;
    const top = Math.max(0, Math.min(viewport.scrollTop, paths.length * rowHeight - height));
    const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
    const end = Math.min(paths.length, Math.ceil((top + height) / rowHeight) + overscan);
    const moved = first !== windowStart || end - first !== windowPaths.length;
    if (!dirty && !moved) return;
    measureSync('tree.dom.render', end - first, () => {
      const visible = paths.slice(first, end);
      if (moved) {
        rows.style.transform = 'translateY(' + first * rowHeight + 'px)';
        rows.style.height = visible.length * rowHeight + 'px';
      }
      countPerformance('tree.dom.rows', visible.length);
      render(repeat(visible, path => path, (path, i) => renderItem(path, i * rowHeight, state)), rows);
      const changed = visible.length !== windowPaths.length || visible.some((path, i) => path !== windowPaths[i]);
      windowStart = first; windowPaths = visible; dirty = false;
      if (changed) callbacks.visible(visible);
    });
  }
  function update(state: TreeRenderState): void { current = state; dirty = true; paint(); }
  return {
    render: update,
    repaintIcons(state: TreeRenderState): void { iconRevision++; update(state); },
    refresh: paint,
    destroy(): void { current = undefined; observer.disconnect(); render(null, rows); },
  };
}
