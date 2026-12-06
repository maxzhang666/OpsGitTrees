import { expect, it, vi } from 'vitest';
import { clearToken, configureToken, readAuthScope } from '../src/credentials';
import { purgePrivateData, readCommitTree, readSettings, readTreeBlock, readView, StorageLimitError, writeCommitTree, writeSettings, writeTreeBlock, writeView } from '../src/storage';
import { TreeIndex } from '../src/tree-index';
import type { TreeResponse, ViewState } from '../src/types';
import { context, entry, sha } from './fixtures';
import { deferred, GM, setHttpHandler, values } from './gm';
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
  values.set(blockKey('public', sha(4)), JSON.stringify(splitRecord('public')));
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
    values.set(blockKey(), typeof broken === 'string' ? broken : JSON.stringify(broken));
    expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toBeNull();
  }
  values.set(blockKey('public', sha(4), false), JSON.stringify({ ...splitRecord('public'), recursive: false }));
  expect(await readTreeBlock(context, scope, sha(4), false)).toBeNull();
  for (const changed of [{ schema: 1 }, { repoId: 2 }, { scope: 'other' }, { private: true }, { commitSha: sha(9) }, { treeSha: 'bad' }]) {
    values.set(commitKey(), JSON.stringify({ schema: 2, kind: 'commit', repoId: context.repoId, scope: 'public', private: false, usedAt: 1, commitSha: context.commitSha, treeSha: context.rootTreeSha, ...changed }));
    expect(await readCommitTree(context, scope)).toBeNull();
  }
});
it('privateCacheRequiresCurrentScope', async () => {
  const scope = await authorize();
  await writeCommitTree(privateContext, scope); await writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const state: ViewState = { browsing: { expanded: ['private'], scrollTop: 0, anchorPath: null, anchorOffset: 0 }, search: null };
  await writeView(privateContext, scope, state);
  values.set(blockKey(scope.id, sha(4)), JSON.stringify(splitRecord(scope.id)));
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
  values.set(blockKey(next.id, sha(4)), JSON.stringify(splitRecord(next.id)));
  await writeView(privateContext, next, state);
  const currentLegacyKey = 'ogt:data:v1:' + JSON.stringify(['tree', context.repoId, context.rootTreeSha, next.id]);
  values.set(currentLegacyKey, JSON.stringify({ schema: 1, scope: next.id, private: true, usedAt: 1, entries: [entry('current-private.ts')] }));
  await writeCommitTree(context, next); await writeTreeBlock(context, next, context.rootTreeSha, true, response);
  values.set(blockKey('public', sha(4)), JSON.stringify(splitRecord('public')));
  values.set(legacyTreeKey(), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 1, entries: [entry('legacy-public.ts')] }));
  await purgePrivateData();
  expect([...values.keys()].filter(key => key.includes(scope.id))).toEqual([]);
  expect(values.has(legacyKey)).toBe(false);
  expect(await readCommitTree(privateContext, next)).toBe(context.rootTreeSha);
  expect(await readTreeBlock(privateContext, next, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  expect(await readTreeBlock(privateContext, next, sha(4), true)).toEqual({ kind: 'split' });
  expect(values.has(currentLegacyKey)).toBe(false); expect(await readView(privateContext, next)).toEqual(state);
  expect(await readCommitTree(context, next)).toBe(context.rootTreeSha);
  expect(await readTreeBlock(context, next, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  expect(await readTreeBlock(context, next, sha(4), true)).toEqual({ kind: 'split' });
  expect(values.has(legacyTreeKey())).toBe(false);
  await purgePrivateData();
});
it('visibilityChangeStopsPublicReuse', async () => {
  const scope = await authorize(); await writeCommitTree(context, scope); await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  expect(await readCommitTree(privateContext, scope)).toBeNull();
  expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
  values.set(commitKey(scope.id), values.get(commitKey())); values.set(blockKey(scope.id), values.get(blockKey()));
  expect(await readCommitTree(privateContext, scope)).toBeNull();
  expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
});
it.each(['commit', 'response'] as const)('lateWriteCannotReviveClearedScope: %s', async kind => {
  const scope = await authorize(); const entered = deferred<void>(), release = deferred<void>();
  const original = GM.setValue;
  vi.spyOn(GM, 'setValue').mockImplementation(async (key, value) => { if (key.startsWith(cachePrefix)) { entered.resolve(); await release.promise; } await original(key, value); });
  const writing = kind === 'commit' ? writeCommitTree(privateContext, scope) : writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const rejected = expect(writing).rejects.toMatchObject({ name: 'AbortError' });
  let cleanup: Promise<void> | undefined;
  try { await entered.promise; await clearToken(); cleanup = purgePrivateData(); }
  finally { release.resolve(); await Promise.all([rejected, cleanup]); }
  expect(await readCommitTree(privateContext, scope)).toBeNull(); expect(await readTreeBlock(privateContext, scope, context.rootTreeSha, true)).toBeNull();
  expect([...values.keys()].filter(key => key.startsWith(cachePrefix))).toEqual([]);
});
it.each(['commit', 'response'] as const)('private cache reads reject a scope revoked during GM retrieval: %s', async kind => {
  const scope = await authorize(); await writeCommitTree(privateContext, scope); await writeTreeBlock(privateContext, scope, context.rootTreeSha, true, response);
  const entered = deferred<void>(), release = deferred<void>(), original = GM.getValue;
  vi.spyOn(GM, 'getValue').mockImplementation(async (key, fallback) => {
    const result = await original(key, fallback);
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
  vi.spyOn(GM, 'setValue').mockRejectedValueOnce(failure);
  await expect(kind === 'commit' ? writeCommitTree(context, scope) : writeTreeBlock(context, scope, context.rootTreeSha, true, response)).rejects.toBe(failure);
  expect(await readCommitTree(context, scope)).toBeNull(); expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toBeNull();
});
it('evicts ordinary records before recovery skeletons within the combined budget', async () => {
  const scope = await readAuthScope();
  const oldOrdinary = { sha: sha(4), truncated: false, tree: [entry('x'.repeat(4 * 1024 * 1024), 'blob', 4)] };
  const retainedOrdinary = { sha: sha(5), truncated: false, tree: [entry('y'.repeat(4 * 1024 * 1024), 'blob', 5)] };
  values.set(blockKey('public', sha(4)), JSON.stringify({ ...responseRecord(), usedAt: 1, treeSha: sha(4), response: oldOrdinary }));
  values.set(blockKey('public', sha(5)), JSON.stringify({ ...responseRecord(), usedAt: 2, treeSha: sha(5), response: retainedOrdinary }));
  values.set(commitKey(), JSON.stringify({ schema: 2, kind: 'commit', repoId: context.repoId, scope: 'public', private: false, usedAt: 3, commitSha: context.commitSha, treeSha: context.rootTreeSha }));
  const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 12, anchorPath: 'docs', anchorOffset: 0 }, search: null };
  values.set('ogt:data:v1:' + JSON.stringify(['view', context.repoId, context.refKind, context.refName, 'public']), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 4, view: state }));
  values.set(blockKey('public', sha(6)), JSON.stringify({ ...splitRecord('public', sha(6)), usedAt: 0 }));
  await purgePrivateData();
  expect(await readTreeBlock(context, scope, sha(4), true)).toBeNull();
  expect(await readTreeBlock(context, scope, sha(5), true)).toEqual({ kind: 'response', response: retainedOrdinary });
  expect(await readCommitTree(context, scope)).toBe(context.rootTreeSha);
  expect(await readView(context, scope)).toEqual(state);
  expect(await readTreeBlock(context, scope, sha(6), true)).toEqual({ kind: 'split' });
  const bytes = [...values.entries()].reduce((size, [key, value]) => {
    if (!key.startsWith(cachePrefix) && !key.startsWith('ogt:data:v1:')) return size;
    return size + new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value)).byteLength;
  }, 0);
  expect(bytes).toBeLessThanOrEqual(16 * 1024 * 1024);
});

