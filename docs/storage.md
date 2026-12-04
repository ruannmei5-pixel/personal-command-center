# Storage, repositories and migrations

## Two kinds of data

| Kind | Examples | Where | API |
|---|---|---|---|
| Preferences (small, needed synchronously at startup) | theme, settings, profile, Quick Tools state, `cc-meta` | LocalStorage | `storageService` (sync) |
| User collections | tasks, notes, events | LocalStorage today; IndexedDB prepared | repositories (**async**) |

## Collection adapters

An adapter implements two async methods for a collection name:

```
load(collection)               -> { items, exists }     exists=false means "never stored"
replaceAll(collection, items)  -> { persisted, ... }    persisted=false means "memory only (browser refused)"
```

`createRepository(adapter, "tasks")` adds `getById`, `put`, `remove`, `count` (native when the adapter has them,
otherwise derived). Adapters:

| Adapter | File | Use |
|---|---|---|
| LocalStorage | `localCollectionAdapter.js` | **Default.** Same keys as always (`cc-tasks`, `cc-notes`, `cc-events`) |
| IndexedDB | `indexedDbAdapter.js` | Prepared, off by default. No dependency; `indexedDB` factory is injectable |
| Memory | `memoryAdapter.js` | Tests |

IndexedDB layout: one object store per collection holding records exactly as the app uses them, plus a `__meta`
store with the id **order** (IndexedDB sorts by key; lists here are ordered) and an `initialized` flag.
`replaceAll` is one transaction: all or nothing.

`dataLayer.js` chooses the backend. It returns IndexedDB only if the preference says so **and** the copy has completed;
otherwise (or if IndexedDB cannot open) it uses LocalStorage and reports `fallbackReason`.
Remote storage is not selectable.

## Schema versioning (`cc-meta`)

`cc-meta = { schemaVersion, createdAt?, history: [{from,to,at}], storage: { backend, migration? } }`

`migrations/schemaMigrations.js` runs once at startup, synchronously:

1. New install -> write meta at the current version. Nothing else.
2. Existing data without meta counts as version 1.
3. Newer version than the app -> **leave everything alone**, show a banner.
4. Older -> resolve the chain of steps first; then save a **verified snapshot**; if it cannot be saved, stop (nothing changed).
5. Apply steps in order, writing meta after each. If a step throws, **restore the snapshot** and report `rolledBack`.

Rules for steps: additive, idempotent, never delete keys. To add v3: append `{ from: 2, to: 3, name, up({storage, meta, now}) }`
to `MIGRATIONS` and bump `SCHEMA_VERSION`.

v1 -> v2 only adds the metadata above (`storage.backend = "local"`). User data is not rewritten.

## Snapshots (recoverable backup)

`cc-backup-<label>` holds the raw text of every `cc-*` key (never other snapshots). Written and read back before a
migration proceeds, never overwritten, restorable with `restoreSnapshot({ label })` (`migrations/snapshots.js`).
Labels used: `v1` (before the schema migration), `pre-indexeddb` (before copying to IndexedDB).
Corrupted values are kept separately as `cc-corrupt-<key>` (first copy wins).

## LocalStorage -> IndexedDB copy (`migrations/backendMigration.js`)

A **copy**, never a move:

1. **Detect** which collections exist in the source. Never-stored collections are left alone so the app can seed defaults.
2. **Snapshot** first; abort if impossible.
3. **Validate** each item with the shared validators (`schemas.js`). Invalid items and repeated ids are not copied and are kept in
   `cc-migration-quarantine`. Valid items keep every field (nothing is stripped).
4. **Merge without duplication**: ids already in the target are kept as they are (target wins), only missing ones are appended.
   Running it again, or after edits on the target, duplicates and reverts nothing.
5. **Verify** by reading the target back.
6. Record `meta.storage.migration.completedAt` only when every collection succeeded.

The source is never modified. Preferences stay in LocalStorage and are not touched.
A failure part-way is safe to retry.

## Backup / restore (JSON)

Unchanged for users. The live Settings page exports/imports `{ app: "command-center", version: 1, exportedAt, data: { "cc-*": ... } }`
straight from the LocalStorage keys, which are still the source of truth. `services/backup.js` (the stricter envelope with
`schemaVersion`) now shares its validators with the migrations via `schemas.js`.

## Enabling IndexedDB (not exposed in the UI yet)

Only after Phase 2 routes backup/restore/reset through the repositories:

```js
await migrateLocalToIndexedDb({ source: createLocalCollectionAdapter(), target: createIndexedDbAdapter() });
setBackendPreference("indexeddb"); // throws unless the copy has completed
```

Until then, changes made while on IndexedDB would not appear in LocalStorage exports, so do not switch real data over.
