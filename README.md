# CCFS Phase 4 — Hybrid Storage & Synchronization (opt-in)

The CCFS application remains local-first. This installer adds **Sync Center at the bottom of the Settings page** (no routes or keyboard shortcuts changed). The remote API and PostgreSQL remain entirely separate from the Vite/React process. Nothing uploads without account login and an explicit Sync action.

## Installation (Windows PowerShell)

From the EXTRACTED ZIP folder:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center" --check
py scripts/install.py "D:\Projects\Command Center\command-center"
```

The installer preserves original files as `.pre-phase4.bak` and does not touch your browser collections or `backend/.env`.

## Backend setup / separate tests

```powershell
cd "D:\Projects\Command Center\command-center\backend"
Copy-Item .env.example .env
```

Edit `.env` with strong and different random values for `POSTGRES_PASSWORD` and `CCFS_PASSWORD_PEPPER` (at least 32 characters). Set `DATABASE_URL` to use the **same PostgreSQL password**. No credentials belong in Vite `.env` or in frontend code.

Install dependencies and test backend independently:

```powershell
npm install
npm test
```

Install Docker Desktop (or run PostgreSQL 17 locally), then:

```powershell
docker compose --env-file .env up -d db
npm run migrate
npm run test:db
npm run start
```

In a third PowerShell window (while API is running), test authentication, conflict behavior and user isolation end-to-end:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run test:api
```

`test:db` creates temporary fixture accounts and verifies PostgreSQL row-level security, then removes them. Keep the backend terminal open. The API binds only to `127.0.0.1:4320` by default.

## Frontend setup / separate tests

Open ANOTHER terminal:

```powershell
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
npm run dev
```

Open `http://localhost:5173/#/settings` and scroll to **Hybrid Sync Center**. Register (12+ character password), sign in, and click `Sync now`. Account sync is disabled by default. Existing LocalStorage/IndexedDB configuration is not changed. Offline edits persist in whichever existing local backend CCFS uses; when Sync Center runs, the changes are staged in a separate IndexedDB journal.

## Sync semantics

- Stable IDs: a record is identified by `(user_id, collection, record_id)`; IDs inside existing record payloads remain unchanged.
- Version: the PostgreSQL server increments `version` on each accepted put or deletion, never deriving precedence from timestamps.
- Timestamps and deletion: `created_at`, `updated_at`, and `deleted_at` are authoritative server metadata. Deletes create tombstones, not hard deletes.
- Client queue: the local IndexedDB journal stores per-record operations (`opId`, `baseVersion`, `payload`, `attempts`, `nextAt`) and server-version shadows. Queue operations are recreated by comparing local collections with shadows, so edits remain recoverable if the network drops before enqueueing.
- Retries: idempotency UUID, exponential backoff up to 60 seconds; UI retries every 30 seconds while Settings/Sync Center is open. Immediate `Sync now` also retries eligible operations.
- Pull: cursor is server change-sequence, not wall-clock time. Dirty records are never automatically replaced by remote data.
- Conflicts: remote version mismatch creates a retained conflict snapshot. Inspect **both versions** in Sync Center and explicitly choose `Keep local`, `Keep remote`, or `Delete both`. If remote changes again during review, resolution returns 409 and refreshes remote snapshot.
- Backup: account backup downloads JSON from the **server**. Restoring existing differing records creates conflicts; restore never silently overwrites them. Restore supports up to 500 records per request. Existing local browser backup remains a separate workflow.
- Account pinning: the journal is linked to one account ID per browser profile. A different account requires a separate browser profile; linking does not merge two accounts silently.

## Network and data safety

- Only the Node backend reads PostgreSQL credentials. The frontend talks through the Vite same-origin `/api/sync` proxy.
- Passwords are scrypt-hashed with per-user salt and server-side pepper. Tokens are random; only their SHA-256 hashes are stored in PostgreSQL. HttpOnly SameSite=Strict session cookies are used, not localStorage auth tokens.
- Mutating endpoints require a matching `Origin` and `X-CCFS-Client` header, with JSON validation, batch limits, and request size caps.
- Application queries are user-scoped **and** protected by PostgreSQL row-level security (RLS).
- API rejects old versions; no last-write-wins by timestamp; secrets and SQL errors are excluded from responses and ordinary logs.
- No background upload in local-only mode. Sync Center is never required to use the app.

## Important operational limitations

This package is a developer-ready, local development implementation rather than an audited public cloud deployment. To expose it outside the laptop, first configure HTTPS, managed PostgreSQL credentials and backups, production rate limiting, observability, session cleanup, and separate least-privilege database roles for migrations vs runtime. Production requires `NODE_ENV=production`, `COOKIE_SECURE=1` and HTTPS on the same origin. Do not expose port 4320 or PostgreSQL directly to the internet.

Browser-level end-to-end and actual PostgreSQL integration tests have to run on your machine: this package was not deployed against your personal database. Sync Center applies pulled data directly to repositories; after importing or resolving remote changes, **reload the app before editing those records** so in-memory React state refreshes. If multiple tabs are open or one tab has unsaved UI state, close other tabs before running Sync now. The browser's IndexedDB journal requires IndexedDB access even if CCFS is configured for LocalStorage. Quota or disabled IndexedDB will prevent remote synchronization, but not local-only usage.