it('single directory records use the total application budget', async () => {
  const scope = await readAuthScope(); const entries = [entry('x'.repeat(3 * 1024 * 1024))];
  await writeTreeBlock(context, scope, context.rootTreeSha, true, { ...response, tree: entries });
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response: { ...response, tree: entries } });
  const oversized = [entry('x'.repeat(9 * 1024 * 1024))];
  await expect(writeTreeBlock(context, scope, context.rootTreeSha, true, { ...response, tree: oversized })).rejects.toBeInstanceOf(StorageLimitError);
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response: { ...response, tree: entries } });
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
  const original = GM.getValue; let scanned = false;
  vi.spyOn(GM, 'getValue').mockImplementation(async (name, fallback) => {
    if (name === key && !scanned) { scanned = true; values.set(key, replacement); return stale as never; }
    return original(name, fallback);
  });
  await purgePrivateData(); expect(values.get(key)).toBe(replacement);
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
it('evictionPreservesRecoverySkeleton', async () => {
  const scope = await readAuthScope(); await purgePrivateData();
  vi.spyOn(Date, 'now').mockReturnValue(1000);
  const partial: TreeResponse = { ...response, truncated: true, tree: [entry('ready.ts'), entry('界'.repeat(2 * 1024 * 1024))] };
  const listing: TreeResponse = { ...response, tree: [entry('a', 'tree', 4), entry('missing', 'tree', 5)] };
  const child: TreeResponse = { sha: sha(4), truncated: false, tree: [entry('done.ts')] };
  const ordinary: TreeResponse = { sha: sha(6), truncated: false, tree: [entry('x'.repeat(3 * 1024 * 1024))] };
  const index = new TreeIndex(); index.add(partial.tree); const paths = [...index.view('partial').entries.keys()];
  values.set(blockKey(), JSON.stringify({ ...responseRecord(), usedAt: 0, response: partial }));
  values.set(blockKey('public', context.rootTreeSha, false), JSON.stringify({ ...responseRecord(), usedAt: 1, recursive: false, response: listing }));
  values.set(blockKey('public', sha(4)), JSON.stringify({ ...responseRecord(), usedAt: 4, treeSha: sha(4), response: child }));
  values.set(blockKey('public', sha(6)), JSON.stringify({ ...responseRecord(), usedAt: 1, treeSha: sha(6), response: ordinary }));
  await purgePrivateData();
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'split' });
  expect(await readTreeBlock(context, scope, context.rootTreeSha, false)).toEqual({ kind: 'response', response: listing });
  expect(await readTreeBlock(context, scope, sha(4), true)).toEqual({ kind: 'response', response: child });
  expect([...index.view('partial').entries.keys()]).toEqual(paths);
  const raw = values.get(blockKey('public', sha(6)));
  const state: ViewState = { browsing: { expanded: ['z'.repeat(3 * 1024 * 1024)], scrollTop: 0, anchorPath: null, anchorOffset: 0 }, search: null };
  values.set('ogt:data:v1:' + JSON.stringify(['tree', context.repoId, context.rootTreeSha, 'public']), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 2, entries: [entry('z'.repeat(1.5 * 1024 * 1024))] }));
  values.set('ogt:data:v1:' + JSON.stringify(['view', context.repoId, context.refKind, context.refName, 'public']), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 3, view: state }));
  expect(await readTreeBlock(context, scope, sha(6), true)).toEqual({ kind: 'response', response: ordinary });
  expect(values.get(blockKey('public', sha(6)))).toBe(raw);
  await writeTreeBlock(context, scope, sha(8), true, { ...ordinary, sha: sha(8) });
  expect(values.has(legacyTreeKey())).toBe(false); expect(await readView(context, scope)).toEqual(state);
  expect(await readTreeBlock(context, scope, sha(6), true)).toEqual({ kind: 'response', response: ordinary });
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'split' });
  expect(await readTreeBlock(context, scope, context.rootTreeSha, false)).toEqual({ kind: 'response', response: listing });
  expect(await readTreeBlock(context, scope, sha(4), true)).toEqual({ kind: 'response', response: child });
  values.clear(); await purgePrivateData();
  const largeListing: TreeResponse = { ...response, tree: [entry('y'.repeat(5 * 1024 * 1024))] };
  values.set(blockKey(), JSON.stringify({ ...splitRecord('public', context.rootTreeSha), usedAt: 0 }));
  values.set(blockKey('public', context.rootTreeSha, false), JSON.stringify({ ...responseRecord(), usedAt: 1, recursive: false, response: largeListing }));
  values.set(blockKey('public', sha(9), false), JSON.stringify({ ...responseRecord(), usedAt: 2, treeSha: sha(9), recursive: false, response: { ...largeListing, sha: sha(9) } }));
  await purgePrivateData();
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toBeNull();
  expect(await readTreeBlock(context, scope, context.rootTreeSha, false)).toBeNull();
  expect(await readTreeBlock(context, scope, sha(9), false)).toEqual({ kind: 'response', response: { ...largeListing, sha: sha(9) } });
  const bytes = [...values.entries()].reduce((size, [key, value]) => key.startsWith(cachePrefix) ? size + new TextEncoder().encode(value as string).byteLength : size, 0);
  expect(bytes).toBeLessThanOrEqual(16 * 1024 * 1024);
});
it.each([
  ['missing', false], ['wrong scope', false], ['wrong repository', false], ['corrupt', false], ['split', false], ['cycle', false],
  ['complete recursive', true], ['complete enumeration', true],
  ['truncated enumeration', false],
] as const)('splitRequiresCachedCoverage: %s', async (kind, covered) => {
  const scope = await authorize();
  const partial: TreeResponse = { ...response, truncated: true };
  await writeTreeBlock(context, scope, context.rootTreeSha, true, partial);
  await writeTreeBlock(context, scope, context.rootTreeSha, false, { ...response, tree: [entry('child', 'tree', 4)] });
  const child: TreeResponse = { sha: sha(4), truncated: false, tree: [] };
  const fixture = { ...responseRecord(), treeSha: sha(4), response: child };
  if (kind === 'wrong scope') values.set(blockKey(scope.id, sha(4)), JSON.stringify({ ...fixture, scope: scope.id, private: true }));
  else if (kind === 'wrong repository') values.set(cachePrefix + JSON.stringify(['tree', 2, sha(4), true, 'public']), JSON.stringify({ ...fixture, repoId: 2 }));
  else if (kind === 'corrupt') values.set(blockKey('public', sha(4)), JSON.stringify({ ...fixture, response: { ...child, tree: [entry('../bad.ts')] } }));
  else if (kind === 'split') values.set(blockKey('public', sha(4)), JSON.stringify(splitRecord('public', sha(4))));
  else if (kind === 'cycle') values.set(blockKey('public', sha(4), false), JSON.stringify({ ...fixture, recursive: false, response: { ...child, tree: [entry('loop', 'tree', 4)] } }));
  else if (kind === 'truncated enumeration') values.set(blockKey('public', sha(4), false), JSON.stringify({ ...fixture, recursive: false, response: { ...child, truncated: true } }));
  else if (kind === 'complete recursive') values.set(blockKey('public', sha(4)), JSON.stringify(fixture));
  else if (kind === 'complete enumeration') {
    values.set(blockKey('public', sha(4), false), JSON.stringify({ ...fixture, recursive: false, response: { ...child, tree: [entry('leaf', 'tree', 5)] } }));
    values.set(blockKey('public', sha(5)), JSON.stringify({ ...fixture, treeSha: sha(5), response: { ...child, sha: sha(5) } }));
  }
  await purgePrivateData();
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual(covered ? { kind: 'split' } : { kind: 'response', response: partial });
});
it('latePartialWritesKeepStrongerBlocks', async () => {
  const scope = await readAuthScope(); const partial: TreeResponse = { ...response, truncated: true, tree: [entry('late.ts')] };
  for (const recursive of [true, false]) {
    await writeTreeBlock(context, scope, context.rootTreeSha, recursive, response);
    await writeTreeBlock(context, scope, context.rootTreeSha, recursive, partial);
    expect(await readTreeBlock(context, scope, context.rootTreeSha, recursive)).toEqual({ kind: 'response', response });
  }
  values.set(blockKey(), JSON.stringify(splitRecord('public', context.rootTreeSha)));
  await writeTreeBlock(context, scope, context.rootTreeSha, true, partial);
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'split' });
  await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
});
it('legacyEvictionLeavesV2Untouched', async () => {
  const scope = await authorize(); const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 12, anchorPath: null, anchorOffset: 0 }, search: null };
  values.set(legacyTreeKey(), JSON.stringify({ schema: 1, scope: 'public', private: false, usedAt: 1, entries: [entry('legacy.ts')] })); await writeView(context, scope, state);
  await writeSettings({ width: 320 }); await writeCommitTree(context, scope); await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  values.set(blockKey('public', sha(4)), JSON.stringify(splitRecord('public')));
  await purgePrivateData();
  expect(values.has(legacyTreeKey())).toBe(false); expect(await readView(context, scope)).toEqual(state);
  for (const key of await GM.listValues()) if (key.startsWith('ogt:data:v1:')) await GM.deleteValue(key);
  expect(await readCommitTree(context, scope)).toBe(context.rootTreeSha);
  expect(await readTreeBlock(context, scope, context.rootTreeSha, true)).toEqual({ kind: 'response', response });
  expect(await readTreeBlock(context, scope, sha(4), true)).toEqual({ kind: 'split' });
  expect((await readAuthScope()).id).toBe(scope.id); expect((await readSettings()).width).toBe(320);
});
it('upgradeCleanupKeepsViewsAndPreferences', async () => {
  const scope = await authorize();
  const state: ViewState = { browsing: { expanded: ['docs'], scrollTop: 42, anchorPath: 'docs', anchorOffset: 3 }, search: null };
  await writeView(context, scope, state); await writeView(privateContext, scope, state);
  await writeSettings({ width: 340, language: 'zh-CN' });
  await writeCommitTree(context, scope); await writeTreeBlock(context, scope, context.rootTreeSha, true, response);
  const legacy = { schema: 1, scope: 'public', private: false, usedAt: 1, entries: [entry('legacy.ts')] };
  const preserved = new Map(values);
  preserved.set('ogt:data:v1:not-json', '{');
  preserved.set(legacyTreeKey('public', 'bad-sha'), JSON.stringify(legacy));
  preserved.set(legacyTreeKey('public', sha(7)), JSON.stringify({ ...legacy, entries: [entry('../unsafe.ts')] }));
  preserved.set(legacyTreeKey('public', sha(8)), JSON.stringify({ ...legacy, scope: 'other' }));
  preserved.set('ogt:data:v1:' + JSON.stringify(['other', context.repoId, context.rootTreeSha, 'public']), JSON.stringify(legacy));
  preserved.set('unrelated', 'untouched');
  for (const [key, value] of preserved) values.set(key, value);
  values.set(legacyTreeKey(), JSON.stringify(legacy));
  values.set(legacyTreeKey(scope.id), JSON.stringify({ ...legacy, scope: scope.id, private: true }));
  await purgePrivateData();
  expect(values.has(legacyTreeKey())).toBe(false); expect(values.has(legacyTreeKey(scope.id))).toBe(false);
  for (const [key, value] of preserved) expect(values.get(key), key).toEqual(value);
  expect(await readView(context, scope)).toEqual(state); expect(await readView(privateContext, scope)).toEqual(state);
  const key = legacyTreeKey('public', sha(6)), original = JSON.stringify(legacy);
  const replacement = JSON.stringify({ ...legacy, usedAt: 2, entries: [entry('replacement.ts')] });
  values.set(key, original);
  const get = GM.getValue; let scanned = false;
  vi.spyOn(GM, 'getValue').mockImplementation(async (name, fallback) => {
    if (name === key && !scanned) { scanned = true; values.set(key, replacement); return original as never; }
    return get(name, fallback);
  });
  await purgePrivateData(); expect(values.get(key)).toBe(replacement);
});

