import { Virtualizer, elementScroll, observeElementOffset, observeElementRect } from '@tanstack/virtual-core';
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

export function createTreeRenderer(viewport: HTMLElement, spacer: HTMLElement, rows: HTMLElement, callbacks: TreeRowCallbacks) {
  let current: TreeRenderState | undefined, iconRevision = 0;
  let lastPaths: readonly string[] | undefined, lastFirst = -1, lastLast = -1;
  const virtualizer = new Virtualizer<HTMLElement, HTMLElement>({
    count: 0, getScrollElement: () => viewport, estimateSize: () => rowHeight, overscan: 8,
    observeElementRect, observeElementOffset, scrollToFn: elementScroll, onChange: () => paint(),
  });
  const stop = virtualizer._didMount();
  virtualizer._willUpdate();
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
    measureSync('tree.dom.render', state.paths.length, () => {
      virtualizer.setOptions({ ...virtualizer.options, count: state.paths.length });
      // Native reading-position restoration is synchronous, before its scroll event.
      virtualizer.scrollOffset = viewport.scrollTop;
      const items = virtualizer.getVirtualItems(), origin = items[0]?.start || 0;
      const first = items[0]?.index ?? -1, last = items[items.length - 1]?.index ?? -1;
      spacer.style.height = virtualizer.getTotalSize() + 'px';
      rows.style.transform = 'translateY(' + origin + 'px)';
      rows.style.height = items.length ? items[items.length - 1]!.end - origin + 'px' : '0px';
      countPerformance('tree.dom.rows', items.length);
      render(repeat(items, item => state.paths[item.index]!, item => renderItem(state.paths[item.index]!, item.start - origin, state)), rows);
      if (lastPaths !== state.paths || first !== lastFirst || last !== lastLast) {
        lastPaths = state.paths; lastFirst = first; lastLast = last;
        callbacks.visible(first < 0 ? [] : state.paths.slice(first, last + 1));
      }
    });
  }
  return {
    render(state: TreeRenderState): void { current = state; paint(); },
    repaintIcons(state: TreeRenderState): void { current = state; iconRevision++; paint(); },
    destroy(): void { current = undefined; stop(); render(null, rows); },
  };
}
