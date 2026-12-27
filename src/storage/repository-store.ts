import { GM, GM_setValue } from '$';
import { deleteBlob, listBlobKeys, readBlob, writeBlob } from '../blob-store';
import { isAuthScopeCurrent, readAuthScope, withAuthLock } from '../credentials';
import { parseTreeResponse } from '../github';
import type { AuthScope, CommitContext, RepoContext, TreeCacheValue, TreeResponse, ViewState } from '../types';
import { blockKey, cachePrefix, cacheScope, commitKey, objectSha, parseCache, parseLegacy, prefix, viewKey, type CacheRecord, type RecordValue } from './records';
import { countPerformance, measureAsync, measureSync, performanceDiagnosticsEnabled, recordPerformanceTiming } from '../performance-diagnostics';
const storageLock = 'opsgittrees:storage';
function keyIdentity(key: string, keyPrefix: string): unknown[] | null {
  if (!key.startsWith(keyPrefix)) return null;
  try {
    const identity: unknown = JSON.parse(key.slice(keyPrefix.length));
    return Array.isArray(identity) ? identity : null;
  } catch { return null; }
}
function validRepoId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function legacyScopeForKey(key: string, kind: 'tree' | 'view'): string | null {
  const identity = keyIdentity(key, prefix);
  if (!identity || identity[0] !== kind || !validRepoId(identity[1])) return null;
  if (kind === 'tree') {
    return identity.length === 4 && typeof identity[2] === 'string' && objectSha.test(identity[2]) && typeof identity[3] === 'string' && identity[3] ? identity[3] : null;
  }
  const refKind = identity[2];
  return identity.length === 5 && (refKind === 'branch' || refKind === 'tag' || refKind === 'commit') &&
    typeof identity[3] === 'string' && identity[3] !== '' && typeof identity[4] === 'string' && identity[4] ? identity[4] : null;
}
function cacheScopeForKey(key: string): string | null {
  const identity = keyIdentity(key, cachePrefix);
  if (!identity || !validRepoId(identity[1])) return null;
  if (identity.length === 4 && identity[0] === 'commit' && typeof identity[2] === 'string' && objectSha.test(identity[2]) && typeof identity[3] === 'string' && identity[3]) return identity[3];
  if (identity.length === 5 && identity[0] === 'tree' && typeof identity[2] === 'string' && objectSha.test(identity[2]) && typeof identity[3] === 'boolean' && typeof identity[4] === 'string' && identity[4]) return identity[4];
  return null;
}
function stalePrivateScopeForKey(key: string): string | null {
  const scope = key.startsWith(cachePrefix) ? cacheScopeForKey(key) : legacyScopeForKey(key, 'tree') ?? legacyScopeForKey(key, 'view');
  return scope && scope !== 'public' ? scope : null;
}
// Tree blocks live in IndexedDB: ScriptCat rewrites a script's whole GM record on every
// write, so keeping multi-megabyte blocks in GM made each block write stall the browser.
type StoredKey = { key: string; blob: boolean; gm: boolean };
type StoredKeyInventory = { entries: StoredKey[]; blobError?: unknown };
type StoredKeySource = 'blob' | 'gm';
async function readStored(source: StoredKeySource, key: string): Promise<unknown> {
  return source === 'blob' ? readBlob<string>(key) : GM.getValue<unknown>(key);
}
async function deleteStored(source: StoredKeySource, key: string): Promise<void> {
  if (source === 'blob') await deleteBlob(key);
  else await GM.deleteValue(key);
}
async function readRaw(key: string): Promise<unknown> { return readStored('blob', key); }
async function storedKeys(): Promise<StoredKeyInventory> {
  const entries = new Map<string, StoredKey>();
  let blobError: unknown;
  try {
    for (const key of await listBlobKeys()) entries.set(key, { key, blob: true, gm: false });
  } catch (error) { blobError = error; }
  for (const key of await GM.listValues()) {
    const current = entries.get(key);
    if (current) current.gm = true;
    else entries.set(key, { key, blob: false, gm: true });
  }
  return { entries: [...entries.values()], blobError };
}
async function allowed(context: CommitContext, scope: AuthScope): Promise<boolean> {
  if (context.visibility === 'public') return true;
  const now = await readAuthScope();
  return scope.authenticated && now.authenticated && now.id === scope.id && isAuthScopeCurrent(scope);
}
async function readCacheRecord(key: string, context: CommitContext, scope: AuthScope): Promise<CacheRecord | null> {
  if (!await allowed(context, scope)) return null;
  const raw = await measureAsync('cache.block.get', 0, () => readRaw(key));
  if (typeof raw === 'string') countPerformance('cache.block.readChars', raw.length);
  const record = measureSync('cache.block.validate', typeof raw === 'string' ? raw.length : 0, () => parseCache(key, raw));
  if (!record || record.scope !== cacheScope(context, scope) || record.private !== (context.visibility !== 'public') || !await allowed(context, scope)) return null;
  return record;
}
// Callers hold storage before taking authorization; helpers never reacquire storage.
async function deleteUnchanged(key: string, raw: unknown, scope: AuthScope, source: StoredKeySource = 'blob'): Promise<boolean> {
  return withAuthLock(async () => {
    if (!isAuthScopeCurrent(scope)) return false;
    const current = await readStored(source, key);
    if (!isAuthScopeCurrent(scope) || current !== raw) return false;
    await deleteStored(source, key);
    return true;
  });
}
async function readRecord(key: string, context: RepoContext, scope: AuthScope): Promise<RecordValue | null> {
  if (!await allowed(context, scope)) return null;
  const raw = await measureAsync('cache.view.get', 0, () => GM.getValue(key));
  const record = measureSync('cache.view.validate', typeof raw === 'string' ? raw.length : 0, () => parseLegacy(key, raw));
  if (!record || record.scope !== cacheScope(context, scope) || record.private !== (context.visibility !== 'public') || !await allowed(context, scope)) return null;
  return record;
}
async function finishWrite(key: string, serialized: string, context: CommitContext, scope: AuthScope): Promise<void> {
  const authorized = await allowed(context, scope);
  if (!authorized || !await allowed(context, scope)) {
    await deleteUnchanged(key, serialized, await readAuthScope());
    throw new DOMException('Authorization changed', 'AbortError');
  }
}
export async function countDirectoryCache(): Promise<number> {
  const inventory = await measureAsync('cache.directory_count.list', 0, () => storedKeys());
  if (inventory.blobError) throw inventory.blobError;
  let count = 0;
  for (const { key } of inventory.entries) if (key.startsWith(cachePrefix) || legacyScopeForKey(key, 'tree') !== null) count++;
  return count;
}
export async function clearDirectoryCache(): Promise<void> {
  await measureAsync('cache.directory_clear.locked', 0, () => withStorageLock(async () => {
    const inventory = await measureAsync('cache.directory_clear.list', 0, () => storedKeys());
    for (const { key, blob, gm } of inventory.entries) {
      if (!key.startsWith(cachePrefix) && legacyScopeForKey(key, 'tree') === null) continue;
      if (blob) await deleteStored('blob', key);
      if (gm) await deleteStored('gm', key);
    }
    if (inventory.blobError) throw inventory.blobError;
  }));
}
export async function purgePrivateData(): Promise<void> {
  await measureAsync('cache.private_cleanup.locked', 0, () => withStorageLock(async () => {
    const scope = await readAuthScope();
    const inventory = await measureAsync('cache.private_cleanup.list', 0, () => storedKeys());
    for (const { key, blob, gm } of inventory.entries) {
      if (!isAuthScopeCurrent(scope)) return;
      const staleScope = stalePrivateScopeForKey(key);
      if (staleScope === null || staleScope === scope.id) continue;
      for (const source of (['blob', 'gm'] as const).filter(source => source === 'blob' ? blob : gm)) {
        const raw = await measureAsync('cache.private_cleanup.get', 0, () => readStored(source, key));
        if (!isAuthScopeCurrent(scope)) return;
        await deleteUnchanged(key, raw, scope, source);
      }
    }
    if (inventory.blobError) throw inventory.blobError;
  }));
}
function withStorageLock<T>(operation: () => Promise<T>): Promise<T> {
  if (!performanceDiagnosticsEnabled()) return navigator.locks.request(storageLock, operation);
  const waiting = performance.now();
  return navigator.locks.request(storageLock, async () => {
    recordPerformanceTiming('storage.lock.wait', performance.now() - waiting);
    return operation();
  });
}

