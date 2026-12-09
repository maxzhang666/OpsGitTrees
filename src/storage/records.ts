import { parseTreeResponse } from '../github';
import type { AuthScope, CommitContext, RepoContext, TreeEntry, TreeResponse, ViewState } from '../types';

export const prefix = 'ogt:data:v1:';
export const cachePrefix = 'ogt:cache:v2:';
export const objectSha = /^[0-9a-f]{40}$/i;

interface CacheEnvelope { schema: 2; repoId: number; scope: string; private: boolean; usedAt: number; treeSha: string }
export type CacheRecord = CacheEnvelope & ({ kind: 'commit'; commitSha: string } | { kind: 'response'; recursive: boolean; response: TreeResponse } | { kind: 'split'; recursive: true });
export interface RecordValue { schema: 1; scope: string; private: boolean; usedAt: number; entries?: readonly TreeEntry[]; view?: ViewState }

export const cacheScope = (context: CommitContext, scope: AuthScope) => context.visibility === 'public' ? 'public' : scope.id;
export const viewKey = (context: RepoContext, scope: AuthScope) => prefix + JSON.stringify(['view', context.repoId, context.refKind, context.refName, cacheScope(context, scope)]);
export const commitKey = (context: CommitContext, scope: AuthScope) => cachePrefix + JSON.stringify(['commit', context.repoId, context.commitSha, cacheScope(context, scope)]);
export const blockKey = (context: RepoContext, scope: AuthScope, sha: string, recursive: boolean) => cachePrefix + JSON.stringify(['tree', context.repoId, sha, recursive, cacheScope(context, scope)]);

function validTreeView(value: unknown): value is ViewState['browsing'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const view = value as Partial<ViewState['browsing']>;
  return Array.isArray(view.expanded) && view.expanded.every(path => typeof path === 'string') &&
    typeof view.scrollTop === 'number' && Number.isFinite(view.scrollTop) && view.scrollTop >= 0 &&
    (view.anchorPath === null || typeof view.anchorPath === 'string') &&
    typeof view.anchorOffset === 'number' && Number.isFinite(view.anchorOffset) && view.anchorOffset >= 0;
}
function validViewState(value: unknown): value is ViewState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const view = value as Partial<ViewState>;
  if (!validTreeView(view.browsing)) return false;
  if (view.search === null) return true;
  if (!view.search || typeof view.search !== 'object' || Array.isArray(view.search)) return false;
  return typeof view.search.query === 'string' && validTreeView(view.search.view) &&
    Array.isArray(view.search.collapsed) && view.search.collapsed.every(path => typeof path === 'string');
}
export function parseLegacy(key: string, value: unknown): RecordValue | null {
  if (typeof value !== 'string') return null;
  try {
    const record = JSON.parse(value) as RecordValue | null;
    const identity: unknown = JSON.parse(key.slice(prefix.length));
    if (!record || record.schema !== 1 || !Array.isArray(identity) || !Number.isSafeInteger(identity[1]) || identity[1] <= 0 ||
      typeof record.scope !== 'string' || !record.scope || record.private !== (record.scope !== 'public') ||
      !Number.isFinite(record.usedAt) || record.usedAt < 0 || identity.at(-1) !== record.scope) return null;
    if (identity[0] === 'tree' && identity.length === 4 && typeof identity[2] === 'string' && objectSha.test(identity[2]) &&
      Array.isArray(record.entries) && !('view' in record) && parseTreeResponse({ sha: identity[2], truncated: false, tree: record.entries }, identity[2]) &&
      record.entries.every(entry => typeof entry.name === 'string' && typeof entry.mode === 'string')) return record;
    if (identity[0] === 'view' && identity.length === 5 && ['branch', 'tag', 'commit'].includes(identity[2]) &&
      typeof identity[3] === 'string' && identity[3] && validViewState(record.view) && !('entries' in record)) return record;
    return null;
  } catch { return null; }
}
export function parseCache(key: string, value: unknown): CacheRecord | null {
  if (!key.startsWith(cachePrefix) || typeof value !== 'string') return null;
  try {
    const record = JSON.parse(value) as (Partial<CacheEnvelope> & { kind?: unknown; commitSha?: unknown; recursive?: unknown; response?: unknown }) | null;
    const identity: unknown = JSON.parse(key.slice(cachePrefix.length));
    if (!record || !Array.isArray(identity) || record.schema !== 2 || typeof record.repoId !== 'number' || !Number.isSafeInteger(record.repoId) || record.repoId <= 0 ||
      typeof record.scope !== 'string' || !record.scope || typeof record.private !== 'boolean' || record.private !== (record.scope !== 'public') ||
      typeof record.usedAt !== 'number' || !Number.isFinite(record.usedAt) || record.usedAt < 0 || typeof record.treeSha !== 'string' || !objectSha.test(record.treeSha) || identity[1] !== record.repoId) return null;
    if (record.kind === 'commit') {
      if (identity.length !== 4 || identity[0] !== 'commit' || identity[2] !== record.commitSha || identity[3] !== record.scope || typeof record.commitSha !== 'string' || !objectSha.test(record.commitSha)) return null;
      return record as CacheRecord;
    }
    if (identity.length !== 5 || identity[0] !== 'tree' || identity[2] !== record.treeSha || identity[3] !== record.recursive || identity[4] !== record.scope || typeof record.recursive !== 'boolean') return null;
    if (record.kind === 'split') return record.recursive && !('response' in record) ? record as CacheRecord : null;
    if (record.kind !== 'response') return null;
    const response = parseTreeResponse(record.response, record.treeSha);
    if (!response) return null;
    record.response = response;
    return record as CacheRecord;
  } catch { return null; }
}
