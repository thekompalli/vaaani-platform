import type { StateStorage } from "zustand/middleware";

const DB_NAME = "vaani-v2";
const STORE_NAME = "kv";
const DB_VERSION = 1;

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function fallbackStorage(): StateStorage {
  const ls = safeLocalStorage();
  return {
    getItem: async (name) => ls?.getItem(name) ?? null,
    setItem: async (name, value) => {
      ls?.setItem(name, value);
    },
    removeItem: async (name) => {
      ls?.removeItem(name);
    },
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB not available"));
  }

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

async function withStore<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idbStorage: StateStorage = (() => {
  const fallback = fallbackStorage();

  return {
    getItem: async (name) => {
      try {
        const value = await withStore<string | undefined>("readonly", (s) => s.get(name) as IDBRequest<string | undefined>);
        return value ?? null;
      } catch {
        return fallback.getItem(name);
      }
    },
    setItem: async (name, value) => {
      try {
        await withStore("readwrite", (s) => s.put(value, name));
      } catch {
        await fallback.setItem(name, value);
      }
    },
    removeItem: async (name) => {
      try {
        await withStore("readwrite", (s) => s.delete(name));
      } catch {
        await fallback.removeItem(name);
      }
    },
  };
})();

