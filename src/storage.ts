import { GM, GM_setValue } from '$';
import { isAuthScopeCurrent, readAuthScope, withAuthLock } from './credentials';
import { parseTreeResponse } from './github';
import { msg, renderText } from './i18n';
import type { AuthScope, CommitContext, RepoContext, Settings, TreeCacheValue, TreeEntry, TreeResponse, ViewState } from './types';

export const defaultSettings: Settings = { collapsed: false, width: 280, shortcutsEnabled: true, language: 'auto', iconTheme: 'default' };
const settingsKey = 'ogt:settings:v1';
const prefix = 'ogt:data:v1:';
const cachePrefix = 'ogt:cache:v2:';
const storageLock = 'opsgittrees:storage';
const objectSha = /^[0-9a-f]{40}$/i;
const encoder = new TextEncoder();
const totalLimit = 16 * 1024 * 1024;
const trimTextThreshold = 1024 * 1024;
let pendingTrimText = 0;
interface CacheEnvelope { schema: 2; repoId: number; scope: string; private: boolean; usedAt: number; treeSha: string }
type CacheRecord = CacheEnvelope & ({ kind: 'commit'; commitSha: string } | { kind: 'response'; recursive: boolean; response: TreeResponse } | { kind: 'split'; recursive: true });
interface RecordValue { schema: 1; scope: string; private: boolean; usedAt: number; entries?: readonly TreeEntry[]; view?: ViewState }
interface StoredRecord { key: string; raw: string; bytes: number; usedAt: number; record: RecordValue | CacheRecord }
interface CoverageGroup {
  blocks: Map<string, { recursive?: TreeResponse; listing?: TreeResponse }>;
  memo: Map<string, boolean>;
  visiting: Set<string>;
}
const recent = new Map<string, number>();
function rememberUse(key: string): void {
  recent.delete(key); recent.set(key, Date.now());
  if (recent.size > 1024) {
    const oldest = recent.keys().next().value;
    if (oldest !== undefined) recent.delete(oldest);
  }
}
function hasCachedCoverage(group: CoverageGroup, sha: string): boolean {
  const known = group.memo.get(sha);
  if (known !== undefined) return known;
  const cached = group.blocks.get(sha);
  if (cached?.recursive && !cached.recursive.truncated) { group.memo.set(sha, true); return true; }
  if (group.visiting.has(sha)) return false;
  if (!cached?.listing || cached.listing.truncated) { group.memo.set(sha, false); return false; }
  group.visiting.add(sha);
  const complete = cached.listing.tree.every(entry => entry.type !== 'tree' || hasCachedCoverage(group, entry.sha));
  group.visiting.delete(sha); group.memo.set(sha, complete);
  return complete;
}
export class StorageLimitError extends Error {
  readonly detail = msg('Persistent-cache budget exceeded; loaded paths remain available in memory.');
  constructor() { super(); this.message = renderText(this.detail); }
}
const cacheScope = (context: CommitContext, scope: AuthScope) => context.visibility === 'public' ? 'public' : scope.id;
const viewKey = (context: RepoContext, scope: AuthScope) => prefix + JSON.stringify(['view', context.repoId, context.refKind, context.refName, cacheScope(context, scope)]);
const commitKey = (context: CommitContext, scope: AuthScope) => cachePrefix + JSON.stringify(['commit', context.repoId, context.commitSha, cacheScope(context, scope)]);
const blockKey = (context: RepoContext, scope: AuthScope, sha: string, recursive: boolean) => cachePrefix + JSON.stringify(['tree', context.repoId, sha, recursive, cacheScope(context, scope)]);
async function allowed(context: CommitContext, scope: AuthScope): Promise<boolean> {
  if (context.visibility === 'public') return true;
  const now = await readAuthScope();
  return scope.authenticated && now.authenticated && now.id === scope.id && isAuthScopeCurrent(scope);
}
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
function parseLegacy(key: string, value: unknown): RecordValue | null {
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
function parseCache(key: string, value: unknown): CacheRecord | null {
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
async function readCacheRecord(key: string, context: CommitContext, scope: AuthScope): Promise<CacheRecord | null> {
  if (!await allowed(context, scope)) return null;
  const record = parseCache(key, await GM.getValue(key));
  if (!record || record.scope !== cacheScope(context, scope) || record.private !== (context.visibility !== 'public') || !await allowed(context, scope)) { recent.delete(key); return null; }
  rememberUse(key);
  return record;
}
// Callers hold storage before taking authorization; helpers never reacquire storage.
async function changeUnchanged(key: string, raw: unknown, scope: AuthScope, replacement?: string): Promise<boolean> {
  return withAuthLock(async () => {
    if (!isAuthScopeCurrent(scope)) return false;
    const current = await GM.getValue(key);
    if (!isAuthScopeCurrent(scope) || current !== raw) return false;
    if (replacement === undefined) { await GM.deleteValue(key); recent.delete(key); }
    else await GM.setValue(key, replacement);
    return true;
  });
}
async function readRecord(key: string, context: RepoContext, scope: AuthScope): Promise<RecordValue | null> {
  if (!await allowed(context, scope)) return null;
  const record = parseLegacy(key, await GM.getValue(key));
  if (!record || record.scope !== cacheScope(context, scope) || record.private !== (context.visibility !== 'public') || !await allowed(context, scope)) { recent.delete(key); return null; }
  rememberUse(key);
  return record;
}
async function trim(): Promise<boolean> {
  const scope = await readAuthScope();
  const records: StoredRecord[] = [];
  const groups = new Map<string, CoverageGroup>();
  const present = new Set<string>();
  for (const key of await GM.listValues()) {
    if (!key.startsWith(prefix) && !key.startsWith(cachePrefix)) continue;
    const raw = await GM.getValue<unknown>(key);
    if (!isAuthScopeCurrent(scope)) return false;
    const record = key.startsWith(cachePrefix) ? parseCache(key, raw) : parseLegacy(key, raw);
    if (!record && key.startsWith(prefix)) continue;
    if (!record || (record.schema === 1 && record.entries) || (record.private && (!scope.authenticated || record.scope !== scope.id))) {
      await changeUnchanged(key, raw, scope);
      continue;
    }
    present.add(key);
    records.push({ key, raw: raw as string, bytes: encoder.encode(raw as string).byteLength, usedAt: Math.max(record.usedAt, recent.get(key) ?? record.usedAt), record });
    if (record.schema !== 2 || record.kind !== 'response') continue;
    const identity = JSON.stringify([record.repoId, record.scope]);
    let group = groups.get(identity);
    if (!group) { group = { blocks: new Map(), memo: new Map(), visiting: new Set() }; groups.set(identity, group); }
    let blocks = group.blocks.get(record.treeSha);
    if (!blocks) { blocks = {}; group.blocks.set(record.treeSha, blocks); }
    blocks[record.recursive ? 'recursive' : 'listing'] = record.response;
  }
  if (!isAuthScopeCurrent(scope)) return false;
  for (const key of recent.keys()) if (!present.has(key)) recent.delete(key);
  let size = records.reduce((bytes, item) => bytes + item.bytes, 0);
  records.sort((a, b) => a.usedAt - b.usedAt);
  for (const item of records) {
    if (!isAuthScopeCurrent(scope)) return false;
    const record = item.record;
    if (record.schema !== 2 || record.kind !== 'response' || !record.recursive || !record.response.truncated) continue;
    const group = groups.get(JSON.stringify([record.repoId, record.scope]));
    if (size <= totalLimit && (!group || !hasCachedCoverage(group, record.treeSha))) continue;
    const split: CacheRecord = { schema: 2, kind: 'split', repoId: record.repoId, scope: record.scope, private: record.private, usedAt: record.usedAt, treeSha: record.treeSha, recursive: true };
    const replacement = serialize(split), bytes = encoder.encode(replacement).byteLength;
    if (await changeUnchanged(item.key, item.raw, scope, replacement)) {
      size += bytes - item.bytes; item.raw = replacement; item.bytes = bytes; item.record = split;
    }
  }
  for (const skeleton of [false, true]) {
    for (const item of records) {
      if (!isAuthScopeCurrent(scope)) return false;
      if (size <= totalLimit) return true;
      const record = item.record;
      const recovery = record.schema === 2 && (record.kind === 'split' || (record.kind === 'response' && !record.recursive));
      if (recovery !== skeleton) continue;
      if (await changeUnchanged(item.key, item.raw, scope)) size -= item.bytes;
    }
  }
  return isAuthScopeCurrent(scope);
}
function serialize(record: RecordValue | CacheRecord): string {
  const value = JSON.stringify(record);
  if (encoder.encode(value).byteLength > totalLimit) throw new StorageLimitError();
  return value;
}
function noteSuccessfulWrite(serialized: string): boolean {
  pendingTrimText += serialized.length;
  return pendingTrimText >= trimTextThreshold;
}
function resetTrimCounters(): void { pendingTrimText = 0; }
async function finishWrite(key: string, serialized: string, context: CommitContext, scope: AuthScope, written = true): Promise<void> {
  const authorized = await allowed(context, scope);
  if (authorized && written && noteSuccessfulWrite(serialized) && await trim()) resetTrimCounters();
  if (!authorized || !await allowed(context, scope)) {
    await changeUnchanged(key, serialized, await readAuthScope());
    throw new DOMException('Authorization changed', 'AbortError');
  }
}
async function writeRecord(key: string, context: CommitContext, scope: AuthScope, record: RecordValue | CacheRecord): Promise<void> {
  await navigator.locks.request(storageLock, async () => {
    if (!await allowed(context, scope)) throw new DOMException('Authorization changed', 'AbortError');
    const serialized = serialize(record);
    if (record.schema === 2 && record.kind === 'response') {
      const raw = await GM.getValue<unknown>(key), previous = parseCache(key, raw);
      if (!await allowed(context, scope)) throw new DOMException('Authorization changed', 'AbortError');
      if (record.response.truncated && (previous?.kind === 'split' || (previous?.kind === 'response' && !previous.response.truncated))) {
        rememberUse(key);
        await finishWrite(key, raw as string, context, scope, false);
        return;
      }
    }
    await GM.setValue(key, serialized);
    rememberUse(key);
    await finishWrite(key, serialized, context, scope);
  });
}
function normalizeSettings(value?: Partial<Settings> | null): Settings {
  return { collapsed: typeof value?.collapsed === 'boolean' ? value.collapsed : false, width: typeof value?.width === 'number' && Number.isFinite(value.width) ? Math.max(200, Math.min(480, value.width)) : 280, shortcutsEnabled: value?.shortcutsEnabled !== false, language: value?.language === 'en' || value?.language === 'zh-CN' ? value.language : 'auto', iconTheme: value?.iconTheme === 'material' || value?.iconTheme === 'atom' ? value.iconTheme : 'default' };
}
export async function readSettings(): Promise<Settings> { return normalizeSettings(await GM.getValue<Partial<Settings>>(settingsKey, {})); }
export async function writeSettings(changes: Partial<Settings>): Promise<void> {
  await navigator.locks.request('opsgittrees:settings', async () => { await GM.setValue(settingsKey, { ...await readSettings(), ...changes }); });
}
export function observeSettings(listener: (settings: Settings) => void): () => void {
  let stopped = false;
  const registration = Promise.resolve(GM.addValueChangeListener<Partial<Settings>>(settingsKey, (_name, _old, value) => { if (!stopped) listener(normalizeSettings(value)); }));
  return () => { stopped = true; void registration.then(id => GM.removeValueChangeListener(id)); };
}
export async function readCommitTree(context: CommitContext, scope: AuthScope): Promise<string | null> {
  const record = await readCacheRecord(commitKey(context, scope), context, scope);
  return record?.kind === 'commit' ? record.treeSha : null;
}
export async function writeCommitTree(context: RepoContext, scope: AuthScope): Promise<void> {
  if (!Number.isSafeInteger(context.repoId) || context.repoId <= 0 || !objectSha.test(context.commitSha) || !objectSha.test(context.rootTreeSha)) throw new TypeError('Invalid commit cache identity');
  await writeRecord(commitKey(context, scope), context, scope, { schema: 2, kind: 'commit', repoId: context.repoId, scope: cacheScope(context, scope), private: context.visibility !== 'public', usedAt: Date.now(), commitSha: context.commitSha, treeSha: context.rootTreeSha });
}
export async function readTreeBlock(context: RepoContext, scope: AuthScope, sha: string, recursive: boolean): Promise<TreeCacheValue | null> {
  const record = await readCacheRecord(blockKey(context, scope, sha, recursive), context, scope);
  return record?.kind === 'response' ? { kind: 'response', response: record.response } : record?.kind === 'split' ? { kind: 'split' } : null;
}
export async function writeTreeBlock(context: RepoContext, scope: AuthScope, sha: string, recursive: boolean, response: TreeResponse): Promise<void> {
  const validated = parseTreeResponse(response, sha);
  if (!validated || !Number.isSafeInteger(context.repoId) || context.repoId <= 0 || typeof recursive !== 'boolean') throw new TypeError('Invalid tree cache response');
  await writeRecord(blockKey(context, scope, sha, recursive), context, scope, { schema: 2, kind: 'response', repoId: context.repoId, scope: cacheScope(context, scope), private: context.visibility !== 'public', usedAt: Date.now(), treeSha: sha, recursive, response: validated });
}
export async function readView(context: RepoContext, scope: AuthScope): Promise<ViewState | null> { return (await readRecord(viewKey(context, scope), context, scope))?.view || null; }
export async function writeView(context: RepoContext, scope: AuthScope, view: ViewState): Promise<void> {
  if (context.visibility !== 'public' && (!scope.authenticated || !isAuthScopeCurrent(scope))) throw new DOMException('Authorization changed', 'AbortError');
  const key = viewKey(context, scope);
  const serialized = serialize({ schema: 1, scope: cacheScope(context, scope), private: context.visibility !== 'public', usedAt: Date.now(), view });
  GM_setValue(key, serialized);
  await navigator.locks.request(storageLock, () => finishWrite(key, serialized, context, scope));
}
export async function purgePrivateData(): Promise<void> {
  await navigator.locks.request(storageLock, async () => { if (await trim()) resetTrimCounters(); });
}
