import test from "node:test";
import assert from "node:assert/strict";
import { makeStorage, rawSnapshot, sampleEvent, sampleNote, sampleTask, seed } from "./helpers.js";
import { createLocalCollectionAdapter } from "../localCollectionAdapter.js";
import { createMemoryAdapter } from "../memoryAdapter.js";
import { migrateLocalToIndexedDb, isBackendMigrationCompleted, QUARANTINE_KEY } from "../migrations/backendMigration.js";
import { initDataLayer, setBackendPreference, getBackendPreference } from "../dataLayer.js";
import { runSchemaMigrations } from "../migrations/schemaMigrations.js";

const now = () => "2026-12-04T00:00:00.000Z";
const KEYS = ["cc-tasks", "cc-notes", "cc-events", "cc-settings", "cc-theme"];

function setup(entries = {}) {
  const ctx = makeStorage();
  seed(ctx.storage, {
    "cc-tasks": [sampleTask(1), sampleTask(2)],
    "cc-notes": [sampleNote(1)],
    "cc-events": [sampleEvent(1)],
    "cc-settings": { displayName: "Ruan" },
    "cc-theme": "dark",
    ...entries,
  });
  runSchemaMigrations({ storage: ctx.storage, now });
  const source = createLocalCollectionAdapter({ storage: ctx.storage });
  const target = createMemoryAdapter();
  const run = (extra = {}) => migrateLocalToIndexedDb({ source, target, storage: ctx.storage, now, ...extra });
  return { ...ctx, source, target, run };
}

const ids = async (adapter, c) => (await adapter.load(c)).items.map((x) => x.id);

test("copies every collection in order, records the result, and leaves the source and preferences untouched", async () => {
  const { storage, target, run } = setup();
  const before = rawSnapshot(storage, KEYS);

  const result = await run();

  assert.equal(result.ok, true);
  assert.equal(result.status, "completed");
  assert.deepEqual(await ids(target, "tasks"), ["t1", "t2"]);
  assert.deepEqual(await ids(target, "notes"), ["n1"]);
  assert.deepEqual(await ids(target, "events"), ["e1"]);
  assert.deepEqual(result.report.collections.tasks, { read: 2, migrated: 2, alreadyInTarget: 0, invalid: 0, duplicates: 0 });
  assert.deepEqual(rawSnapshot(storage, KEYS), before, "the source is never modified");
  assert.equal(isBackendMigrationCompleted(storage), true);
  assert.equal(storage.read("cc-meta", null).storage.migration.snapshot, "cc-backup-pre-indexeddb");
});

test("a recoverable snapshot is saved before anything is copied", async () => {
  const { storage, run } = setup();
  const before = rawSnapshot(storage, KEYS);
  await run();
  const snap = storage.read("cc-backup-pre-indexeddb", null);
  for (const key of KEYS) assert.equal(snap.data[key], before[key]);
});

test("running it again never duplicates anything", async () => {
  const { target, run } = setup();
  await run();
  const second = await run();
  assert.equal(second.ok, true);
  assert.deepEqual(second.report.collections.tasks, { read: 2, migrated: 0, alreadyInTarget: 2, invalid: 0, duplicates: 0 });
  assert.deepEqual(await ids(target, "tasks"), ["t1", "t2"]);
  assert.deepEqual(await ids(target, "notes"), ["n1"]);
});

test("the target wins: edits and additions made after the copy survive a re-run", async () => {
  const { target, run } = setup();
  await run();
  const { items } = await target.load("tasks");
  await target.replaceAll("tasks", [{ ...items[0], title: "EDITED" }, items[1], sampleTask(3, { title: "target only" })]);

  await run();

  const after = (await target.load("tasks")).items;
  assert.deepEqual(after.map((x) => x.id), ["t1", "t2", "t3"]);
  assert.equal(after[0].title, "EDITED");
});

test("only items missing from the target are appended", async () => {
  const { storage, target, run } = setup();
  await run();
  storage.write("cc-tasks", [sampleTask(1), sampleTask(2), sampleTask(5)]); // new item appears in the source
  const result = await run();
  assert.equal(result.report.collections.tasks.migrated, 1);
  assert.deepEqual(await ids(target, "tasks"), ["t1", "t2", "t5"]);
});

test("invalid items and repeated ids are not copied but are kept in quarantine", async () => {
  const bad = { id: "bad", title: "Bad", done: false, priority: "Urgent", deadline: "" };
  const { storage, target, run } = setup({
    "cc-tasks": [sampleTask(1), bad, sampleTask(1, { title: "same id again" }), "not even an object"],
  });

  const result = await run();

  assert.equal(result.ok, true);
  assert.deepEqual(await ids(target, "tasks"), ["t1"]);
  assert.deepEqual(result.report.collections.tasks, { read: 4, migrated: 1, alreadyInTarget: 0, invalid: 2, duplicates: 1 });
  const quarantine = storage.read(QUARANTINE_KEY, []);
  assert.deepEqual(quarantine.map((q) => q.reason).sort(), ["duplicate-id", "invalid", "invalid"]);
  assert.deepEqual(quarantine.find((q) => q.item?.id === "bad").item, bad);
  assert.equal(storage.read("cc-tasks", []).length, 4, "the source still holds every original item");
});

test("extra fields on valid items are preserved, not stripped", async () => {
  const { target, run } = setup({ "cc-tasks": [sampleTask(1, { createdAt: "2026-01-01", tags: ["a"] })] });
  await run();
  assert.deepEqual((await target.load("tasks")).items[0].tags, ["a"]);
});

