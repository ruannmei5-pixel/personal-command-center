import { STORAGE_KEYS, storageService } from "./storageService.js";
import { isObj } from "./schemas.js";

// App metadata kept in LocalStorage under cc-meta:
//   { schemaVersion, createdAt?, history: [{ from, to, at }], storage: { backend, migration? } }

export const META_KEY = STORAGE_KEYS.meta;

export function readMeta(storage = storageService) {
  const meta = storage.read(META_KEY, null);
  return isObj(meta) ? meta : null;
}

export function getStorageMeta(storage = storageService) {
  const meta = readMeta(storage);
  return meta && isObj(meta.storage) ? meta.storage : {};
}

// Shallow-merges `patch` into meta.storage, keeping every other meta field.
export function updateStorageMeta(patch, storage = storageService) {
  const meta = readMeta(storage) ?? {};
  return storage.write(META_KEY, { ...meta, storage: { ...(isObj(meta.storage) ? meta.storage : {}), ...patch } });
}
