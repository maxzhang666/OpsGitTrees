import { vi } from 'vitest';

export const stores = new Map<string, Map<string, unknown>>();

const database = {
  objectStoreNames: { contains: (name: string) => stores.has(name) },
  createObjectStore(name: string) { stores.set(name, new Map()); return {}; },
  transaction(_name: string) {
    const data = stores.get('blobs')!;
    return {
      onabort: undefined as (() => void) | undefined,
      objectStore: () => ({
        get: (key: string) => request(() => data.get(key)),
        put: (value: unknown, key: string) => request(() => { data.set(key, value); return key; }),
        delete: (key: string) => request(() => data.delete(key)),
        getAllKeys: () => request(() => [...data.keys()]),
      }),
    };
  },
};

function request<T>(deliver: () => T) {
  const result: { result?: T; onsuccess?: () => void; onerror?: () => void } = {};
  queueMicrotask(() => { result.result = deliver(); result.onsuccess?.(); });
  return result;
}

export function installIndexedDb(): void {
  stores.clear(); stores.set('blobs', new Map());
  vi.stubGlobal('indexedDB', { open: () => {
    const open: { result: unknown; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; onblocked?: () => void } = { result: database };
    queueMicrotask(() => { open.onupgradeneeded?.(); open.onsuccess?.(); });
    return open;
  } });
}
