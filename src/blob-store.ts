// Userscript managers such as ScriptCat keep every GM value of a script in one record and
// rewrite the whole record on each write. Large, rebuildable payloads therefore live only
// in IndexedDB on the page origin. Credentials, settings and reading positions use GM
// separately; cache blobs never fall back to or migrate through GM storage.

const databaseName = 'opsgittrees', storeName = 'blobs';
let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB is unavailable'));
  if (!opening) {
    const deferred = Promise.withResolvers<IDBDatabase>();
    opening = deferred.promise;
    let request: IDBOpenDBRequest;
    try { request = indexedDB.open(databaseName, 1); }
    catch (error) { deferred.reject(error); return opening; }
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName); };
    request.onsuccess = () => deferred.resolve(request.result);
    request.onerror = () => deferred.reject(request.error || new Error('IndexedDB could not be opened'));
    request.onblocked = () => deferred.reject(new Error('IndexedDB opening was blocked'));
  }
  return opening;
}

function transact<T>(db: IDBDatabase, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  try {
    const transaction = db.transaction(storeName, mode);
    const request = operation(transaction.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.onabort = () => reject(transaction.error);
  } catch (error) { reject(error); }
  return promise;
}

export async function readBlob<T>(key: string): Promise<T | null> {
  const db = await open();
  const stored = await transact<T | undefined>(db, 'readonly', store => store.get(key));
  return stored === undefined ? null : stored;
}

export async function writeBlob(key: string, value: unknown): Promise<void> {
  const db = await open();
  await transact(db, 'readwrite', store => store.put(value, key));
}

export async function deleteBlob(key: string): Promise<void> {
  const db = await open();
  await transact(db, 'readwrite', store => store.delete(key));
}

export async function listBlobKeys(): Promise<string[]> {
  const db = await open();
  const keys = await transact<IDBValidKey[]>(db, 'readonly', store => store.getAllKeys());
  return keys.filter((key): key is string => typeof key === 'string');
}
