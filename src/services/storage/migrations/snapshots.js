import { SNAPSHOT_PREFIX, storageService } from "../storageService.js";
import { isObj, isStr } from "../schemas.js";

// A snapshot is a recoverable copy of every cc-* key (raw text), saved under cc-backup-<label>.
// It is created BEFORE any migration touches data, is verified after writing, and is never overwritten.

export const snapshotKey = (label) => `${SNAPSHOT_PREFIX}${label}`;
const isoNow = () => new Date().toISOString();

export function createSnapshot({ storage = storageService, label, reason = "", now = isoNow } = {}) {
  const key = snapshotKey(label);
  if (storage.raw(key) !== null) return { ok: true, existed: true, key };

  const data = {};
  for (const k of storage.keys()) {
    if (k.startsWith(SNAPSHOT_PREFIX)) continue; // snapshots never contain snapshots
    const raw = storage.raw(k);
    if (raw !== null) data[k] = raw;
  }

  const result = storage.write(key, { app: "command-center", kind: "snapshot", label, reason, createdAt: now(), data });
  if (result?.persisted === false) {
    storage.remove(key); // a copy that is only in memory is not recoverable, so it does not count
    return { ok: false, key, error: "snapshot-not-persisted" };
  }

  const written = storage.read(key, null);
  if (!isObj(written) || !isObj(written.data) || Object.keys(written.data).length !== Object.keys(data).length) {
    storage.remove(key);
    return { ok: false, key, error: "snapshot-verification-failed" };
  }
  return { ok: true, existed: false, key, keys: Object.keys(data).length };
}

export function listSnapshots(storage = storageService) {
  return storage.keys().filter((k) => k.startsWith(SNAPSHOT_PREFIX));
}

// Puts every key stored in the snapshot back exactly as it was. Keys created after the snapshot are left alone.
export function restoreSnapshot({ storage = storageService, label } = {}) {
  const payload = storage.read(snapshotKey(label), null);
  if (!isObj(payload) || payload.kind !== "snapshot" || !isObj(payload.data)) {
    return { ok: false, error: "snapshot-missing-or-invalid" };
  }
  const entries = Object.entries(payload.data);
  if (entries.some(([, raw]) => !isStr(raw))) return { ok: false, error: "snapshot-invalid-values" };

  let restored = 0;
  for (const [key, raw] of entries) {
    const result = storage.writeRaw(key, raw);
    if (result?.persisted === false) return { ok: false, error: "restore-not-persisted", restored };
    restored++;
  }
  return { ok: true, restored };
}
