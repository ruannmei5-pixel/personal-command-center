// Shared test helpers (no framework needed: tests run with `node --test`).
import { createLocalStorageAdapter } from "../localStorageAdapter.js";
import { createStorageService } from "../storageService.js";

// A minimal LocalStorage stand-in. Own enumerable properties are the stored entries, like the real thing,
// so Object.keys(storage) works. `limit` (total characters) makes setItem throw once exceeded, like a full quota.
export function createFakeLocalStorage({ limit = Infinity } = {}) {
  const state = { limit };
  const proto = {
    getItem(key) {
      return Object.hasOwn(this, key) ? this[key] : null;
    },
    setItem(key, value) {
      const next = String(value);
      const used = Object.keys(this).reduce((sum, k) => sum + k.length + (k === key ? 0 : this[k].length), 0);
      if (used + key.length + next.length > state.limit) throw new Error("QuotaExceededError");
      this[key] = next;
    },
    removeItem(key) {
      delete this[key];
    },
  };
  const fake = Object.create(proto);
  Object.defineProperty(fake, "__state", { value: state, enumerable: false });
  return fake;
}

export function makeStorage(options) {
  const fake = createFakeLocalStorage(options);
  const adapter = createLocalStorageAdapter(() => fake);
  const storage = createStorageService(adapter);
  return { fake, adapter, storage, setLimit: (n) => (fake.__state.limit = n) };
}

export const sampleTask = (n = 1, over = {}) => ({ id: `t${n}`, title: `Task ${n}`, done: false, priority: "Medium", deadline: "", ...over });
export const sampleNote = (n = 1, over = {}) => ({ id: `n${n}`, title: `Note ${n}`, content: "body", pinned: false, updatedAt: "2026-01-01T00:00:00.000Z", ...over });
export const sampleEvent = (n = 1, over = {}) => ({ id: `e${n}`, title: `Event ${n}`, date: "2026-01-02", time: "09:00", type: "Work", ...over });

export function seed(storage, entries) {
  for (const [key, value] of Object.entries(entries)) storage.write(key, value);
}

// Raw text of every key, for "nothing changed" comparisons.
export function rawSnapshot(storage, keys) {
  return Object.fromEntries(keys.map((k) => [k, storage.raw(k)]));
}
