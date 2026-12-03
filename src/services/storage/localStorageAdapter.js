// Adapter interface (synchronous for now): name, isAvailable, get, set, remove, keys
const memory = new Map(); // session-only fallback when localStorage is blocked or full

function probe() {
  try {
    const k = "__cc_probe__";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export const localStorageAdapter = {
  name: "local",
  isAvailable: probe,

  get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) return raw;
    } catch {
      /* fall through to memory */
    }
    return memory.has(key) ? memory.get(key) : null;
  },

  set(key, raw) {
    try {
      localStorage.setItem(key, raw);
      memory.delete(key);
      return { ok: true, persisted: true };
    } catch {
      memory.set(key, raw); // keep the session working, but report it is not persisted
      return { ok: true, persisted: false };
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    memory.delete(key);
  },

  keys() {
    try {
      return Object.keys(localStorage).filter((k) => k.startsWith("cc-"));
    } catch {
      return [...memory.keys()];
    }
  },
};
