# CCFS Phase 6 — Release Candidate Hardening Package

## Important

This package **does not certify CCFS production-ready**. It adds a production-only installable PWA static shell, update UI, skeleton/skip-link accessibility additions, documentation, and security example cleanup. It does not change workspace data storage, perform migrations, patch auth, or claim complete offline writes.

## Windows installation

Extract ZIP. In PowerShell opened at `ccfs-phase6-release-safe`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
node --test checks/release.pwa.spec.mjs
npm run build
npm run lint
npm test
cd backend
npm test
npm run test:ai
```

**Build:** After `npm run build`, check `dist/sw.js`, manifest and icons. Use `npm run preview` to test installation and offline shell; `npm run dev` deliberately will not register the SW.

**Lint:** Past report had errors + warnings. This installer does not silently disable lints. If lint fails, release stays blocked; fix active source and move previous backup copies out of the lint scan area. `gitignore` alone does NOT limit Oxlint's file traversal.

**Security:** One reviewed `.env.example` included password-like DB credentials; installer replaces `DATABASE_URL` with a placeholder. Rotate real credentials if reused. Do not commit secrets.

**Docs:** See `docs/phase6/RELEASE_GUIDE.md`, `docs/phase6/ARCHITECTURE.md`, `docs/phase6/FEATURES.md`, `docs/phase6/BACKUP_RESTORE.md`, `docs/phase6/DEPLOYMENT.md`, `docs/phase6/RESPONSIVE_QA.md`, and `docs/phase6/RELEASE_REPORT.md` after installing. Test on a disposable user and DB.

**Release gate:** `py .\scripts\release_gate.py . --check` or, after dependencies are installed, `py .\scripts\release_gate.py . --run --out "$env:USERPROFILE\Downloads\ccfs-release-report.json"`. This does not run database migrations; the automated report always stays HOLD until manual acceptance tests are documented.


## Phase 6 — Release hardening

This project includes a production-only PWA static shell. **Not full offline functionality.** See [Phase 6 release guide](docs/phase6/RELEASE_GUIDE.md), [architecture](docs/phase6/ARCHITECTURE.md), [backup/restore](docs/phase6/BACKUP_RESTORE.md), [deployment](docs/phase6/DEPLOYMENT.md), and [release report](docs/phase6/RELEASE_REPORT.md).
