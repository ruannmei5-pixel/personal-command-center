import { localStorageAdapter } from "./localStorageAdapter";

export const SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  theme: "cc-theme",
  tasks: "cc-tasks",
  notes: "cc-notes",
  events: "cc-events",
  settings: "cc-settings",
  meta: "cc-meta",
};

// Remote is deliberately not selectable until a backend exists.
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
      return fallback; // corrupted value: leave it untouched on disk, use fallback
    }
  },

  write(key, value) {
    return adapter.set(key, JSON.stringify(value));
  },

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