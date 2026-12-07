# CCFS Phase 7.6 — Integration, Security & Final Hardening

## Scope
- Add conservative security headers to the JSON API; no TLS/HSTS claims on local HTTP.
- Strengthen `.gitignore` for `.ccfs-audit/` and backup artifacts.
- Add a read-only release audit with integration markers and Git tracked-filename checks.
- No password policy changes, credential rotation, DB migrations, scanning, hidden background tasks, or AI data uploads.

## Run
```powershell
node tools/phase7_6/release_audit.mjs .
node --test checks/phase7_6/hardening.spec.mjs
npm test
npm run build
npm run lint
cd backend
npm test
npm run test:ai
```

`WARN` means follow-up needed; `FAIL` blocks release. Database and API integration tests (`npm run test:db`, `npm run test:api`) require running compatible services, a disposable DB and permission to affect test records; they are deliberately not auto-run.

## Manual acceptance
1. Log in and out; verify credentials never appear in logs or exported files.
2. Network Monitor normal check and Deep Test; ensure the agent is running and telemetry is labeled accurately.
3. Automation Center Workflow Queue requires explicit approval.
4. Analytics Smart Insights, AI Assistant context approval and Knowledge Search panel.
5. Responsive keyboard and mobile navigation, offline storage, backup export and conflict resolution.
6. Inspect `git status` before pushing; never commit `.env`, private keys, backups or `.ccfs-audit/`.

This phase adds safeguards and audit capabilities; it does not guarantee a bug-free or security-certified production release.
