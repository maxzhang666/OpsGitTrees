import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Minimal IndexedDB surface used by the blob store: open/upgrade, one object store, get/put.
const stores = new Map<string, Map<string, unknown>>();
function request<T>(deliver: () => T) {
  const result: { result?: T; onsuccess?: () => void; onerror?: () => void } = {};
  queueMicrotask(() => { result.result = deliver(); result.onsuccess?.(); });
  return result;
}
function installIndexedDb(): void {
  stores.clear();
  const db = {
    objectStoreNames: { contains: (name: string) => stores.has(name) },
    createObjectStore(name: string) { stores.set(name, new Map()); return {}; },
    transaction(_name: string) {
      const data = stores.get('blobs')!;
      return { onabort: undefined as (() => void) | undefined, objectStore: () => ({
        get: (key: string) => request(() => data.get(key)),
        put: (value: unknown, key: string) => request(() => { data.set(key, value); return key; }),
        delete: (key: string) => request(() => data.delete(key)),
        getAllKeys: () => request(() => [...data.keys()]),
      }) };
    },
  };
  vi.stubGlobal('indexedDB', { open: () => {
    const open: { result: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; onblocked?: () => void } = { result: db };
    queueMicrotask(() => { open.onupgradeneeded?.(); open.onsuccess?.(); });
    return open;
  } });
}
// The store caches its IndexedDB connection and GM module per module instance, so each case reloads both.
let store: typeof import('../src/blob-store'), gm: typeof import('./gm');
beforeEach(async () => { vi.resetModules(); gm = await import('./gm'); store = await import('../src/blob-store'); });
afterEach(() => { vi.unstubAllGlobals(); });

it('keeps large payloads in IndexedDB instead of the GM record', async () => {
  installIndexedDb();
  await store.writeBlob('ogt:icons:v1:material', { sha256: 'abc', text: 'theme' });
  expect(await store.readBlob('ogt:icons:v1:material')).toEqual({ sha256: 'abc', text: 'theme' });
  expect(gm.values.size).toBe(0);
  expect(await store.readBlob('missing')).toBeNull();
});

it('moves an existing GM payload out of the GM record on first read', async () => {
  installIndexedDb();
  gm.values.set('ogt:icons:v1:atom', { sha256: 'old', text: 'legacy theme' });
  expect(await store.readBlob('ogt:icons:v1:atom')).toEqual({ sha256: 'old', text: 'legacy theme' });
  expect(gm.values.has('ogt:icons:v1:atom')).toBe(false);
  expect(stores.get('blobs')!.get('ogt:icons:v1:atom')).toEqual({ sha256: 'old', text: 'legacy theme' });
});

it('falls back to GM storage when IndexedDB is unavailable', async () => {
  await store.writeBlob('ogt:icons:v1:material', { sha256: 'abc', text: 'theme' });
  expect(gm.values.get('ogt:icons:v1:material')).toEqual({ sha256: 'abc', text: 'theme' });
  expect(await store.readBlob('ogt:icons:v1:material')).toEqual({ sha256: 'abc', text: 'theme' });
  expect(await store.readBlob('missing')).toBeNull();
});
