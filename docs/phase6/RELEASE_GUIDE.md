# CCFS — Phase 6 Release Guide

Status: **RELEASE CANDIDATE / NOT APPROVED** until the acceptance matrix is signed off on the actual Windows project. This package is additive. It does not rewrite the data layer, sync backend, or AI keys.

## Installation on Windows

1. Back up the CCFS source folder and export Tasks/Notes/Events through the existing Settings backup UI. Preserve your database using your administrator's normal PostgreSQL backup procedure.
2. In the extracted Phase 6 package, run `py .\install.py "D:\Projects\Command Center\command-center" --check`.
3. If `CHECK OK`, run the same command without `--check`. The installer creates `.ccfs-backups/phase6-...` copies of existing source files before modification. No data migrations run.
4. Run `cd "D:\Projects\Command Center\command-center"`, then `node --test checks/release.pwa.spec.mjs`, `npm run build`, `npm run lint` and `npm test`. Run backend tests in `backend/`: `npm test`, `npm run test:ai`. `test:db` and `test:api` require a **disposable, seeded test database** and local backend; NEVER point them at production.
5. Run `npm run preview -- --host 127.0.0.1` and open the URL. Dev server `npm run dev` does not register the service worker; production preview does.
6. Complete `docs/phase6/RESPONSIVE_QA.md` and `docs/phase6/BACKUP_RESTORE.md` tests. Document each test result.
7. Review `docs/phase6/RELEASE_REPORT.md`, replace unverified statuses only after actual evidence. Do not publish if any critical gate is unverified or failed.

## PWA behavior

`vite.config.js` emits `/sw.js` during build with a deterministic list of bundled JavaScript/CSS and public install assets. The SW only pre-caches public static shell assets; it never caches `/api/*`, POST or cross-origin requests. It uses a network-first navigation fallback to static `/index.html`. A new worker waits until the user clicks **Perbarui aplikasi**. Browser-specific installation requirements apply: localhost or HTTPS and supported browser.

**Offline limitation:** cached UI shell is not proof that authenticated data, AI, sync operations, network tooling, or edits function offline. The underlying CCFS IndexedDB and sync queue were not retested in this package. To qualify offline writes, reproduce create/edit/reload/reconnect/conflict flows on a disposable test account while offline and verify no data loss.

## Release-blocking items

- The previous CCFS local lint log had **2 errors / 100 warnings** before this package. `loadTemplate()` renaming fixed the active RuleBuilderPanel error, but lint and broader React warnings need verification. Duplicate copied folders `files/`, `payload/`, `.ccfs-backups/` should be stored outside the working tree; adding `.gitignore` does not stop Oxlint from crawling them. Do not disable rules to manufacture green status.
- A database password-like value was present in `backend/.env.example` in the inspected repository. The installer replaces the `DATABASE_URL=` line with a placeholder; rotate the real database credential if that value was ever used.
- End-to-end browser tests, sync conflict tests, production auth/authorization tests, responsive QA, real deployment, and backup/restore round trip remain **unverified**.

## Rollback

Restore only modified source files from the installer's timestamped `.ccfs-backups/phase6-...` folder (do not delete current data stores). Remove the Phase 6 additions listed in `install.py` if removing the PWA; re-build the project; use browser DevTools > Application > Service Workers to unregister `sw.js` and clear only the CCFS `ccfs-shell-v6-*` caches. Verify backend data before any broader browser storage changes.

## Phase 6 release gate

`py .\scripts\release_gate.py . --check` reads code without running commands. `py .\scripts\release_gate.py . --run --out "$env:USERPROFILE\Downloads\ccfs-release-report.json"` runs available tests/lint/build and writes a report outside the project. Neither mode runs DB migrations. The script reports HOLD until the manual acceptance matrix has been independently verified.
