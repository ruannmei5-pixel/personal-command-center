import { SNAPSHOT_PREFIX, storageService } from "../storageService.js";
import { META_KEY, readMeta } from "../meta.js";
import { isObj } from "../schemas.js";
import { createSnapshot, restoreSnapshot } from "./snapshots.js";

// Schema versioning for LocalStorage data. Runs once at startup, synchronously (LocalStorage is synchronous),
// and follows these rules:
//   * Existing keys are never deleted. Steps are additive.
//   * A verified snapshot of all data is saved BEFORE the first step; if it cannot be saved, nothing changes.
//   * If a step throws, the snapshot is restored and the app keeps running on the old data.
//   * Data written by a NEWER app version is left untouched.
//
// Versions: 1 = original layout (cc-meta only had schemaVersion). 2 = cc-meta also records the storage backend.

export const SCHEMA_VERSION = 2;

// Each step: { from, to, name, up({ storage, meta, now }) -> new meta }. up() must be idempotent.
export const MIGRATIONS = [
  {
    from: 1,
    to: 2,
    name: "storage-metadata",
    up({ meta, now }) {
      return {
        ...meta,
        schemaVersion: 2,
        storage: { backend: "local", ...(isObj(meta.storage) ? meta.storage : {}) },
        history: [...(Array.isArray(meta.history) ? meta.history : []), { from: 1, to: 2, at: now() }],
      };
    },
  },
];

const isoNow = () => new Date().toISOString();
const isUserKey = (k) => k !== META_KEY && !k.startsWith(SNAPSHOT_PREFIX) && !k.startsWith("cc-corrupt-");

// Returns { status, from, to, snapshot?, error?, rolledBack? }
//   status: "initialized" | "up-to-date" | "migrated" | "newer-version" | "failed"
export function runSchemaMigrations({
  storage = storageService,
  migrations = MIGRATIONS,
  target = SCHEMA_VERSION,
  now = isoNow,
} = {}) {
  const hasUserData = storage.keys().some(isUserKey);
  let meta = readMeta(storage);

  if (meta && !Number.isInteger(meta.schemaVersion)) {
    // Valid JSON but not a usable meta record: keep the text, then treat the data as the original layout.
    storage.preserveCorrupt(META_KEY, storage.raw(META_KEY));
    meta = null;
  }

  // Brand new install: nothing to migrate.
  if (!meta && !hasUserData) {
    storage.write(META_KEY, { schemaVersion: target, createdAt: now(), history: [], storage: { backend: "local" } });
    return { status: "initialized", from: null, to: target };
  }

  const from = meta ? meta.schemaVersion : 1; // data without meta predates cc-meta: original layout
  if (from > target) return { status: "newer-version", from, to: target };
  if (from === target) return { status: "up-to-date", from, to: target };

  // Resolve the chain of steps before changing anything.
  const chain = [];
  let cursor = from;
  while (cursor < target) {
    const step = migrations.find((m) => m.from === cursor);
    if (!step) return { status: "failed", from, to: target, error: `no-migration-path-from-v${cursor}` };
    chain.push(step);
    cursor = step.to;
  }

  const label = `v${from}`;
  const snapshot = createSnapshot({ storage, label, reason: `before migrating v${from} -> v${target}`, now });
  if (!snapshot.ok) return { status: "failed", from, to: target, error: snapshot.error };

  let current = meta ?? { schemaVersion: from };
  try {
    for (const step of chain) {
      const next = step.up({ storage, meta: current, now });
      if (!isObj(next) || next.schemaVersion !== step.to) throw new Error(`step-${step.name}-returned-invalid-meta`);
      const written = storage.write(META_KEY, next);
      if (written?.persisted === false) throw new Error("meta-not-persisted");
      current = next;
    }
  } catch (error) {
    const restored = restoreSnapshot({ storage, label });
    return {
      status: "failed",
      from,
      to: target,
      snapshot: snapshot.key,
      error: error instanceof Error ? error.message : String(error),
      rolledBack: restored.ok,
    };
  }

  return { status: "migrated", from, to: target, snapshot: snapshot.key };
}
