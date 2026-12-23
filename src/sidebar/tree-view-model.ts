import type { IndexView, TreeViewState, ViewState } from '../types';
import { filterTree, visibleDescendants, visiblePaths } from '../search';
import { ancestors } from '../tree-index';
import { countPerformance, measureSync } from '../performance-diagnostics';

export const rowHeight = 24;
const emptySnapshot = (): TreeViewState => ({ expanded: [], scrollTop: 0, anchorPath: null, anchorOffset: 0 });
function setMembership(values: string[], path: string, present: boolean): void {
  const index = values.indexOf(path);
  if (present) { if (index < 0) values.push(path); }
  else if (index >= 0) values.splice(index, 1);
}

export class TreeViewModel {
  private view: ViewState = { browsing: emptySnapshot(), search: null };
  private filtered: ReturnType<typeof filterTree> | null = null;
  private positionEstablished = false;
  private currentIndex: IndexView = { entries: new Map(), children: new Map(), state: 'loading', pending: 0 };
  private visible: string[] = [];
  private open = new Set<string>();
  private path = '';

  get index(): IndexView { return this.currentIndex; }
  get paths(): readonly string[] { return this.visible; }
  get expanded(): ReadonlySet<string> { return this.open; }
  get currentPath(): string { return this.path; }
  get query(): string { return this.view.search?.query || ''; }
  get searching(): boolean { return this.view.search !== null; }
  get scrollTop(): number {
    const state = this.readingState(), anchor = state.anchorPath ? this.visible.indexOf(state.anchorPath) : -1;
    return anchor >= 0 ? anchor * rowHeight + state.anchorOffset : state.scrollTop;
  }

  setIndex(index: IndexView, viewportHeight: number): boolean {
    return measureSync('tree.model.setIndex', index.entries.size, () => {
      this.currentIndex = index;
      if (index.state === 'complete') {
        const keep = (values: string[]) => values.filter(path => index.entries.has(path));
        this.view.browsing.expanded = keep(this.view.browsing.expanded);
        if (this.view.search) {
          this.view.search.view.expanded = keep(this.view.search.view.expanded);
          this.view.search.collapsed = keep(this.view.search.collapsed);
        }
      }
      this.rebuild(true);
      if (!this.positionEstablished && !this.view.search && this.path && index.entries.has(this.path)) {
        this.locate(viewportHeight); return true;
      }
      return false;
    });
  }
  setCurrentPath(path: string, reveal = true): void {
    this.path = path;
    if (reveal && !this.view.search) {
      this.view.browsing.expanded = [...new Set([...this.view.browsing.expanded, ...ancestors(path)])];
      this.rebuild();
    }
  }
  setQuery(query: string): void {
    if (!query) this.view.search = null;
    else if (this.view.search) this.view.search.query = query;
    else this.view.search = { query, view: emptySnapshot(), collapsed: [] };
    this.rebuild(true);
  }
  toggle(path: string): void {
    const wasOpen = this.open.has(path), nextOpen = !wasOpen;
    if (this.view.search) {
      setMembership(this.view.search.view.expanded, path, nextOpen);
      setMembership(this.view.search.collapsed, path, !nextOpen);
    } else {
      setMembership(this.view.browsing.expanded, path, nextOpen);
    }
    if (nextOpen) this.open.add(path); else this.open.delete(path);
    const index = this.visible.indexOf(path);
    if (index < 0) { this.rebuild(); return; }
    if (wasOpen) {
      const prefix = path + '/';
      let end = index + 1;
      while (end < this.visible.length && this.visible[end]!.startsWith(prefix)) end++;
      this.visible = this.visible.slice(0, index + 1).concat(this.visible.slice(end));
    } else {
      this.visible = this.visible.slice(0, index + 1).concat(visibleDescendants(this.currentIndex, this.filtered?.included || null, this.open, path), this.visible.slice(index + 1));
    }
    countPerformance('tree.model.visibleRows', this.visible.length);
  }
  captureScroll(scrollTop: number): void {
    const current = this.readingState();
    if (current.anchorPath && !this.currentIndex.entries.has(current.anchorPath) && this.currentIndex.state !== 'complete') return;
    current.scrollTop = scrollTop;
    current.anchorPath = this.visible[Math.floor(scrollTop / rowHeight)] || null;
    current.anchorOffset = scrollTop % rowHeight;
  }
  locate(viewportHeight: number): void {
    measureSync('tree.model.locate', this.currentIndex.entries.size, () => {
      this.view.search = null;
      this.view.browsing.expanded = [...new Set([...this.view.browsing.expanded, ...ancestors(this.path)])];
      this.rebuild(true);
      const i = this.visible.indexOf(this.path);
      if (i >= 0) {
        const top = Math.max(0, i * rowHeight - (viewportHeight || 480) / 3);
        this.view.browsing.scrollTop = top;
        this.view.browsing.anchorPath = this.visible[Math.floor(top / rowHeight)] || null;
        this.view.browsing.anchorOffset = top % rowHeight;
      }
      this.positionEstablished = true;
    });
  }
  restore(view: ViewState): void { this.view = structuredClone(view); this.positionEstablished = true; this.rebuild(true); }
  snapshot(): ViewState { return structuredClone(this.view); }
  reset(): void {
    this.view = { browsing: emptySnapshot(), search: null }; this.filtered = null;
    this.visible = []; this.open.clear(); this.path = ''; this.positionEstablished = false;
  }
  private readingState(): TreeViewState { return this.view.search?.view || this.view.browsing; }
  private rebuild(recompute = false): void {
    measureSync('tree.model.rebuild', this.currentIndex.entries.size, () => {
      const search = this.view.search;
      if (recompute) this.filtered = search ? measureSync('tree.model.filter', this.currentIndex.entries.size, () => filterTree(this.currentIndex, search.query)) : null;
      this.open = new Set(this.view.browsing.expanded);
      if (this.view.search) {
        for (const path of this.filtered?.autoExpanded || []) this.open.add(path);
        for (const path of this.view.search.view.expanded) this.open.add(path);
        for (const path of this.view.search.collapsed) this.open.delete(path);
      }
      this.visible = measureSync('tree.model.visiblePaths', this.currentIndex.entries.size, () => [...visiblePaths(this.currentIndex, this.filtered?.included || null, this.open)]);
      countPerformance('tree.model.visibleRows', this.visible.length);
    });
  }
}
