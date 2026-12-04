import { COLLECTIONS } from "../collections.js";
import { storageService } from "../storageService.js";
import { getStorageMeta, updateStorageMeta } from "../meta.js";
import { partitionByValidity } from "../schemas.js";
import { createSnapshot } from "./snapshots.js";

// Moves user collections from one backend to another (LocalStorage -> IndexedDB). It is a COPY:
//   * detects what exists in the source, and does nothing for collections that were never stored;
//   * saves a verified snapshot first (aborts if that is impossible);
//   * validates every item; invalid items and repeated ids are NOT copied but are kept in
//     cc-migration-quarantine so nothing is lost;
//   * merges into the target without duplication: ids already in the target are kept as they are
//     (target wins), so running it twice, or after edits on the target, never duplicates or reverts data;
//   * verifies the result by reading the target back;
//   * never deletes or edits the source; preferences are not touched.
// It only records "completed" when every collection succeeded. Re-running after a failure is safe.

export const QUARANTINE_KEY = "cc-migration-quarantine";
const isoNow = () => new Date().toISOString();

export function isBackendMigrationCompleted(storage = storageService) {
  return Boolean(getStorageMeta(storage).migration?.completedAt);
}

export async function migrateLocalToIndexedDb({
  source,
  target,
  storage = storageService,
  collections = COLLECTIONS,
  now = isoNow,
  snapshotLabel = "pre-indexeddb",
} = {}) {
  const names = Object.keys(collections);
  const report = { startedAt: now(), collections: {}, snapshot: null };

  try {
    // 1. Detect
    const loaded = {};
    for (const name of names) loaded[name] = await source.load(name);
    const hasData = names.some((n) => loaded[n].exists);

    // 2. Recoverable copy first
    if (hasData) {
      const snapshot = createSnapshot({ storage, label: snapshotLabel, reason: "before copying data to IndexedDB", now });
      if (!snapshot.ok) return { ok: false, status: "failed", error: snapshot.error, report };
      report.snapshot = snapshot.key;
    }

    const quarantine = [];

    for (const name of names) {
      const { items, exists } = loaded[name];
      const summary = { read: items.length, migrated: 0, alreadyInTarget: 0, invalid: 0, duplicates: 0 };
      report.collections[name] = summary;
      if (!exists) continue; // never stored: leave the target alone so the app can seed its own defaults

      // 3. Validate
      const { valid, invalid, duplicates } = partitionByValidity(items, collections[name].normalize);
      summary.invalid = invalid.length;
      summary.duplicates = duplicates.length;
      for (const item of invalid) quarantine.push({ collection: name, reason: "invalid", item });
      for (const item of duplicates) quarantine.push({ collection: name, reason: "duplicate-id", item });

      // 4. Merge without duplication (target wins)
      const existing = await target.load(name);
      const known = new Set(existing.items.map((x) => x.id));
      const toAdd = valid.filter((x) => !known.has(x.id));
      summary.alreadyInTarget = valid.length - toAdd.length;
      summary.migrated = toAdd.length;

      if (toAdd.length > 0 || !existing.exists) {
        await target.replaceAll(name, [...existing.items, ...toAdd]);
      }

      // 5. Verify by reading back
      const after = await target.load(name);
      const present = new Set(after.items.map((x) => x.id));
      const missing = valid.filter((x) => !present.has(x.id));
      if (missing.length > 0) {
        return { ok: false, status: "failed", error: `verification-failed:${name}:${missing.length}-missing`, report };
      }
    }

    // 6. Keep what was rejected, recoverable
    if (quarantine.length > 0) {
      const previous = storage.read(QUARANTINE_KEY, []);
      const saved = storage.write(QUARANTINE_KEY, [...(Array.isArray(previous) ? previous : []), ...quarantine]);
      if (saved?.persisted === false) report.warning = "quarantine-not-persisted";
    }

    const completedAt = now();
    updateStorageMeta({ migration: { completedAt, from: "local", to: "indexeddb", snapshot: report.snapshot, collections: report.collections } }, storage);
    return { ok: true, status: hasData ? "completed" : "nothing-to-migrate", report };
  } catch (error) {
    return { ok: false, status: "failed", error: error instanceof Error ? error.message : String(error), report };
  }
}
