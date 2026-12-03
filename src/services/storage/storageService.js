import { localStorageAdapter } from "./localStorageAdapter";

export const SCHEMA_VERSION = 1;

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

// Remote storage is deliberately not selectable until a real backend exists.
const adapter = localStorageAdapter;

export const storageService = {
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
      const backupKey = `cc-corrupt-${key}`;
      if (adapter.get(backupKey) === null) adapter.set(backupKey, raw);
      return fallback;
    }
  },

  write(key, value) {
    return adapter.set(key, JSON.stringify(value));
  },

  raw: (key) => adapter.get(key), // unparsed text, used to show storage size
  remove: (key) => adapter.remove(key),
  keys: () => adapter.keys(),
};

// Runs once at startup. Existing keys are never rewritten or removed.
export function runMigrations() {
  const meta = storageService.read(STORAGE_KEYS.meta, null);
  if (!meta || typeof meta.schemaVersion !== "number") {
    storageService.write(STORAGE_KEYS.meta, { schemaVersion: SCHEMA_VERSION });
  }
  // Future: if (meta.schemaVersion < 2) { ...additive migration... }
}
