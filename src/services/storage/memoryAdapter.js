// In-memory collection adapter. Same contract as the LocalStorage and IndexedDB adapters.
// Used by tests, and usable as a last-resort session-only backend.

export function createMemoryAdapter() {
  const store = new Map(); // collection -> array of items (order preserved)

  return {
    name: "memory",

    async load(collection) {
      return store.has(collection)
        ? { items: structuredClone(store.get(collection)), exists: true }
        : { items: [], exists: false };
    },

    async replaceAll(collection, items) {
      store.set(collection, structuredClone(items));
      return { persisted: true };
    },
  };
}
