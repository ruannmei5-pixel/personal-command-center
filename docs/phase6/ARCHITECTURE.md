# CCFS Architecture — Phase 6 Snapshot

This describes observed code and the Phase 6 additions, not a certified live architecture.

- Frontend: React + Vite. Hash routes (`#/...`) under `src/app/AppShell.jsx`, `src/app/routes.js`. Many larger pages use React.lazy; `Suspense` and `ErrorBoundary` exist. State accessed through hooks and storage repositories.
- Local: settings and certain automation rules/review schedules use browser LocalStorage. App workspace data use the storage migration and IndexedDB/local fallback strategy; inspect `src/services/storage` and actual sync settings before assuming offline write guarantees.
- Remote: Node/Express backend serves `/api/sync` for auth and synchronization; PostgreSQL underneath. Backend AI routes require auth and validate payloads with Zod. Provider API keys are read server-side, not from browser bundle. Validate auth and row-level access with dedicated test DB; static inspection cannot certify authorization.
- AI: provider calls are server-side. User context approval path in `backend/src/ai/routes.js`; AI history/consent in separate modules. Do not cache `/api/sync/ai/*`.
- Automation: 5.5.5 and 5.6.2 recommend task priority changes only after explicit selection and confirmation. 5.6.4 scheduling marks *review due*, not executing task mutations. Rule Builder and schedules stored in LocalStorage and not necessarily cross-device synced. Audit trail reflects current `task.history` only, not immutable server audit.
- PWA: `src/pwa/sw.template.js` + `src/pwa/swBuild.mjs` injected through a Vite build plugin; generated `dist/sw.js` is public. `src/pwa/registerPwa.js` registers only for production. Worker version is hash of static asset names; network-first HTML, cache-first enumerated immutable assets, no API caching. UI PWA banner is separate from other notifications.

## Boundaries

Deployment to a subpath is unsupported without modifying `start_url`, `scope`, SW URLs, and Vite `base`. Production HTTPS and reverse-proxy `/api/*` routing must be configured. Do not share live session cookies or environment secrets in bug reports.
