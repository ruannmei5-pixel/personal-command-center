# CCFS Phase 6.5 — Final Integration & Release Readiness (Audit Kit)

Incremental package for existing **Command Center For Yours Self** React/Vite + Node/PostgreSQL project.

**Not a production release.** It installs non-destructive audit/QA scripts and fixes the previously unwired Phase 6.4 stylesheet import in `src/main.jsx` (only if the expected anchor is found). Does not modify user data, backend APIs, migrations, authentication, or the database.

## PowerShell

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
py checks\phase6_5\audit.py --project . --run
node --test checks/phase6_5/regression.spec.mjs
```

Only install after **CHECK OK**. The install command creates `.ccfs-backups/phase6-5-*` including the original `src/main.jsx`, an install record and hashes for safe rollback.

More details: `docs/phase6/PHASE_6_5_RELEASE_AUDIT.md` after installation.
