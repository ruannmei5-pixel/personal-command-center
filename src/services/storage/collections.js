import { normEvent, normNote, normTask, normActivity, normWidget, normTopology, normConfig , normMonitorDevice } from "./schemas.js";

// The user-data collections handled by the repository layer.
// `legacyKey` is where the LocalStorage backend keeps each collection. It is the same key the app has
// always used, so existing data and JSON backups keep working untouched.
export const COLLECTIONS = {
  monitors: { name: "monitors", legacyKey: "cc-monitors", normalize: normMonitorDevice },
  configs: { name: "configs", legacyKey: "cc-configs", normalize: normConfig },
  topologies: { name: "topologies", legacyKey: "cc-topologies", normalize: normTopology },
  widgets: { name: "widgets", legacyKey: "cc-widgets", normalize: normWidget },
  tasks: { name: "tasks", legacyKey: "cc-tasks", normalize: normTask },
  notes: { name: "notes", legacyKey: "cc-notes", normalize: normNote },
  events: { name: "events", legacyKey: "cc-events", normalize: normEvent },
  activity: { name: "activity", legacyKey: "cc-activity", normalize: normActivity },
};

export const COLLECTION_NAMES = Object.keys(COLLECTIONS);