async function writeRecord(key: string, context: CommitContext, scope: AuthScope, record: RecordValue | CacheRecord): Promise<void> {
  const units = record.schema === 2 && record.kind === 'response' ? record.response.tree.length : 0;
  await measureAsync('cache.write.total', units, () => withStorageLock(async () => {
    if (!await allowed(context, scope)) throw new DOMException('Authorization changed', 'AbortError');
    const serialized = measureSync('cache.write.serialize', units, () => JSON.stringify(record));
    if (record.schema === 2 && record.kind === 'response') {
      const raw = await measureAsync('cache.write.previous_get', 0, () => readRaw(key));
      const previous = measureSync('cache.write.previous_validate', typeof raw === 'string' ? raw.length : 0, () => parseCache(key, raw));
      if (!await allowed(context, scope)) throw new DOMException('Authorization changed', 'AbortError');
      if (record.response.truncated && (previous?.kind === 'split' || (previous?.kind === 'response' && !previous.response.truncated))) {
        await finishWrite(key, raw as string, context, scope);
        return;
      }
    }
    await measureAsync('cache.write.set', serialized.length, () => writeBlob(key, serialized));
    await finishWrite(key, serialized, context, scope);
  }));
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
  const serialized = measureSync('cache.view.serialize', 0, () => JSON.stringify({ schema: 1, scope: cacheScope(context, scope), private: context.visibility !== 'public', usedAt: Date.now(), view }));
  GM_setValue(key, serialized);
  await measureAsync('cache.view.write', serialized.length, () => withStorageLock(() => finishWrite(key, serialized, context, scope)));
}
