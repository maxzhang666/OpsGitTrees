import type { IndexView, TreeViewState, ViewState } from '../types';
import { filterTree, visiblePaths } from '../search';
import { ancestors, parentPath } from '../tree-index';
import { countPerformance, measureSync } from '../performance-diagnostics';

export const rowHeight = 24;
const emptyIndex: IndexView = { entries: new Map(), children: new Map(), state: 'loading', pending: 0 };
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
  private currentIndex: IndexView = emptyIndex;
  private visible: string[] = [];
  private open = new Set<string>();
  private readonly pendingToggles = new Set<string>();
  private path = '';

  get index(): IndexView { return this.currentIndex; }
  get paths(): readonly string[] { return this.visible; }
  get expanded(): ReadonlySet<string> { return this.open; }
  get currentPath(): string { return this.path; }
  get query(): string { return this.view.search?.query || ''; }
  get searching(): boolean { return this.view.search !== null; }
  get scrollTop(): number {
    const state = this.readingState();
    if (!state.anchorPath) return state.scrollTop;
    const previous = Math.floor(state.scrollTop / rowHeight);
    const anchor = this.visible[previous] === state.anchorPath ? previous : this.visible.indexOf(state.anchorPath);
    return anchor >= 0 ? anchor * rowHeight + state.anchorOffset : state.scrollTop;
  }

  setIndex(index: IndexView, viewportHeight: number): { positioned: boolean; changed: boolean } {
    return measureSync('tree.model.setIndex', index.entries.size, () => {
      const previous = this.currentIndex;
      const sameTree = previous.entries === index.entries && previous.children === index.children;
      const prior = previous.changes, changes = index.changes;
      const structureChanged = !sameTree || !changes || changes !== prior;
      const parents = sameTree && prior && changes?.revision === prior.revision + 1 ? changes.parents : undefined;
      let changed = structureChanged && (this.searching || !parents || parents.some(parent => this.isOpenBranch(parent)));
      const prune = index.state === 'complete' && (structureChanged || previous.state !== 'complete');
      this.currentIndex = index;
      if (changed || (prune && this.pendingToggles.size)) {
        this.commitExpansions(); changed = true;
      }
      if (prune) {
        const keep = (values: string[]) => values.filter(path => index.entries.has(path));
        const browsing = this.view.browsing.expanded;
        const keptBrowsing = keep(browsing);
        changed ||= keptBrowsing.length !== browsing.length;
        this.view.browsing.expanded = keptBrowsing;
        if (this.view.search) {
          const searchExpanded = this.view.search.view.expanded;
          const keptSearchExpanded = keep(searchExpanded);
          const searchCollapsed = this.view.search.collapsed;
          const keptSearchCollapsed = keep(searchCollapsed);
          changed ||= keptSearchExpanded.length !== searchExpanded.length || keptSearchCollapsed.length !== searchCollapsed.length;
          this.view.search.view.expanded = keptSearchExpanded;
          this.view.search.collapsed = keptSearchCollapsed;
        }
      }
      if (changed) this.rebuild(this.searching && structureChanged);
      if (!this.positionEstablished && !this.view.search && this.path && index.entries.has(this.path)) {
        this.locate(viewportHeight); return { positioned: true, changed: true };
      }
      return { positioned: false, changed };
    });
  }
  setCurrentPath(path: string, reveal = true): void {
    this.path = path;
    if (reveal && !this.view.search) {
      this.commitExpansions();
      this.view.browsing.expanded = [...new Set([...this.view.browsing.expanded, ...ancestors(path)])];
      this.rebuild();
    }
  }
  setQuery(query: string): void {
    this.commitExpansions();
    if (!query) this.view.search = null;
    else if (this.view.search) this.view.search.query = query;
    else this.view.search = { query, view: emptySnapshot(), collapsed: [] };
    this.rebuild(true);
  }
  toggle(path: string): boolean {
    if (!this.pendingToggles.delete(path)) this.pendingToggles.add(path);
    return this.pendingToggles.size > 0;
  }
  flushToggles(): void {
    const pending = this.pendingToggles;
    if (!pending.size) return;
    measureSync('tree.model.toggle', pending.size, () => {
      this.applyToggles(this.view);
      for (const path of pending) if (!this.open.delete(path)) this.open.add(path);
      for (const path of pending) {
        let parent = parentPath(path);
        while (parent && !pending.has(parent)) parent = parentPath(parent);
        if (!parent) this.updateBranch(path);
      }
      pending.clear();
      countPerformance('tree.model.visibleRows', this.visible.length);
    });
  }
  private isOpenBranch(path: string): boolean {
    for (; path; path = parentPath(path)) if (!this.open.has(path)) return false;
    return true;
  }
  private updateBranch(path: string): void {
    const paths = this.visible, start = paths.indexOf(path) + 1;
    if (!start) return;
    const added = this.open.has(path) ? visiblePaths(this.currentIndex, this.filtered?.included || null, this.open, path) : null;
    let end = start;
    if (!added) {
      const prefix = path + '/';
      while (end < paths.length && paths[end]!.startsWith(prefix)) end++;
    }
    const count = added?.length ?? 0, delta = count - (end - start), length = paths.length;
    if (delta > 0) {
      paths.length = length + delta;
      for (let i = length - 1; i >= end; i--) paths[i + delta] = paths[i]!;
    } else if (delta < 0) {
      for (let i = end; i < length; i++) paths[i + delta] = paths[i]!;
      paths.length = length + delta;
    }
    if (added) for (let i = 0; i < count; i++) paths[start + i] = added[i]!;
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
      this.commitExpansions();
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
  restore(view: ViewState): void { this.pendingToggles.clear(); this.view = structuredClone(view); this.positionEstablished = true; this.rebuild(true); }
  snapshot(): ViewState {
    const view = structuredClone(this.view);
    this.applyToggles(view);
    return view;
  }
  reset(): void {
    this.currentIndex = emptyIndex;
    this.view = { browsing: emptySnapshot(), search: null }; this.filtered = null;
    this.visible = []; this.open.clear(); this.pendingToggles.clear(); this.path = ''; this.positionEstablished = false;
  }
  private applyToggles(view: ViewState): void {
    for (const path of this.pendingToggles) {
      const expanded = !this.open.has(path);
      if (view.search) {
        setMembership(view.search.view.expanded, path, expanded);
        setMembership(view.search.collapsed, path, !expanded);
      } else setMembership(view.browsing.expanded, path, expanded);
    }
  }
  private commitExpansions(): void { this.applyToggles(this.view); this.pendingToggles.clear(); }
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
      this.visible = measureSync('tree.model.visiblePaths', this.currentIndex.entries.size, () => visiblePaths(this.currentIndex, this.filtered?.included || null, this.open));
      countPerformance('tree.model.visibleRows', this.visible.length);
    });
  }
}
