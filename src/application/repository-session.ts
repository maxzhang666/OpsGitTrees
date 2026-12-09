import { isAbortError, isAuthScopeCurrent } from '../credentials';
import { msg, type Text } from '../i18n';
import { startPreload } from '../preload';
import { readView, writeView } from '../storage/repository-store';
import { measureAsync, recordPerformanceTiming } from '../performance-diagnostics';
import type { AuthScope, GitHubClient, IndexView, PageContext, RepoContext, SidebarHandle, ViewState } from '../types';

interface RepositorySessionOptions {
  context: RepoContext;
  scope: AuthScope;
  client: GitHubClient;
  sidebar: SidebarHandle;
  isCurrent(): boolean;
  canRender(): boolean;
  onComplete(view: IndexView): void;
  onPrivateFailure(): void;
  cacheWarning?: Text;
}
export class RepositorySession {
  readonly context: RepoContext;
  readonly scope: AuthScope;
  readonly client: GitHubClient;
  private readonly sidebar: SidebarHandle;
  private readonly controller = new AbortController();
  private readonly isCurrent: () => boolean;
  private readonly canRender: () => boolean;
  private readonly onComplete: (view: IndexView) => void;
  private readonly onPrivateFailure: () => void;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private frame = 0;
  private cacheWarning: Text | undefined;
  private currentIndex: IndexView | undefined;
  private preloadHandle: ReturnType<typeof startPreload> | undefined;
  private stopped = false;
  private painted = false;

  constructor(options: RepositorySessionOptions) {
    this.context = options.context; this.scope = options.scope; this.client = options.client;
    this.sidebar = options.sidebar; this.isCurrent = options.isCurrent; this.canRender = options.canRender;
    this.onComplete = options.onComplete; this.onPrivateFailure = options.onPrivateFailure; this.cacheWarning = options.cacheWarning;
  }
  get index(): IndexView | undefined { return this.currentIndex; }
  get preload(): ReturnType<typeof startPreload> | undefined { return this.preloadHandle; }
  matches(page: PageContext): boolean {
    return this.context.owner === page.owner && this.context.repo === page.repo && this.context.refKind === page.refKind && this.context.refName === page.refName && this.context.commitSha === page.commitSha;
  }
  updatePage(page: PageContext): void { Object.assign(this.context, page); }
  setCacheWarning(message: Text): void { this.cacheWarning = message; }
  async start(cached?: IndexView): Promise<void> {
    let saved: ViewState | null = null;
    try { saved = await measureAsync('cache.view.read', 0, () => readView(this.context, this.scope)); }
    catch (error) {
      if (!this.isCurrent() || isAbortError(error)) return;
      this.cacheWarning = msg('Persistent cache unavailable; index remains usable in memory.');
    }
    if (!this.isCurrent() || this.controller.signal.aborted) return;
    if (saved) this.sidebar.restoreView(saved);
    this.sidebar.setCurrentPath(this.context.path);
    if (this.context.visibility !== 'public' && !this.controller.signal.aborted) {
      if (!isAuthScopeCurrent(this.scope)) { this.stop(false); return; }
    }
    if (cached) { this.publish(this.display(cached)); this.onComplete(cached); return; }
    const render = () => {
      this.frame = 0;
      if (!this.controller.signal.aborted && this.isCurrent() && this.currentIndex && this.canRender()) this.publish(this.currentIndex);
    };
    this.controller.signal.addEventListener('abort', () => cancelAnimationFrame(this.frame), { once: true });
    this.preloadHandle = startPreload(this.context, this.scope, this.client, view => {
      if (this.controller.signal.aborted || !this.isCurrent() || this.stopped) return;
      this.currentIndex = this.display(view);
      if (!this.frame) this.frame = requestAnimationFrame(render);
      if (view.state === 'complete') this.onComplete(view);
      else if (view.state === 'failed' && !view.canResume && this.context.visibility !== 'public') {
        this.controller.abort(); this.currentIndex = undefined; this.onPrivateFailure();
        this.sidebar.setIndex({ entries: new Map(), children: new Map(), state: 'failed', pending: 0, reason: view.reason });
      }
    }, this.controller.signal);
  }
  scheduleViewSave(): void { clearTimeout(this.saveTimer); this.saveTimer = setTimeout(() => this.saveView(), 300); }
  saveView(): void {
    clearTimeout(this.saveTimer); this.saveTimer = undefined;
    if (this.stopped) return;
    const view = this.sidebar.getView();
    void writeView(this.context, this.scope, view).catch(error => {
      if (!isAbortError(error) && this.isCurrent()) this.sidebar.setConnectionStatus(msg('Reading position could not be saved. Check manager storage.'));
    });
  }
  resume(): void { this.preloadHandle?.resume(); }
  prioritize(paths: readonly string[]): void { this.preloadHandle?.prioritize(paths); }
  stop(save = true): void {
    if (save) this.saveView(); else { clearTimeout(this.saveTimer); this.saveTimer = undefined; }
    this.stopped = true; this.controller.abort(); this.preloadHandle = undefined;
  }
  private publish(view: IndexView): void {
    this.currentIndex = view; this.sidebar.setIndex(view);
    if (!this.painted && view.entries.size) { this.painted = true; recordPerformanceTiming('application.firstTreeSinceNavigation', performance.now(), view.entries.size); }
  }
  private display(view: IndexView): IndexView { return view.reason || !this.cacheWarning ? view : { ...view, reason: this.cacheWarning }; }
}
