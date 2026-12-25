import type { LanguagePreference, Text } from './i18n';

export type Path = string;
export interface PageContext {
  owner: string;
  repo: string;
  refName: string;
  commitSha: string;
  path: string;
  refKind: 'branch' | 'tag' | 'commit';
  view: 'root' | 'tree' | 'blob';
}
export type PageState = { kind: 'code'; context: PageContext; publicRepoId?: number } | { kind: 'empty'; owner: string; repo: string } | { kind: 'outside' } | { kind: 'unresolved'; message: Text };
export interface RepositoryMetadata { owner: string; repo: string; repoId: number; visibility: 'public' | 'private' | 'internal' }
export interface RepoContext extends PageContext, RepositoryMetadata { rootTreeSha: string }
export type CommitContext = Omit<RepoContext, 'rootTreeSha'>;
export type AuthMethod = 'pat' | 'oauth';
export interface AuthScope {
  id: string;
  login: string | null;
  authenticated: boolean;
  method?: AuthMethod;
  patLogin?: string;
  oauthLogin?: string;
  privateRepos?: boolean;
}
export interface TreeEntry { path: string; name: string; sha: string; mode: string; type: 'tree' | 'blob' | 'commit' }
export type LoadState = 'loading' | 'partial' | 'complete' | 'paused' | 'failed' | 'empty';
export interface IndexView {
  entries: ReadonlyMap<Path, TreeEntry>;
  children: ReadonlyMap<Path, readonly Path[]>;
  /** Latest batch of changed parents; status-only views share it. */
  changes?: { revision: number; parents: readonly Path[] };
  state: LoadState;
  pending: number;
  reason?: Text;
  canResume?: boolean;
  resumeAt?: number;
}
export interface TreeViewState { expanded: string[]; scrollTop: number; anchorPath: string | null; anchorOffset: number }
export interface SearchState { query: string; view: TreeViewState; collapsed: string[] }
export interface ViewState { browsing: TreeViewState; search: SearchState | null }
export type FileIconTheme = 'default' | 'material' | 'atom';
export type SidebarSide = 'left' | 'right';
export interface Settings { collapsed: boolean; width: number; side: SidebarSide; shortcutsEnabled: boolean; language: LanguagePreference; iconTheme: FileIconTheme }
export interface TreeResponse { sha: string; truncated: boolean; tree: TreeEntry[] }
export type TreeCacheValue = { kind: 'response'; response: TreeResponse } | { kind: 'split' };
export interface GitHubClient {
  readonly quota: { remaining: number | null; resumeAt: number | null; blockedUntil: number | null };
  getIdentity(signal: AbortSignal): Promise<{ id: number; login: string }>;
  getRepository(owner: string, repo: string, signal: AbortSignal): Promise<RepositoryMetadata>;
  resolveTree(page: PageContext, repository: RepositoryMetadata, signal: AbortSignal): Promise<RepoContext>;
  getTree(context: RepoContext, sha: string, recursive: boolean, signal: AbortSignal): Promise<TreeResponse>;
}
export interface SidebarHandle {
  reconnect(): void;
  setContext(state: PageState): void;
  setSettings(settings: Settings): void;
  setCollapsed(collapsed: boolean): void;
  setIndex(view: IndexView): void;
  setCurrentPath(path: string): void;
  focusSearch(): void;
  locateCurrent(): void;
  getView(): ViewState;
  restoreView(state: ViewState): void;
  onViewChange(listener: () => void): () => void;
  onSettingsChange(listener: (settings: Settings) => void): () => void;
  onResumePreload(listener: () => void): () => void;
  onNavigate(listener: (href: string) => void): () => void;
  onManageToken(listener: () => void): () => void;
  onVisiblePaths(listener: (paths: readonly string[]) => void): () => void;
  setAuth(scope: AuthScope): void;
  setConnectionStatus(message: Text): void;
  setIconThemeStatus(message: Text): void;
  destroy(): void;
}
