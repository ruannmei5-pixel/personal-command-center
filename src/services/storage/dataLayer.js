import { COLLECTION_NAMES } from "./collections.js";
import { storageService } from "./storageService.js";
import { getStorageMeta, updateStorageMeta } from "./meta.js";
import { createLocalCollectionAdapter } from "./localCollectionAdapter.js";
import { createIndexedDbAdapter } from "./indexedDbAdapter.js";
import { createRepository } from "./repository.js";
import { isBackendMigrationCompleted } from "./migrations/backendMigration.js";

// The data layer is what the UI talks to: one async repository per collection.
// Which backend sits behind it is decided here, never in the UI:
//   "local"     (default) LocalStorage, the same cc-tasks / cc-notes / cc-events keys as before.
//   "indexeddb" only when the preference says so AND the LocalStorage -> IndexedDB copy has completed.
// Remote synchronization is not part of this layer yet.

export const BACKENDS = { local: "local", indexeddb: "indexeddb" };

export function createDataLayer(adapter) {
  const repositories = {};
  for (const name of COLLECTION_NAMES) repositories[name] = createRepository(adapter, name);
  return { backend: adapter.name, adapter, repositories };
}

export function createLocalDataLayer(storage = storageService) {
  return createDataLayer(createLocalCollectionAdapter({ storage }));
}

export function getBackendPreference(storage = storageService) {
  return getStorageMeta(storage).backend === BACKENDS.indexeddb ? BACKENDS.indexeddb : BACKENDS.local;
}

// Refuses to select IndexedDB before the copy has completed, so data can never be hidden by a premature switch.
export function setBackendPreference(backend, storage = storageService) {
  if (!Object.values(BACKENDS).includes(backend)) throw new Error(`Unknown backend: ${backend}`);
  if (backend === BACKENDS.indexeddb && !isBackendMigrationCompleted(storage)) {
    throw new Error("Cannot select IndexedDB before the LocalStorage migration has completed");
  }
  updateStorageMeta({ backend }, storage);
}

// Resolves the configured backend. Never throws: on any problem it falls back to LocalStorage
// (where the data still is) and says why, so the UI can tell the user.
export async function initDataLayer({ storage = storageService, indexedDB = globalThis.indexedDB } = {}) {
  if (getBackendPreference(storage) !== BACKENDS.indexeddb) {
    return { layer: createLocalDataLayer(storage), backend: BACKENDS.local, fallbackReason: null };
  }
  if (!isBackendMigrationCompleted(storage)) {
    return { layer: createLocalDataLayer(storage), backend: BACKENDS.local, fallbackReason: "migration-not-completed" };
  }
  try {
    const adapter = createIndexedDbAdapter({ indexedDB });
    await adapter.open();
    return { layer: createDataLayer(adapter), backend: BACKENDS.indexeddb, fallbackReason: null };
  } catch {
    return { layer: createLocalDataLayer(storage), backend: BACKENDS.local, fallbackReason: "indexeddb-unavailable" };
  }
}
