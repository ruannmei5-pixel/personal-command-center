// Key/value adapter over LocalStorage (synchronous on purpose: it holds lightweight preferences).
// Interface: name, isAvailable, get, set, remove, keys
//
// createLocalStorageAdapter() takes a storage getter so tests can inject a fake;
// the app uses the default export below.

export function createLocalStorageAdapter(getStorage = () => globalThis.localStorage) {
  const memory = new Map(); // session-only fallback when LocalStorage is blocked or full

  return {
    name: "local",

    isAvailable() {
      try {
        const storage = getStorage();
        const k = "__cc_probe__";
        storage.setItem(k, "1");
        storage.removeItem(k);
        return true;
      } catch {
        return false;
      }
    },

    get(key) {
      try {
        const raw = getStorage().getItem(key);
        if (raw !== null) return raw;
      } catch {
        /* fall through to memory */
      }
      return memory.has(key) ? memory.get(key) : null;
    },

    set(key, raw) {
      try {
        getStorage().setItem(key, raw);
        memory.delete(key);
        return { ok: true, persisted: true };
      } catch {
        memory.set(key, raw); // keep the session working, but report it is not persisted
        return { ok: true, persisted: false };
      }
    },

    remove(key) {
      try {
        getStorage().removeItem(key);
      } catch {
        /* ignore */
      }
      memory.delete(key);
    },

    keys() {
      try {
        return Object.keys(getStorage()).filter((k) => k.startsWith("cc-"));
      } catch {
        return [...memory.keys()];
      }
    },
  };
}

export const localStorageAdapter = createLocalStorageAdapter();
