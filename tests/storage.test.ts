import { expect, it, vi } from 'vitest';
import { clearToken, configureToken, readAuthScope } from '../src/credentials';
import { clearDirectoryCache, countDirectoryCache, purgePrivateData, readCommitTree, readTreeBlock, readView, writeCommitTree, writeTreeBlock, writeView } from '../src/storage/repository-store';
import * as blobStore from '../src/blob-store';
import { readSettings, writeSettings } from '../src/settings';
import type { TreeResponse, ViewState } from '../src/types';
import { context, entry, sha } from './fixtures';
import { deferred, GM, setHttpHandler, values } from './gm';
import { stores as blobStores } from './indexed-db';
async function authorize() { setHttpHandler(async () => ({ body: { id: 1, login: 'api-user' } })); return await configureToken('unit-test-token'); }
const privateContext = { ...context, visibility: 'private' as const };
const cachePrefix = 'ogt:cache:v2:';
const commitKey = (scope = 'public') => cachePrefix + JSON.stringify(['commit', context.repoId, context.commitSha, scope]);
const blockKey = (scope = 'public', treeSha = context.rootTreeSha, recursive = true) => cachePrefix + JSON.stringify(['tree', context.repoId, treeSha, recursive, scope]);
const legacyTreeKey = (scope = 'public', treeSha = context.rootTreeSha) => 'ogt:data:v1:' + JSON.stringify(['tree', context.repoId, treeSha, scope]);
const response: TreeResponse = { sha: context.rootTreeSha, truncated: false, tree: [entry('cached.ts')] };
const responseRecord = () => ({ schema: 2, kind: 'response', repoId: context.repoId, scope: 'public', private: false, usedAt: 1, treeSha: context.rootTreeSha, recursive: true, response });
const splitRecord = (scope: string, treeSha = sha(4)) => ({ schema: 2, kind: 'split', repoId: context.repoId, scope, private: scope !== 'public', usedAt: 1, treeSha, recursive: true });
it('treeBlockIdentityAndValidation', async () => {
  const scope = await readAuthScope();
  await writeCommitTree(context, scope); await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  expect(await readCommitTree(context, scope)).toBe(context.rootTreeSha);
  expect(await readCommitTree({ ...context, commitSha: sha(9) }, scope)).toBeNull();
  expect(await readCommitTree({ ...context, repoId: 2 }, scope)).toBeNull();
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  expect(await readTreeBlock({ ...context, repoId: 2 }, scope, context.rootTreeSha, true)).toBeNull();
  expect(await readTreeBlock(context, scope, sha(9), true)).toBeNull();
  expect(await readTreeBlock(context, scope, context.rootTreeSha, false)).toBeNull();
  expect(await readTreeBlock({ ...context, commitSha: sha(9), rootTreeSha: sha(8) }, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  const empty: TreeResponse = { sha: sha(5), truncated: false, tree: [] };
  await writeTreeBlock(context, scope, sha(5), false, empty);
  expect(await readTreeBlock(context, scope, sha(5), false)).toEqual({ kind: 'response', response: empty });
  blobStores.get('blobs')!.set(blockKey('public', sha(4)), JSON.stringify(splitRecord('public')));
  expect(await readTreeBlock(context, scope, sha(4), true)).toEqual({ kind: 'split' });
  expect(await readTreeBlock(context, scope, sha(4), false)).toBeNull();
  for (const broken of [
    null, '{', { ...responseRecord(), schema: 1 }, { ...responseRecord(), kind: 'other' },
    { ...responseRecord(), repoId: 2 }, { ...responseRecord(), scope: 'other' }, { ...responseRecord(), private: true },
    { ...responseRecord(), usedAt: null }, { ...responseRecord(), treeSha: sha(8) }, { ...responseRecord(), recursive: false },
    { ...responseRecord(), response: { ...response, sha: sha(8) } },
    { ...responseRecord(), response: { ...response, truncated: 'false' } },
    { ...responseRecord(), response: { ...response, tree: [entry('../unsafe.ts')] } },
    { ...responseRecord(), response: { ...response, tree: [{ ...entry('bad.ts'), sha: 'bad' }] } },
    { ...splitRecord('public', context.rootTreeSha), response },
  ]) {
    blobStores.get('blobs')!.set(blockKey(), typeof broken === 'string' ? broken : JSON.stringify(broken));
    expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toBeNull();
  }
  blobStores.get('blobs')!.set(blockKey('public', sha(4), false), JSON.stringify({ ...splitRecord('public'), recursive: false }));
  expect(await readTreeBlock(context, scope, sha(4), false)).toBeNull();
  for (const changed of [{ schema: 1 }, { repoId: 2 }, { scope: 'other' }, { private: true }, { commitSha: sha(9) }, { treeSha: 'bad' }]) {
    blobStores.get('blobs')!.set(commitKey(), JSON.stringify({ schema: 2, kind: 'commit', repoId: context.repoId, scope: 'public', private: false, usedAt: 1, commitSha: context.commitSha, treeSha: context.rootTreeSha, ...changed }));
    expect(await readCommitTree(context, scope)).toBeNull();
  }
});
it('privateCacheRequiresCurrentScope', async () => {
  const scope = await authorize();
  await writeCommitTree(privateContext, scope); await writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const state: ViewState = { browsing: { expanded: ['private'], scrollTop: 0, anchorPath: null, anchorOffset: 0 }, search: null };
  await writeView(privateContext, scope, state);
  blobStores.get('blobs')!.set(blockKey(scope.id, sha(4)), JSON.stringify(splitRecord(scope.id)));
  const legacyKey = 'ogt:data:v1:' + JSON.stringify(['tree', context.repoId, context.rootTreeSha, scope.id]);
  values.set(legacyKey, JSON.stringify({ schema: 1, scope: scope.id, private: true, usedAt: 1, entries: [entry('legacy-private.ts')] }));
  expect(await readCommitTree(privateContext, scope)).toBe(context.rootTreeSha);
  expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  await clearToken();
  expect(await readCommitTree(privateContext, scope)).toBeNull();
  expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
  expect(await readCommitTree(privateContext, await readAuthScope())).toBeNull();
  expect(await readTreeBlock(privateContext, await readAuthScope(), context.rootTreeSha, true)).toBeNull();
  await expect(writeCommitTree(privateContext, scope)).rejects.toMatchObject({ name: 'AbortError' });
  await expect(writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response)).rejects.toMatchObject({ name: 'AbortError' });
  expect(await readTreeBlock(privateContext, scope, sha(4), true)).toBeNull();
  expect(await readView(privateContext, scope)).toBeNull();
  const next = await authorize();
  expect(await readCommitTree(privateContext, next)).toBeNull();
  expect(await readTreeBlock(privateContext, next, context.rootTreeSha, true)).toBeNull();
  await writeCommitTree(privateContext, next); await writeTreeBlock(privateContext, next, context.rootTreeSha, true, response);
  blobStores.get('blobs')!.set(blockKey(next.id, sha(4)), JSON.stringify(splitRecord(next.id)));
  await writeView(privateContext, next, state);
  const currentLegacyKey = 'ogt:data:v1:' + JSON.stringify(['tree', context.repoId, context.rootTreeSha, next.id]);
  values.set(currentLegacyKey, JSON.stringify({ schema: 1, scope: next.id, private: true, usedAt: 1, entries: [entry('current-private.ts')] }));
  await writeCommitTree(context, next); await writeTreeBlock(context, next, context.rootTreeSha, true, response);
  blobStores.get('blobs')!.set(blockKey('public', sha(4)), JSON.stringify(splitRecord('public')));
  values.set(legacyTreeKey(), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 1, entries: [entry('legacy-public.ts')] }));
  await purgePrivateData();
  expect([...values.keys()].filter(key => key.includes(scope.id))).toEqual([]);
  expect(values.has(legacyKey)).toBe(false);
  expect(await readCommitTree(privateContext, next)).toBe(context.rootTreeSha);
  expect(await readTreeBlock(privateContext, next, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  expect(await readTreeBlock(privateContext, next, sha(4), true)).toEqual({ kind: 'split' });
  expect(values.has(currentLegacyKey)).toBe(true); expect(await readView(privateContext, next)).toEqual(state);
  expect(await readCommitTree(context, next)).toBe(context.rootTreeSha);
  expect(await readTreeBlock(context, next, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  expect(await readTreeBlock(context, next, sha(4), true)).toEqual({ kind: 'split' });
  expect(values.has(legacyTreeKey())).toBe(true);
});
it('visibilityChangeStopsPublicReuse', async () => {
  const scope = await authorize(); await writeCommitTree(context, scope); await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  expect(await readCommitTree(privateContext, scope)).toBeNull();
  expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
  blobStores.get('blobs')!.set(commitKey(scope.id), blobStores.get('blobs')!.get(commitKey())); blobStores.get('blobs')!.set(blockKey(scope.id), blobStores.get('blobs')!.get(blockKey()));
  expect(await readCommitTree(privateContext, scope)).toBeNull();
  expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
});
it.each(['commit', 'response'] as const)('lateWriteCannotReviveClearedScope: %s', async kind => {
  const scope = await authorize(); const entered = deferred<void>(), release = deferred<void>();
  const original = blobStore.writeBlob;
  vi.spyOn(blobStore, 'writeBlob').mockImplementation(async (key, value) => { if (key.startsWith(cachePrefix)) { entered.resolve(); await release.promise; } await original(key, value); });
  const writing = kind === 'commit' ? writeCommitTree(privateContext, scope) : writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const rejected = expect(writing).rejects.toMatchObject({ name: 'AbortError' });
  let cleanup: Promise<void> | undefined;
  try { await entered.promise; await clearToken(); cleanup = purgePrivateData(); }
  finally { release.resolve(); await Promise.all([rejected, cleanup]); }
  expect(await readCommitTree(privateContext, scope)).toBeNull(); expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
  expect([...blobStores.get('blobs')!.keys()].filter(key => key.startsWith(cachePrefix))).toEqual([]);
});
it.each(['commit', 'response'] as const)('private cache reads reject a scope revoked during GM retrieval: %s', async kind => {
  const scope = await authorize(); await writeCommitTree(privateContext, scope); await writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const entered = deferred<void>(), release = deferred<void>(), original = blobStore.readBlob;
  vi.spyOn(blobStore, 'readBlob').mockImplementation(async key => {
    const result = await original(key);
    if (key === (kind === 'commit' ? commitKey(scope.id) : blockKey(scope.id))) { entered.resolve(); await release.promise; }
    return result;
  });
  const reading = kind === 'commit' ? readCommitTree(privateContext, scope) : readTreeBlock(privateContext, scope, context.rootTreeSha, true);
  try { await entered.promise; await clearToken(); }
  finally { release.resolve(); await reading; }
  expect(await reading).toBeNull();
});
it.each(['commit', 'response'] as const)('rejected GM writes are not reported as persisted: %s', async kind => {
  const scope = await readAuthScope(); const failure = new Error('Storage write rejected');
  vi.spyOn(blobStore, 'writeBlob').mockRejectedValueOnce(failure);
  await expect(kind === 'commit' ? writeCommitTree(context, scope) : writeTreeBlock(context, scope, context.rootTreeSha, true, response)).rejects.toBe(failure);
  expect(await readCommitTree(context, scope)).toBeNull(); expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toBeNull();
});
it('reading state stays isolated by branch and includes both snapshots', async () => {
  const scope = await readAuthScope();
  const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 24, anchorPath: 'docs/a.md', anchorOffset: 0 }, search: { query: 'auth', view: { expanded: ['src/auth'], scrollTop: 48, anchorPath: 'src/auth/a.ts', anchorOffset: 0 }, collapsed: ['src/auth/hidden'] } };
  await writeView(context, scope, state);
  expect(await readView({ ...context, refName: 'dev' }, scope)).toBeNull();
  expect(await readView(context, scope)).toEqual(state);
});
it('an old cleanup cannot delete records written under a replacement credential', async () => {
  let next = await authorize();
  const entered = deferred<void>(), release = deferred<void>();
  const original = GM.listValues;
  vi.spyOn(GM, 'listValues').mockImplementationOnce(async () => { entered.resolve(); await release.promise; return original(); });
  const oldCleanup = purgePrivateData();
  let writing: Promise<void> | undefined;
  const state: ViewState = { browsing: { expanded: ['src'], scrollTop: 24, anchorPath: 'src', anchorOffset: 0 }, search: null };
  try {
    await entered.promise; next = await configureToken('replacement-token');
    writing = writeView(privateContext, next, state);
  } finally { release.resolve(); await Promise.all([oldCleanup, writing]); }
  expect(await readView(privateContext, next)).toEqual(state);
});
it('cleanup compares the current value before deleting a stale-scope record', async () => {
  const scope = await authorize(); await writeCommitTree(privateContext, scope);
  const key = commitKey(scope.id), stale = values.get(key);
  await clearToken();
  const replacement = JSON.stringify({ schema: 2, kind: 'commit', repoId: context.repoId, scope: scope.id, private: true, usedAt: 2, commitSha: context.commitSha, treeSha: sha(8) });
  const original = blobStore.readBlob; let scanned = false;
  vi.spyOn(blobStore, 'readBlob').mockImplementation(async name => {
    if (name === key && !scanned) { scanned = true; blobStores.get('blobs')!.set(key, replacement); return stale as never; }
    return original(name);
  });
  await purgePrivateData();   expect(blobStores.get('blobs')!.get(key)).toBe(replacement);
});
it('page-exit view persistence submits synchronously even while the storage lock is held', async () => {
  const scope = await readAuthScope(), entered = deferred<void>(), release = deferred<void>();
  const holder = navigator.locks.request('opsgittrees:storage', async () => { entered.resolve(); await release.promise; });
  const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 12, anchorPath: 'docs', anchorOffset: 0 }, search: null };
  let writing: Promise<void> | undefined;
  try {
    await entered.promise; writing = writeView(context, scope, state);
    expect([...values.keys()].some(key => key.startsWith('ogt:data:v1:["view",'))).toBe(true);
  } finally { release.resolve(); await Promise.all([holder, writing]); }
  expect(await readView(context, scope)).toEqual(state);
});
it('latePartialWritesKeepStrongerBlocks', async () => {
  const scope = await readAuthScope(); const partial: TreeResponse = { ...response, truncated: true, tree: [entry('late.ts')] };
  for (const recursive of [true, false]) {
    await writeTreeBlock(context, scope, context.rootTreeSha, recursive, response);
    await writeTreeBlock(context, scope, context.rootTreeSha, recursive, partial);
    expect(await readTreeBlock(context, scope, context.rootTreeSha, recursive)).toEqual({ kind: 'response', response });
  }
  blobStores.get('blobs')!.set(blockKey(), JSON.stringify(splitRecord('public', context.rootTreeSha)));
  await writeTreeBlock(context, scope, context.rootTreeSha, true, partial);
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'split' });
  await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
});
it('purges only stale private cache scopes without reading public or current records', async () => {
  const scope = await authorize();
  const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 42, anchorPath: 'docs', anchorOffset: 3 }, search: null };
  await writeView(context, scope, state); await writeView(privateContext, scope, state);
  await writeSettings({ width: 340, language: 'zh-CN' });
  await writeCommitTree(context, scope); await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  await writeCommitTree(privateContext, scope); await writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const legacy = (recordScope: string) => JSON.stringify({ schema: 1, scope: recordScope, private: recordScope !== 'public', usedAt: 1, entries: [entry('legacy.ts')] });
  const currentLegacyKey = legacyTreeKey(scope.id);
  const staleLegacyKey = legacyTreeKey('stale-scope', sha(4));
  const staleViewKey = 'ogt:data:v1:' + JSON.stringify(['view', context.repoId, context.refKind, context.refName, 'stale-scope']);
  const staleV2Key = cachePrefix + JSON.stringify(['tree', context.repoId, sha(5), true, 'stale-scope']);
  const staleGmV2Key = cachePrefix + JSON.stringify(['tree', context.repoId, sha(6), true, 'stale-scope']);
  values.set(legacyTreeKey(), legacy('public'));
  values.set(currentLegacyKey, legacy(scope.id));
  values.set(staleLegacyKey, legacy('stale-scope'));
  values.set(staleViewKey, JSON.stringify({ schema: 1, scope: 'stale-scope', private: true, usedAt: 1, view: state }));
  blobStores.get('blobs')!.set(staleV2Key, 'stale private payload');
  values.set(staleGmV2Key, 'stale private GM payload');
  const publicViewKey = 'ogt:data:v1:' + JSON.stringify(['view', context.repoId, context.refKind, context.refName, 'public']);
  values.set('ogt:icons:v1:material', { text: 'icon data' });
  const token = values.get('ogt:credentials:v1');
  const getValue = vi.spyOn(GM, 'getValue'), readBlob = vi.spyOn(blobStore, 'readBlob');
  try {
    await purgePrivateData();
    const inspectedKeys = [...getValue.mock.calls.map(([key]) => key), ...readBlob.mock.calls.map(([key]) => key)];
    for (const key of [staleLegacyKey, staleViewKey, staleV2Key, staleGmV2Key]) expect(inspectedKeys).toContain(key);
    for (const key of [commitKey(), blockKey(), commitKey(scope.id), blockKey(scope.id), currentLegacyKey, publicViewKey]) expect(inspectedKeys).not.toContain(key);
  } finally { getValue.mockRestore(); readBlob.mockRestore(); }
  expect(values.has(staleLegacyKey)).toBe(false); expect(values.has(staleViewKey)).toBe(false); expect(values.has(staleGmV2Key)).toBe(false);
  expect(blobStores.get('blobs')!.has(staleV2Key)).toBe(false);
  expect(values.has(legacyTreeKey())).toBe(true); expect(values.has(currentLegacyKey)).toBe(true);
  expect(await readView(context, scope)).toEqual(state); expect(await readView(privateContext, scope)).toEqual(state);
  expect((await readSettings()).width).toBe(340); expect(values.get('ogt:credentials:v1')).toEqual(token);
  expect(values.has('ogt:icons:v1:material')).toBe(true);
});
it('counts directory cache keys without reading record payloads', async () => {
  blobStores.get('blobs')!.set(commitKey(), 'commit payload');
  blobStores.get('blobs')!.set(blockKey(), 'tree payload');
  blobStores.get('blobs')!.set(cachePrefix + 'malformed-key', 'ignored content');
  values.set(legacyTreeKey(), 'legacy payload');
  values.set('ogt:data:v1:' + JSON.stringify(['view', context.repoId, context.refKind, context.refName, 'public']), 'view payload');
  values.set('ogt:settings:v1', { width: 300 });
  values.set('ogt:credentials:v1', { token: 'secret' });
  values.set('ogt:icons:v1:material', { text: 'icon data' });
  values.set('unrelated', 'other data');
  const getValue = vi.spyOn(GM, 'getValue');
  try {
    expect(await countDirectoryCache()).toBe(4);
    expect(getValue).not.toHaveBeenCalled();
  } finally { getValue.mockRestore(); }
});
it('manual directory-cache clear preserves views preferences credentials and icons', async () => {
  const scope = await authorize();
  const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 12, anchorPath: 'docs', anchorOffset: 0 }, search: null };
  await writeView(context, scope, state); await writeView(privateContext, scope, state);
  await writeSettings({ width: 320, language: 'zh-CN' });
  await writeCommitTree(context, scope); await writeTreeBlock(privateContext, scope, sha(4), true, { ...response, sha: sha(4) });
  blobStores.get('blobs')!.set(cachePrefix + 'malformed-key', 'also clear');
  values.set(cachePrefix + JSON.stringify(['tree', context.repoId, sha(5), true, 'public']), 'old GM cache payload');
  values.set(legacyTreeKey(), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 1, entries: [entry('legacy.ts')] }));
  values.set(legacyTreeKey('other-private-scope', sha(4)), JSON.stringify({ schema: 1, scope: 'other-private-scope', private: true, usedAt: 1, entries: [entry('private.ts')] }));
  values.set('ogt:icons:v1:material', { text: 'icon data' });
  const token = values.get('ogt:credentials:v1');
  await clearDirectoryCache();
  expect(blobStores.get('blobs')!.has(commitKey())).toBe(false); expect(blobStores.get('blobs')!.has(blockKey(scope.id, sha(4)))).toBe(false);
  expect(blobStores.get('blobs')!.has(cachePrefix + 'malformed-key')).toBe(false);
  expect(values.has(cachePrefix + JSON.stringify(['tree', context.repoId, sha(5), true, 'public']))).toBe(false);
  expect(values.has(legacyTreeKey())).toBe(false);
  expect(values.has(legacyTreeKey('other-private-scope', sha(4)))).toBe(false);
  expect(await readView(context, scope)).toEqual(state); expect(await readView(privateContext, scope)).toEqual(state);
  expect((await readSettings()).width).toBe(320); expect(values.get('ogt:credentials:v1')).toEqual(token);
  expect(values.has('ogt:icons:v1:material')).toBe(true);
});
it('manual directory-cache clear propagates storage deletion errors', async () => {
  const key = commitKey(); blobStores.get('blobs')!.set(key, 'cache'); values.set('unrelated', 'preserve');
  const failure = new Error('Storage deletion denied');
  vi.spyOn(blobStore, 'deleteBlob').mockRejectedValueOnce(failure);
  await expect(clearDirectoryCache()).rejects.toBe(failure);
  expect(blobStores.get('blobs')!.has(key)).toBe(true); expect(values.has('unrelated')).toBe(true);
});
it('manual directory-cache clear removes GM cache even when IndexedDB enumeration fails', async () => {
  const oldV2Key = cachePrefix + JSON.stringify(['tree', context.repoId, sha(7), true, 'public']);
  values.set(oldV2Key, 'old GM cache payload'); values.set(legacyTreeKey(), 'legacy cache payload');
  const failure = new Error('IndexedDB unavailable');
  vi.spyOn(blobStore, 'listBlobKeys').mockRejectedValueOnce(failure);
  await expect(clearDirectoryCache()).rejects.toBe(failure);
  expect(values.has(oldV2Key)).toBe(false); expect(values.has(legacyTreeKey())).toBe(false);
});
it('directory-cache clear waits for queued writes and later writes can repopulate', async () => {
  const scope = await readAuthScope(), entered = deferred<void>(), release = deferred<void>();
  const key = blockKey(); const original = blobStore.writeBlob;
  const setValue = vi.spyOn(blobStore, 'writeBlob').mockImplementation(async (name, value) => {
    if (name === key) { entered.resolve(); await release.promise; }
    await original(name, value);
  });
  const writing = writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  let clearing: Promise<void> | undefined;
  let cleared = false;
  try {
    await entered.promise;
    clearing = clearDirectoryCache();
    void clearing.then(() => { cleared = true; });
    await Promise.resolve();
    expect(cleared).toBe(false);
    release.resolve();
    await Promise.all([writing, clearing]);
    expect(blobStores.get('blobs')!.has(key)).toBe(false);
  } finally {
    release.resolve();
    await Promise.allSettled([writing, clearing ?? Promise.resolve()]);
    setValue.mockRestore();
  }
  const laterSha = sha(9);
  await writeTreeBlock(context, scope, laterSha, true, { ...response, sha: laterSha });
  expect(blobStores.get('blobs')!.has(blockKey('public', laterSha))).toBe(true);
});
it('directory writes do not enumerate storage after large cumulative writes', async () => {
  const scope = await readAuthScope();
  const listValues = vi.spyOn(GM, 'listValues');
  try {
    for (let i = 0; i < 40; i++) {
      const treeSha = sha(20 + i);
      await writeTreeBlock(context, scope, treeSha, true, { sha: treeSha, truncated: false, tree: [] });
    }
    for (let i = 0; i < 5; i++) {
      const treeSha = sha(60 + i);
      await writeTreeBlock(context, scope, treeSha, true, { sha: treeSha, truncated: false, tree: [entry('x'.repeat(256 * 1024))] });
    }
    expect(listValues).not.toHaveBeenCalled();
  } finally { listValues.mockRestore(); }
});