it('missing and legacy icon preferences preserve the default appearance', async () => {
  expect(await readSettings()).toEqual({ collapsed: false, width: 280, shortcutsEnabled: true, language: 'auto', iconTheme: 'default' });
  values.set('ogt:settings:v1', { collapsed: true, width: 340, shortcutsEnabled: false, language: 'zh-CN' });
  expect(await readSettings()).toEqual({ collapsed: true, width: 340, shortcutsEnabled: false, language: 'zh-CN', iconTheme: 'default' });
});

it.each([null, 'malformed', 7, false, []])('malformed stored settings %j use safe defaults', async stored => {
  values.set('ogt:settings:v1', stored);
  expect(await readSettings()).toEqual({ collapsed: false, width: 280, shortcutsEnabled: true, language: 'auto', iconTheme: 'default' });
});

it.each([null, 'future-theme', 'Material', 7, false, {}])('invalid stored icon theme %j falls back without losing other preferences', async iconTheme => {
  values.set('ogt:settings:v1', { collapsed: true, width: 340, shortcutsEnabled: false, language: 'zh-CN', iconTheme });
  expect(await readSettings()).toEqual({ collapsed: true, width: 340, shortcutsEnabled: false, language: 'zh-CN', iconTheme: 'default' });
});

it.each(['default', 'material', 'atom'] as const)('reads the saved %s icon theme', async iconTheme => {
  values.set('ogt:settings:v1', { iconTheme });
  expect((await readSettings()).iconTheme).toBe(iconTheme);
});

