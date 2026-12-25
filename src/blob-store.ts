import { GM } from '$';

// Userscript managers such as ScriptCat keep every GM value of a script in one record and
// rewrite the whole record on each write. Large, rebuildable payloads therefore live in
// IndexedDB on the page origin; GM stays the fallback when IndexedDB is unavailable, and
// existing GM values migrate on first read.

const databaseName = 'opsgittrees', storeName = 'blobs';
let opening: Promise<IDBDatabase | null> | undefined;

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  opening ||= new Promise<IDBDatabase | null>(resolve => {
    let request: IDBOpenDBRequest;
    try { request = indexedDB.open(databaseName, 1); }
    catch { resolve(null); return; }
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return opening;
}

function transact<T>(db: IDBDatabase, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  const transaction = db.transaction(storeName, mode);
  const request = operation(transaction.objectStore(storeName));
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  transaction.onabort = () => reject(transaction.error);
  return promise;
}

export async function readBlob<T>(key: string): Promise<T | null> {
  const db = await open();
  if (!db) return (await GM.getValue<T | null>(key, null)) ?? null;
  const stored = await transact<T | undefined>(db, 'readonly', store => store.get(key));
  if (stored !== undefined) return stored;
  const legacy = await GM.getValue<T | null>(key, null);
  if (legacy === null || legacy === undefined) return null;
  await transact(db, 'readwrite', store => store.put(legacy, key));
  await GM.deleteValue(key);
  return legacy;
}

export async function writeBlob(key: string, value: unknown): Promise<void> {
  const db = await open();
  if (!db) { await GM.setValue(key, value); return; }
  await transact(db, 'readwrite', store => store.put(value, key));
}

export async function deleteBlob(key: string): Promise<void> {
  const db = await open();
  if (db) await transact(db, 'readwrite', store => store.delete(key));
  await GM.deleteValue(key);
}

export async function listBlobKeys(): Promise<string[]> {
  const db = await open();
  if (!db) return [];
  const keys = await transact<IDBValidKey[]>(db, 'readonly', store => store.getAllKeys());
  return keys.filter((key): key is string => typeof key === 'string');
}
