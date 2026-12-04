import test from "node:test";
import assert from "node:assert/strict";
import { makeStorage, seed } from "./helpers.js";
import { runRepositoryContract } from "./repositoryContract.js";
import { createLocalCollectionAdapter } from "../localCollectionAdapter.js";
import { createMemoryAdapter } from "../memoryAdapter.js";
import { createIndexedDbAdapter } from "../indexedDbAdapter.js";
import { createRepository } from "../repository.js";

test("storageService round-trips JSON and returns the fallback for missing keys", () => {
  const { storage } = makeStorage();
  assert.equal(storage.read("cc-x", "fallback"), "fallback");
  storage.write("cc-x", { a: [1, 2] });
  assert.deepEqual(storage.read("cc-x", null), { a: [1, 2] });
});

test("storageService keeps a copy of corrupted JSON before the app can overwrite it", () => {
  const { fake, storage } = makeStorage();
  fake.setItem("cc-tasks", "{not json");
  assert.equal(storage.read("cc-tasks", "fallback"), "fallback");
  assert.equal(fake.getItem("cc-corrupt-cc-tasks"), "{not json");
  // the first corrupted copy wins, a second one never replaces it
  fake.setItem("cc-tasks", "{second");
  storage.read("cc-tasks", null);
  assert.equal(fake.getItem("cc-corrupt-cc-tasks"), "{not json");
});

test("localStorage adapter reports a full quota instead of throwing, and keeps working in memory", () => {
  const { adapter, setLimit } = makeStorage();
  assert.deepEqual(adapter.set("cc-a", "1"), { ok: true, persisted: true });
  setLimit(5);
  assert.deepEqual(adapter.set("cc-b", "this is too long"), { ok: true, persisted: false });
  assert.equal(adapter.get("cc-b"), "this is too long"); // still readable this session
  assert.equal(adapter.isAvailable(), false);
});

test("localStorage adapter lists only cc- keys", () => {
  const { fake, adapter } = makeStorage();
  fake.setItem("cc-a", "1");
  fake.setItem("other", "2");
  assert.deepEqual(adapter.keys(), ["cc-a"]);
});

test("memory adapter satisfies the repository contract", async () => {
  await runRepositoryContract(() => createMemoryAdapter(), assert);
});

test("LocalStorage collection adapter satisfies the repository contract", async () => {
  await runRepositoryContract(() => createLocalCollectionAdapter({ storage: makeStorage().storage }), assert);
});

test("LocalStorage collection adapter reads and writes the legacy keys unchanged", async () => {
  const { fake, storage } = makeStorage();
  fake.setItem("cc-tasks", JSON.stringify([{ id: "1", title: "old data" }]));
  const repo = createRepository(createLocalCollectionAdapter({ storage }), "tasks");
  assert.deepEqual((await repo.load()).items, [{ id: "1", title: "old data" }]);
  await repo.replaceAll([{ id: "2", title: "new" }]);
  assert.deepEqual(JSON.parse(fake.getItem("cc-tasks")), [{ id: "2", title: "new" }]);
});

test("LocalStorage collection adapter treats corrupted or non-list data as 'never stored' and keeps a copy", async () => {
  const { fake, storage } = makeStorage();
  const adapter = createLocalCollectionAdapter({ storage });
  fake.setItem("cc-tasks", "{broken");
  assert.deepEqual(await adapter.load("tasks"), { items: [], exists: false });
  assert.equal(fake.getItem("cc-corrupt-cc-tasks"), "{broken");

  fake.setItem("cc-notes", '{"not":"a list"}');
  assert.deepEqual(await adapter.load("notes"), { items: [], exists: false });
  assert.equal(fake.getItem("cc-corrupt-cc-notes"), '{"not":"a list"}');
});

test("LocalStorage collection adapter reports persisted:false when the browser refuses the write", async () => {
  const { storage, setLimit } = makeStorage();
  const adapter = createLocalCollectionAdapter({ storage });
  setLimit(10);
  const result = await adapter.replaceAll("tasks", [{ id: "1", title: "x".repeat(50) }]);
  assert.equal(result.persisted, false);
});

test("LocalStorage collection adapter rejects an unknown collection", async () => {
  const adapter = createLocalCollectionAdapter({ storage: makeStorage().storage });
  await assert.rejects(() => adapter.load("nope"), /Unknown collection/);
});

test("IndexedDB adapter validates input before touching the database", async () => {
  const adapter = createIndexedDbAdapter({ indexedDB: undefined });
  await assert.rejects(() => adapter.load("nope"), /Unknown collection/);
  await assert.rejects(() => adapter.replaceAll("tasks", "not an array"), /expects an array/);
  await assert.rejects(() => adapter.replaceAll("tasks", [{ title: "no id" }]), /non-empty string id/);
  await assert.rejects(() => adapter.put("tasks", { id: "" }), /non-empty string id/);
});

test("IndexedDB adapter fails cleanly (and can retry) when IndexedDB is unavailable", async () => {
  const adapter = createIndexedDbAdapter({ indexedDB: undefined });
  await assert.rejects(() => adapter.open(), /not available/);
  await assert.rejects(() => adapter.open(), /not available/); // not stuck on a cached failure
});

test("IndexedDB adapter surfaces an open() that throws", async () => {
  const adapter = createIndexedDbAdapter({ indexedDB: { open() { throw new Error("SecurityError"); } } });
  await assert.rejects(() => adapter.load("tasks"), /SecurityError/);
});

test("seed helper writes JSON through the service", () => {
  const { storage } = makeStorage();
  seed(storage, { "cc-a": [1] });
  assert.deepEqual(storage.read("cc-a", null), [1]);
});
