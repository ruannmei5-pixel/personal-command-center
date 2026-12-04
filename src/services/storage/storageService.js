import { localStorageAdapter } from "./localStorageAdapter.js";

export const STORAGE_KEYS = {
  theme: "cc-theme",
  tasks: "cc-tasks",
  notes: "cc-notes",
  events: "cc-events",
  settings: "cc-settings",
  meta: "cc-meta",
  tools: "cc-tools",
  timer: "cc-timer",
  calcHistory: "cc-calc-history",
  profile: "cc-profile",
  notifications: "cc-notifications",
  dashboard: "cc-dashboard",
  notified: "cc-notified",
};

// Prefix of recoverable copies (pre-migration snapshots). Never included in a snapshot of themselves.
export const SNAPSHOT_PREFIX = "cc-backup-";

// Synchronous JSON key/value service over a key/value adapter. Used for lightweight preferences and for
// the LocalStorage collection backend. Remote storage is deliberately not selectable until a backend exists.
export function createStorageService(adapter) {
  // Keeps the first corrupted copy of a key (never overwrites an earlier one).
  function preserveCorrupt(key, raw) {
    const backupKey = `cc-corrupt-${key}`;
    if (adapter.get(backupKey) === null) adapter.set(backupKey, raw);
  }

  return {
    provider: adapter.name,
    isPersistent: () => adapter.isAvailable(),

    read(key, fallback) {
      const raw = adapter.get(key);
      if (raw === null) return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        // Corrupted value: keep one copy under cc-corrupt-<key> before the app
        // writes a fallback over it, so the original text is never lost.
        preserveCorrupt(key, raw);
        return fallback;
      }
    },

    write(key, value) {
      return adapter.set(key, JSON.stringify(value));
    },

    preserveCorrupt,

    writeRaw: (key, raw) => adapter.set(key, raw), // unparsed text, used to restore snapshots
    raw: (key) => adapter.get(key), // unparsed text, also used to show storage size
    remove: (key) => adapter.remove(key),
    keys: () => adapter.keys(),
  };
}

export const storageService = createStorageService(localStorageAdapter);
