# CCFS Phase 6.3 — Workspace Navigation & Personalization

Incremental installer with strict preflight and backups. Does **not** alter Tasks, Notes, AI data, backend, or PostgreSQL.

Features: sidebar route search, six persistent favorites, five recent tab-session routes, compact navigation and visibility settings, keyboard-friendly star buttons.

## Windows PowerShell

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
node --test checks/ux.navigation.spec.mjs
npm run build
npm run lint
```

Only install after `CHECK OK`. If `INSTALL BLOCKED`, **do not** overwrite local files or delete backups. Installer is idempotent. Originals are saved in `.ccfs-backups/phase6-3-navigation-*` before editing.

### QA

- Search routes in left navigation, click star for favorite, reload.
- Open Settings > Workspace, toggle compact/favorites/recents, clear favorites.
- Validate mobile sidebar, keyboard navigation, Settings and Overview.
- Watch for pre-existing lint warnings/errors; installer does not claim to fix all lint.

See `docs/phase6/NAVIGATION_PERSONALIZATION.md` for data scope and limitations.
