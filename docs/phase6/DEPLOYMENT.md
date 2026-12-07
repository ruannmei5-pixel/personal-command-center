# Deployment Guide — Self-hosted CCFS

The inspected repository is optimized for local Windows development. Production deployment **is not automatically configured** by this package.

1. Use Node >=22 and a supported PostgreSQL release; install exact dependencies with `npm ci` in frontend and backend using an appropriate lockfile.
2. Provision a dedicated *non-superuser, non-BYPASSRLS* PostgreSQL runtime role. Restrict credentials to server process environment or secret manager. Use separate migration credentials. Rotate any credential ever checked into Git or example configs.
3. Copy `backend/.env.example` to `backend/.env`, replace every placeholder with a unique secret. Never commit `.env`. Set `NODE_ENV=production`, secure cookies (`COOKIE_SECURE=1`), HTTPS origin, secure CORS/CSRF origin, and appropriate listening host/ports.
4. Run schema migrations intentionally with a migration role *after* backup and rehearsal. Do not use the Phase 6 installer to modify the database.
5. Configure reverse proxy and HTTPS: serve `dist/` at `/`, forward `/api/sync/*` to the Node backend, and `/api/monitor/*` only when the monitor agent is explicitly deployed and access-controlled. Preserve headers and enforce size/request limits.
6. Run `npm run build` and confirm `dist/sw.js`, `dist/manifest.webmanifest`, `dist/icons/icon-192.png`, `dist/icons/icon-512.png`, bundled CSS/JS. Cache `/sw.js` with `Cache-Control: no-cache` so browsers detect updates; hashed `/assets/*` may be immutable. Never publicly expose `.env`, database backups, logs, or `src/`.
7. Validate session cookie, CSRF, authorization between accounts, AI provider permissions, safe import validation, complete logout, and API cache-control headers under HTTPS.
8. Validate PWA install on supported browser. Test update with two builds, verify explicit update banner and no broken chunk references; deploy static assets before replacing index and SW.
9. Test browser responsive layouts at 360, 768, 1440 widths, keyboard and screen-reader labels, real offline shell and reconnection behavior.
10. Rollback plan: retain prior `dist` and database backups. Roll back code without resetting user data; schema rollback only under a tested migration plan.

**No external hosting or production readiness was verified in this package.**
