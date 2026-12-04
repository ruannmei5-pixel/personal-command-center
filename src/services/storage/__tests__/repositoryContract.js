import { createRepository } from "../repository.js";

// The behaviour EVERY collection adapter must have. `a` supplies equal / deepEqual / ok, so the same suite runs
// under node:test (memory and LocalStorage adapters) and inside a real browser (IndexedDB adapter).
export async function runRepositoryContract(makeAdapter, a) {
  const adapter = await makeAdapter();
  const tasks = createRepository(adapter, "tasks");
  const notes = createRepository(adapter, "notes");

  // never stored is different from empty
  a.deepEqual(await tasks.load(), { items: [], exists: false });

  // replaceAll then load keeps the exact order and content
  const items = [
    { id: "c", title: "C" },
    { id: "a", title: "A" },
    { id: "b", title: "B", extra: { nested: true } },
  ];
  const saved = await tasks.replaceAll(items);
  a.equal(saved.persisted, true);
  const loaded = await tasks.load();
  a.equal(loaded.exists, true);
  a.deepEqual(loaded.items.map((x) => x.id), ["c", "a", "b"]);
  a.deepEqual(loaded.items, items);

  // loaded data is a copy: mutating it must not change what is stored
  loaded.items[0].title = "MUTATED";
  a.equal((await tasks.load()).items[0].title, "C");

  // replaceAll replaces, it does not merge
  await tasks.replaceAll([{ id: "x", title: "X" }]);
  a.deepEqual((await tasks.load()).items.map((x) => x.id), ["x"]);

  // an empty list that was stored is "exists", so defaults are never re-seeded over it
  await tasks.replaceAll([]);
  a.deepEqual(await tasks.load(), { items: [], exists: true });

  // collections are isolated
  a.deepEqual(await notes.load(), { items: [], exists: false });

  // single-record operations
  await tasks.replaceAll([{ id: "1", title: "one" }, { id: "2", title: "two" }]);
  a.equal(await tasks.count(), 2);
  a.deepEqual(await tasks.getById("2"), { id: "2", title: "two" });
  a.equal(await tasks.getById("missing"), null);
  await tasks.put({ id: "2", title: "TWO" }); // update keeps its position
  await tasks.put({ id: "3", title: "three" }); // insert goes last
  a.deepEqual((await tasks.load()).items.map((x) => `${x.id}:${x.title}`), ["1:one", "2:TWO", "3:three"]);
  await tasks.remove("1");
  await tasks.remove("does-not-exist"); // removing a missing id is not an error
  a.deepEqual((await tasks.load()).items.map((x) => x.id), ["2", "3"]);
  a.equal(await tasks.count(), 2);

  await adapter.close?.();
}
