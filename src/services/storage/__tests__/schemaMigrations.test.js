import test from "node:test";
import assert from "node:assert/strict";
import { makeStorage, rawSnapshot, sampleEvent, sampleNote, sampleTask, seed } from "./helpers.js";
import { runSchemaMigrations, SCHEMA_VERSION } from "../migrations/schemaMigrations.js";
import { createSnapshot, listSnapshots, restoreSnapshot } from "../migrations/snapshots.js";

const now = () => "2026-12-04T00:00:00.000Z";
const USER_KEYS = ["cc-tasks", "cc-notes", "cc-events", "cc-settings", "cc-theme"];

function legacyInstall(version = 1) {
  const ctx = makeStorage();
  seed(ctx.storage, {
    "cc-tasks": [sampleTask(1), sampleTask(2, { done: true })],
    "cc-notes": [sampleNote(1)],
    "cc-events": [sampleEvent(1)],
    "cc-settings": { displayName: "Ruan", accent: "teal", zoom: 110 },
    "cc-theme": "dark",
  });
  if (version) ctx.storage.write("cc-meta", { schemaVersion: version });
  return ctx;
}

test("a brand new install is initialised at the current version with no snapshot", () => {
  const { storage } = makeStorage();
  const result = runSchemaMigrations({ storage, now });
  assert.equal(result.status, "initialized");
  const meta = storage.read("cc-meta", null);
  assert.equal(meta.schemaVersion, SCHEMA_VERSION);
  assert.equal(meta.storage.backend, "local");
  assert.deepEqual(listSnapshots(storage), []);
});

test("v1 data migrates to v2: data untouched, metadata added, snapshot kept", () => {
  const { storage } = legacyInstall(1);
  const before = rawSnapshot(storage, USER_KEYS);

  const result = runSchemaMigrations({ storage, now });

  assert.equal(result.status, "migrated");
  assert.equal(result.from, 1);
  assert.equal(result.to, 2);
  assert.deepEqual(rawSnapshot(storage, USER_KEYS), before, "user data must be byte-for-byte unchanged");

  const meta = storage.read("cc-meta", null);
  assert.equal(meta.schemaVersion, 2);
  assert.equal(meta.storage.backend, "local");
  assert.deepEqual(meta.history, [{ from: 1, to: 2, at: now() }]);

  const snap = storage.read("cc-backup-v1", null);
  assert.equal(snap.kind, "snapshot");
  for (const key of USER_KEYS) assert.equal(snap.data[key], before[key]);
  assert.equal(snap.data["cc-meta"], JSON.stringify({ schemaVersion: 1 }), "snapshot holds the PRE-migration meta");
});

test("data from before cc-meta existed is treated as v1", () => {
  const { storage } = legacyInstall(null);
  const result = runSchemaMigrations({ storage, now });
  assert.equal(result.status, "migrated");
  assert.equal(result.from, 1);
  assert.equal(storage.read("cc-meta", null).schemaVersion, 2);
});

test("running the migration again does nothing", () => {
  const { storage } = legacyInstall(1);
  runSchemaMigrations({ storage, now });
  const metaAfterFirst = storage.raw("cc-meta");
  const second = runSchemaMigrations({ storage, now: () => "later" });
  assert.equal(second.status, "up-to-date");
  assert.equal(storage.raw("cc-meta"), metaAfterFirst);
});

test("data written by a newer app version is left completely untouched", () => {
  const { storage } = legacyInstall(99);
  const before = rawSnapshot(storage, [...USER_KEYS, "cc-meta"]);
  const result = runSchemaMigrations({ storage, now });
  assert.equal(result.status, "newer-version");
  assert.deepEqual(rawSnapshot(storage, [...USER_KEYS, "cc-meta"]), before);
  assert.deepEqual(listSnapshots(storage), []);
});

test("if the snapshot cannot be saved, nothing is changed", () => {
  const { storage, setLimit, fake } = legacyInstall(1);
  const before = rawSnapshot(storage, [...USER_KEYS, "cc-meta"]);
  const used = Object.keys(fake).reduce((n, k) => n + k.length + fake[k].length, 0);
  setLimit(used + 20); // room for almost nothing more: the snapshot cannot fit

  const result = runSchemaMigrations({ storage, now });

  assert.equal(result.status, "failed");
  assert.equal(result.error, "snapshot-not-persisted");
  assert.deepEqual(rawSnapshot(storage, [...USER_KEYS, "cc-meta"]), before);
  assert.deepEqual(listSnapshots(storage), []);
});