it('concurrent changes to different preferences preserve all choices', async () => {
  await Promise.all([writeSettings({ shortcutsEnabled: false }), writeSettings({ width: 340 }), writeSettings({ language: 'zh-CN' }), writeSettings({ iconTheme: 'atom' })]);
  expect(await readSettings()).toEqual({ collapsed: false, shortcutsEnabled: false, width: 340, language: 'zh-CN', iconTheme: 'atom' });
});

it('batches cache budget scans by serialized size', async () => {
  const scope = await readAuthScope();
  await purgePrivateData();
  const listValues = vi.spyOn(GM, 'listValues');
  try {
    for (let i = 0; i < 40; i++) {
      const treeSha = sha(20 + i);
      await writeTreeBlock(context, scope, treeSha, true, { sha: treeSha, truncated: false, tree: [] });
    }
    expect(listValues).not.toHaveBeenCalled();

    const firstSha = sha(60);
    await writeTreeBlock(context, scope, firstSha, true, { sha: firstSha, truncated: false, tree: [entry('a'.repeat(256 * 1024))] });
    expect(listValues).not.toHaveBeenCalled();
    const secondSha = sha(61);
    await writeTreeBlock(context, scope, secondSha, true, { sha: secondSha, truncated: false, tree: [entry('b'.repeat(256 * 1024))] });
    expect(listValues).toHaveBeenCalledTimes(1);

    await purgePrivateData();
    listValues.mockClear();
    const largeSha = sha(62);
    await writeTreeBlock(context, scope, largeSha, true, { sha: largeSha, truncated: false, tree: [entry('x'.repeat(1024 * 1024))] });
    expect(listValues).toHaveBeenCalledTimes(1);
  } finally { listValues.mockRestore(); }
});
