import { COLLECTIONS } from "./collections.js";
import { storageService } from "./storageService.js";

// Collection adapter over the existing LocalStorage keys (cc-tasks, cc-notes, cc-events).
// This is the default backend. It exposes an ASYNC contract on top of a synchronous store,
// so the rest of the app is already written for the IndexedDB / remote future.
//
//   load(collection)              -> { items, exists }   exists=false means "never stored"
//   replaceAll(collection, items) -> { persisted }       persisted=false means "kept in memory only"

export function createLocalCollectionAdapter({ storage = storageService, collections = COLLECTIONS } = {}) {
  function keyOf(collection) {
    const def = collections[collection];
    if (!def) throw new Error(`Unknown collection: ${collection}`);
    return def.legacyKey;
  }

  return {
    name: "local",

    async load(collection) {
      const key = keyOf(collection);
      const raw = storage.raw(key);
      if (raw === null) return { items: [], exists: false };

      const value = storage.read(key, null); // corrupted JSON: storage keeps a copy and returns null
      if (value === null) return { items: [], exists: false };
      if (!Array.isArray(value)) {
        storage.preserveCorrupt(key, raw); // valid JSON but not a list: keep the text, then start clean
        return { items: [], exists: false };
      }
      return { items: value, exists: true };
    },

    async replaceAll(collection, items) {
      const result = storage.write(keyOf(collection), items);
      return { persisted: result?.persisted !== false };
    },
  };
}