it('missing and legacy icon preferences preserve the default appearance', async () => {
  expect(await readSettings()).toEqual({ collapsed: false, width: 280, side: 'left', shortcutsEnabled: true, language: 'auto', iconTheme: 'default' });
  values.set('ogt:settings:v1', { collapsed: true, width: 340, shortcutsEnabled: false, language: 'zh-CN' });
  expect(await readSettings()).toEqual({ collapsed: true, width: 340, side: 'left', shortcutsEnabled: false, language: 'zh-CN', iconTheme: 'default' });
});

it.each([null, 'right', 'Right', 7, false])('normalizes stored sidebar side %j', async side => {
  values.set('ogt:settings:v1', { side });
  expect((await readSettings()).side).toBe(side === 'right' ? 'right' : 'left');
});

it('saves the sidebar side with other preferences', async () => {
  await writeSettings({ side: 'right', width: 340 });
  expect(await readSettings()).toMatchObject({ side: 'right', width: 340 });
});

it.each([null, 'malformed', 7, false, []])('malformed stored settings %j use safe defaults', async stored => {
  values.set('ogt:settings:v1', stored);
  expect(await readSettings()).toEqual({ collapsed: false, width: 280, side: 'left', shortcutsEnabled: true, language: 'auto', iconTheme: 'default' });
});

it.each([null, 'future-theme', 'Material', 7, false, {}])('invalid stored icon theme %j falls back without losing other preferences', async iconTheme => {
  values.set('ogt:settings:v1', { collapsed: true, width: 340, shortcutsEnabled: false, language: 'zh-CN', iconTheme });
  expect(await readSettings()).toEqual({ collapsed: true, width: 340, side: 'left', shortcutsEnabled: false, language: 'zh-CN', iconTheme: 'default' });
});

it.each(['default', 'material', 'atom'] as const)('reads the saved %s icon theme', async iconTheme => {
  values.set('ogt:settings:v1', { iconTheme });
  expect((await readSettings()).iconTheme).toBe(iconTheme);
});

it('concurrent changes to different preferences preserve all choices', async () => {
  await Promise.all([writeSettings({ shortcutsEnabled: false }), writeSettings({ width: 340 }), writeSettings({ language: 'zh-CN' }), writeSettings({ iconTheme: 'atom' })]);
  expect(await readSettings()).toEqual({ collapsed: false, side: 'left', shortcutsEnabled: false, width: 340, language: 'zh-CN', iconTheme: 'atom' });
});

