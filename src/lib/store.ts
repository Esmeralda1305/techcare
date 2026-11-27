import type { Diagnosis } from './types.ts';

export interface DiagnosisStore {
  all(): Promise<Diagnosis[]>;
  get(id: string): Promise<Diagnosis | undefined>;
  put(item: Diagnosis): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Almacén en memoria, usado en las pruebas unitarias. */
export function memoryStore(initial: Diagnosis[] = []): DiagnosisStore {
  const map = new Map(initial.map((d) => [d.id, structuredClone(d)]));
  return {
    async all() { return [...map.values()].map((d) => structuredClone(d)); },
    async get(id) { const d = map.get(id); return d && structuredClone(d); },
    async put(d) { map.set(d.id, structuredClone(d)); },
    async remove(id) { map.delete(id); },
  };
}

/** Almacenamiento local persistente con IndexedDB. */
export function indexedDbStore(dbName = 'techcare'): DiagnosisStore {
  let opening: Promise<IDBDatabase> | null = null;
  const open = () =>
    (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('diagnoses', { keyPath: 'id' });
      req.onsuccess = () => {
        req.result.onversionchange = () => { req.result.close(); opening = null; };
        resolve(req.result);
      };
      req.onerror = () => { opening = null; reject(req.error); };
    }));

  async function run<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction('diagnoses', mode);
      const req = action(tx.objectStore('diagnoses'));
      // Se resuelve cuando la transacción se confirma, no antes.
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }

  return {
    all: () => run('readonly', (s) => s.getAll() as IDBRequest<Diagnosis[]>),
    get: (id) => run('readonly', (s) => s.get(id) as IDBRequest<Diagnosis | undefined>),
    put: async (d) => { await run('readwrite', (s) => s.put(d)); },
    remove: async (id) => { await run('readwrite', (s) => s.delete(id)); },
  };
}
