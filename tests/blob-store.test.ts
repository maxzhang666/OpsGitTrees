import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type * as BlobStore from '../src/blob-store';
import { stores } from './indexed-db';

// The production blob store requires IndexedDB and never falls back to GM storage.
let store: typeof BlobStore, gm: typeof import('./gm');
// Dynamic import is intentional: each case exercises a fresh module-level IndexedDB connection.
beforeEach(async () => { vi.resetModules(); gm = await import('./gm'); store = await import('../src/blob-store'); });
afterEach(() => { vi.unstubAllGlobals(); });

it('keeps large payloads in IndexedDB instead of the GM record', async () => {
  await store.writeBlob('ogt:icons:v1:material', { sha256: 'abc', text: 'theme' });
  expect(await store.readBlob('ogt:icons:v1:material')).toEqual({ sha256: 'abc', text: 'theme' });
  expect(gm.values.size).toBe(0);
  expect(stores.get('blobs')!.get('ogt:icons:v1:material')).toEqual({ sha256: 'abc', text: 'theme' });
  expect(await store.readBlob('missing')).toBeNull();
});

it('does not migrate an existing GM payload into IndexedDB', async () => {
  gm.values.set('ogt:icons:v1:atom', { sha256: 'old', text: 'legacy theme' });
  expect(await store.readBlob('ogt:icons:v1:atom')).toBeNull();
  expect(gm.values.get('ogt:icons:v1:atom')).toEqual({ sha256: 'old', text: 'legacy theme' });
  expect(stores.get('blobs')!.has('ogt:icons:v1:atom')).toBe(false);
});

it('requires IndexedDB instead of falling back to GM storage', async () => {
  vi.stubGlobal('indexedDB', undefined);
  await expect(store.writeBlob('ogt:icons:v1:material', { sha256: 'abc', text: 'theme' })).rejects.toThrow('IndexedDB is unavailable');
  expect(gm.values.has('ogt:icons:v1:material')).toBe(false);
});