test("a stored empty list is copied as 'exists', so defaults are not re-seeded", async () => {
  const { target, run } = setup({ "cc-tasks": [] });
  await run();
  assert.deepEqual(await target.load("tasks"), { items: [], exists: true });
});

test("collections that were never stored are left alone, so the app can seed its own defaults", async () => {
  const ctx = makeStorage();
  seed(ctx.storage, { "cc-notes": [sampleNote(1)] });
  const source = createLocalCollectionAdapter({ storage: ctx.storage });
  const target = createMemoryAdapter();
  await migrateLocalToIndexedDb({ source, target, storage: ctx.storage, now });
  assert.deepEqual(await target.load("tasks"), { items: [], exists: false });
  assert.deepEqual(await ids(target, "notes"), ["n1"]);
});

test("with no data at all it completes without creating a snapshot", async () => {
  const ctx = makeStorage();
  const source = createLocalCollectionAdapter({ storage: ctx.storage });
  const target = createMemoryAdapter();
  const result = await migrateLocalToIndexedDb({ source, target, storage: ctx.storage, now });
  assert.equal(result.status, "nothing-to-migrate");
  assert.equal(result.ok, true);
  assert.equal(ctx.storage.raw("cc-backup-pre-indexeddb"), null);
  assert.equal(isBackendMigrationCompleted(ctx.storage), true);
});

test("a corrupted source collection is skipped (a copy is kept) and does not crash the migration", async () => {
  const { fake, target, run } = setup();
  fake.setItem("cc-notes", "{broken json");
  const result = await run();
  assert.equal(result.ok, true);
  assert.deepEqual(await target.load("notes"), { items: [], exists: false });
  assert.equal(fake.getItem("cc-corrupt-cc-notes"), "{broken json");
  assert.deepEqual(await ids(target, "tasks"), ["t1", "t2"]);
});

test("if the snapshot cannot be saved, nothing is copied and it is not marked completed", async () => {
  const { fake, setLimit, target, run, storage } = setup();
  const used = Object.keys(fake).reduce((n, k) => n + k.length + fake[k].length, 0);
  setLimit(used + 10);
  const result = await run();
  assert.equal(result.ok, false);
  assert.equal(result.error, "snapshot-not-persisted");
  assert.deepEqual(await target.load("tasks"), { items: [], exists: false });
  assert.equal(isBackendMigrationCompleted(storage), false);
});

test("a target that silently loses data is caught by the read-back check", async () => {
  const { target, run, storage } = setup();
  const original = target.replaceAll.bind(target);
  target.replaceAll = (c, items) => original(c, items.slice(0, -1)); // drops the last item
  const result = await run();
  assert.equal(result.ok, false);
  assert.match(result.error, /^verification-failed:tasks:1-missing/);
  assert.equal(isBackendMigrationCompleted(storage), false);
});

test("a failure part-way is safe to retry: no duplicates, and it completes on the second run", async () => {
  const { target, run, storage } = setup();
  const original = target.replaceAll.bind(target);
  let failNotesOnce = true;
  target.replaceAll = async (c, items) => {
    if (c === "notes" && failNotesOnce) {
      failNotesOnce = false;
      throw new Error("disk error");
    }
    return original(c, items);
  };

  const first = await run();
  assert.equal(first.ok, false);
  assert.equal(first.error, "disk error");
  assert.equal(isBackendMigrationCompleted(storage), false);
  assert.deepEqual(await ids(target, "tasks"), ["t1", "t2"]); // tasks were already copied

  const second = await run();
  assert.equal(second.ok, true);
  assert.deepEqual(await ids(target, "tasks"), ["t1", "t2"]);
  assert.deepEqual(await ids(target, "notes"), ["n1"]);
  assert.equal(isBackendMigrationCompleted(storage), true);
});

// ---- data layer: which backend is used ----

test("the data layer defaults to LocalStorage", async () => {
  const { storage } = setup();
  const result = await initDataLayer({ storage });
  assert.equal(result.backend, "local");
  assert.equal(result.fallbackReason, null);
  assert.equal(result.layer.repositories.tasks.backend, "local");
});

test("IndexedDB cannot be selected before the copy has completed", async () => {
  const { storage, run } = setup();
  assert.throws(() => setBackendPreference("indexeddb", storage), /before the LocalStorage migration/);
  assert.equal(getBackendPreference(storage), "local");
  await run();
  setBackendPreference("indexeddb", storage);
  assert.equal(getBackendPreference(storage), "indexeddb");
  assert.throws(() => setBackendPreference("remote", storage), /Unknown backend/);
});

test("if the preference says IndexedDB but the copy never completed, it falls back to LocalStorage", async () => {
  const { storage } = setup();
  storage.write("cc-meta", { ...storage.read("cc-meta", {}), storage: { backend: "indexeddb" } });
  const result = await initDataLayer({ storage });
  assert.equal(result.backend, "local");
  assert.equal(result.fallbackReason, "migration-not-completed");
});

test("if IndexedDB is selected but unavailable, it falls back to LocalStorage and says why", async () => {
  const { storage, run } = setup();
  await run();
  setBackendPreference("indexeddb", storage);
  const unavailable = await initDataLayer({ storage, indexedDB: undefined });
  assert.equal(unavailable.backend, "local");
  assert.equal(unavailable.fallbackReason, "indexeddb-unavailable");
  const throwing = await initDataLayer({ storage, indexedDB: { open() { throw new Error("denied"); } } });
  assert.equal(throwing.fallbackReason, "indexeddb-unavailable");
  assert.equal(throwing.layer.repositories.tasks.backend, "local");
  // and the LocalStorage data is still readable through the fallback
  assert.deepEqual((await throwing.layer.repositories.tasks.load()).items.map((x) => x.id), ["t1", "t2"]);
});