test("a failing step is rolled back from the snapshot, even if it already changed data", () => {
  const { storage } = legacyInstall(1);
  const before = rawSnapshot(storage, [...USER_KEYS, "cc-meta"]);
  const migrations = [
    {
      from: 1,
      to: 2,
      name: "bad-step",
      up({ storage: s }) {
        s.write("cc-tasks", []); // destructive change...
        throw new Error("boom"); // ...then a failure
      },
    },
  ];

  const result = runSchemaMigrations({ storage, migrations, now });

  assert.equal(result.status, "failed");
  assert.equal(result.error, "boom");
  assert.equal(result.rolledBack, true);
  assert.deepEqual(rawSnapshot(storage, [...USER_KEYS, "cc-meta"]), before);
});

test("a step that returns invalid metadata is treated as a failure and rolled back", () => {
  const { storage } = legacyInstall(1);
  const before = rawSnapshot(storage, [...USER_KEYS, "cc-meta"]);
  const migrations = [{ from: 1, to: 2, name: "wrong-version", up: () => ({ schemaVersion: 7 }) }];
  const result = runSchemaMigrations({ storage, migrations, now });
  assert.equal(result.status, "failed");
  assert.match(result.error, /returned-invalid-meta/);
  assert.deepEqual(rawSnapshot(storage, [...USER_KEYS, "cc-meta"]), before);
});

test("a missing step in the chain fails before anything is written", () => {
  const { storage } = legacyInstall(1);
  const before = rawSnapshot(storage, [...USER_KEYS, "cc-meta"]);
  const result = runSchemaMigrations({ storage, target: 3, now }); // only 1->2 exists
  assert.equal(result.status, "failed");
  assert.equal(result.error, "no-migration-path-from-v2");
  assert.deepEqual(rawSnapshot(storage, [...USER_KEYS, "cc-meta"]), before);
  assert.deepEqual(listSnapshots(storage), []);
});

test("steps chain in order across several versions", () => {
  const { storage } = legacyInstall(1);
  const migrations = [
    { from: 1, to: 2, name: "a", up: ({ meta }) => ({ ...meta, schemaVersion: 2, a: true }) },
    { from: 2, to: 3, name: "b", up: ({ meta }) => ({ ...meta, schemaVersion: 3, b: true }) },
  ];
  const result = runSchemaMigrations({ storage, migrations, target: 3, now });
  assert.equal(result.status, "migrated");
  assert.deepEqual(storage.read("cc-meta", null), { schemaVersion: 3, a: true, b: true });
});

test("a meta record with an unusable version is kept aside and the data is treated as v1", () => {
  const { storage, fake } = legacyInstall(null);
  fake.setItem("cc-meta", '{"schemaVersion":"two"}');
  const result = runSchemaMigrations({ storage, now });
  assert.equal(result.status, "migrated");
  assert.equal(fake.getItem("cc-corrupt-cc-meta"), '{"schemaVersion":"two"}');
});

test("unparseable meta alone (no user data) counts as a fresh install, and the text is kept", () => {
  const { storage, fake } = makeStorage();
  fake.setItem("cc-meta", "{oops");
  const result = runSchemaMigrations({ storage, now });
  assert.equal(result.status, "initialized");
  assert.equal(fake.getItem("cc-corrupt-cc-meta"), "{oops");
});

test("snapshots are never overwritten and never contain other snapshots", () => {
  const { storage } = legacyInstall(1);
  const first = createSnapshot({ storage, label: "v1", now: () => "first" });
  assert.equal(first.existed, false);
  storage.write("cc-tasks", []);
  const second = createSnapshot({ storage, label: "v1", now: () => "second" });
  assert.equal(second.existed, true);
  assert.equal(storage.read("cc-backup-v1", null).createdAt, "first");
  createSnapshot({ storage, label: "other", now });
  assert.equal(Object.keys(storage.read("cc-backup-other", null).data).some((k) => k.startsWith("cc-backup-")), false);
});

test("restoreSnapshot puts the data back and leaves newer keys alone", () => {
  const { storage } = legacyInstall(1);
  const before = rawSnapshot(storage, USER_KEYS);
  createSnapshot({ storage, label: "v1", now });
  storage.write("cc-tasks", [sampleTask(9)]);
  storage.write("cc-created-later", { keep: true });

  const result = restoreSnapshot({ storage, label: "v1" });

  assert.equal(result.ok, true);
  assert.deepEqual(rawSnapshot(storage, USER_KEYS), before);
  assert.deepEqual(storage.read("cc-created-later", null), { keep: true });
});

test("restoreSnapshot refuses a missing or tampered snapshot", () => {
  const { storage, fake } = makeStorage();
  assert.equal(restoreSnapshot({ storage, label: "nope" }).ok, false);
  fake.setItem("cc-backup-bad", JSON.stringify({ kind: "snapshot", data: { "cc-tasks": 123 } }));
  assert.equal(restoreSnapshot({ storage, label: "bad" }).error, "snapshot-invalid-values");
});
