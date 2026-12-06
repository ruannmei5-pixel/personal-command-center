import { COLLECTION_NAMES } from "./collections.js";

// IndexedDB collection adapter (no third-party dependency).
//
// Layout: one object store per collection (keyPath "id") holding the records exactly as the app uses them,
// plus a "__meta" store with, per collection, the id ORDER (IndexedDB returns records sorted by key, but the
// app's lists have a meaningful order) and an "initialized" flag (so "never stored" differs from "empty").
//
// The indexedDB factory is injectable, so the adapter can be tested with a fake or a real browser.
// It is NOT used by the app unless the storage backend preference is switched to "indexeddb"
// (see dataLayer.js); LocalStorage stays the default in this phase.

export const META_STORE = "__meta";
const orderKey = (c) => `order:${c}`;
const initKey = (c) => `initialized:${c}`;

export function createIndexedDbAdapter({
  indexedDB = globalThis.indexedDB,
  name = "command-center",
  version = 5,
  collections = COLLECTION_NAMES,
} = {}) {
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    if (!indexedDB) return Promise.reject(new Error("IndexedDB is not available"));

    dbPromise = new Promise((resolve, reject) => {
      let request;
      try {
        request = indexedDB.open(name, version);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const c of collections) {
          if (!db.objectStoreNames.contains(c)) db.createObjectStore(c, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "key" });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close(); // let another tab upgrade; the next call reopens
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
      request.onblocked = () => reject(new Error("IndexedDB open is blocked by another tab"));
    });
    dbPromise.catch(() => {
      dbPromise = null; // allow a later retry
    });
    return dbPromise;
  }

  function assertCollection(c) {
    if (!collections.includes(c)) throw new Error(`Unknown collection: ${c}`);
  }

  // Runs `work(tx)` in one transaction; resolves when the transaction has COMMITTED.
  function inTransaction(db, stores, mode, work) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
      try {
        work(tx);
      } catch (error) {
        try {
          tx.abort();
        } catch {
          /* already finished */
        }
        reject(error);
      }
    });
  }

  function orderItems(records, order) {
    const byId = new Map(records.map((r) => [r.id, r]));
    const out = [];
    for (const id of order ?? []) {
      if (byId.has(id)) {
        out.push(byId.get(id));
        byId.delete(id);
      }
    }
    for (const r of byId.values()) out.push(r); // records missing from the order list go last
    return out;
  }

  return {
    name: "indexeddb",
    open,

    async load(collection) {
      assertCollection(collection);
      const db = await open();
      let records = [];
      let order;
      let initialized;
      await inTransaction(db, [collection, META_STORE], "readonly", (tx) => {
        const all = tx.objectStore(collection).getAll();
        all.onsuccess = () => (records = all.result);
        const ord = tx.objectStore(META_STORE).get(orderKey(collection));
        ord.onsuccess = () => (order = ord.result?.value);
        const init = tx.objectStore(META_STORE).get(initKey(collection));
        init.onsuccess = () => (initialized = init.result?.value === true);
      });
      return { items: orderItems(records, order), exists: initialized === true || records.length > 0 };
    },

    // Replaces the whole collection atomically (all or nothing). Repeated ids collapse to one record
    // (the last value, at the first position); the number collapsed is reported as `duplicates`.
    async replaceAll(collection, items) {
      assertCollection(collection);
      if (!Array.isArray(items)) throw new TypeError("replaceAll expects an array");
      const byId = new Map();
      for (const item of items) {
        if (item === null || typeof item !== "object" || typeof item.id !== "string" || item.id === "") {
          throw new TypeError("Every record needs a non-empty string id");
        }
        byId.set(item.id, item);
      }
      const db = await open();
      await inTransaction(db, [collection, META_STORE], "readwrite", (tx) => {
        const store = tx.objectStore(collection);
        store.clear();
        for (const record of byId.values()) store.put(record);
        const meta = tx.objectStore(META_STORE);
        meta.put({ key: orderKey(collection), value: [...byId.keys()] });
        meta.put({ key: initKey(collection), value: true });
      });
      return { persisted: true, duplicates: items.length - byId.size };
    },

    async getById(collection, id) {
      assertCollection(collection);
      const db = await open();
      let found = null;
      await inTransaction(db, [collection], "readonly", (tx) => {
        const req = tx.objectStore(collection).get(id);
        req.onsuccess = () => (found = req.result ?? null);
      });
      return found;
    },

    // Inserts or updates one record. A new record is appended to the end of the order.
    async put(collection, item) {
      assertCollection(collection);
      if (item === null || typeof item !== "object" || typeof item.id !== "string" || item.id === "") {
        throw new TypeError("A record needs a non-empty string id");
      }
      const db = await open();
      await inTransaction(db, [collection, META_STORE], "readwrite", (tx) => {
        tx.objectStore(collection).put(item);
        const meta = tx.objectStore(META_STORE);
        const ord = meta.get(orderKey(collection));
        ord.onsuccess = () => {
          const order = ord.result?.value ?? [];
          if (!order.includes(item.id)) order.push(item.id);
          meta.put({ key: orderKey(collection), value: order });
          meta.put({ key: initKey(collection), value: true });
        };
      });
      return { persisted: true };
    },

    async remove(collection, id) {
      assertCollection(collection);
      const db = await open();
      await inTransaction(db, [collection, META_STORE], "readwrite", (tx) => {
        tx.objectStore(collection).delete(id);
        const meta = tx.objectStore(META_STORE);
        const ord = meta.get(orderKey(collection));
        ord.onsuccess = () => {
          const order = (ord.result?.value ?? []).filter((x) => x !== id);
          meta.put({ key: orderKey(collection), value: order });
        };
      });
      return { persisted: true };
    },

    async close() {
      if (!dbPromise) return;
      const db = await dbPromise.catch(() => null);
      db?.close();
      dbPromise = null;
    },
  };
}
