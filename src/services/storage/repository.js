// Binds a collection adapter to ONE collection and gives every backend the same async CRUD surface.
// Adapters only have to implement load() and replaceAll(); getById/put/remove are used natively when the
// adapter has them (IndexedDB) and otherwise derived from load() + replaceAll().

export function createRepository(adapter, collection) {
  return {
    collection,
    backend: adapter.name,

    load: () => adapter.load(collection),
    replaceAll: (items) => adapter.replaceAll(collection, items),

    async getById(id) {
      if (adapter.getById) return adapter.getById(collection, id);
      const { items } = await adapter.load(collection);
      return items.find((item) => item.id === id) ?? null;
    },

    async put(item) {
      if (adapter.put) return adapter.put(collection, item);
      const { items } = await adapter.load(collection);
      const index = items.findIndex((x) => x.id === item.id);
      const next = index === -1 ? [...items, item] : items.map((x, i) => (i === index ? item : x));
      return adapter.replaceAll(collection, next);
    },

    async remove(id) {
      if (adapter.remove) return adapter.remove(collection, id);
      const { items } = await adapter.load(collection);
      return adapter.replaceAll(collection, items.filter((x) => x.id !== id));
    },

    async count() {
      const { items } = await adapter.load(collection);
      return items.length;
    },
  };
}
