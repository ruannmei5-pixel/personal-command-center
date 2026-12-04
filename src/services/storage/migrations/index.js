import { runSchemaMigrations } from "./schemaMigrations.js";

export { SCHEMA_VERSION, MIGRATIONS, runSchemaMigrations } from "./schemaMigrations.js";
export { createSnapshot, restoreSnapshot, listSnapshots, snapshotKey } from "./snapshots.js";
export { migrateLocalToIndexedDb, isBackendMigrationCompleted, QUARANTINE_KEY } from "./backendMigration.js";

// Startup entry point (called once from main.jsx).
export const runMigrations = () => runSchemaMigrations();
