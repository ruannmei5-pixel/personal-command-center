# CCFS Phase 6.5 — Release Audit and Gate

**Status: NOT RELEASE READY.** This package adds a regression/audit toolkit and a narrowly scoped fix to ensure Phase 6.4 responsive CSS is imported. It does not certify the app, deployment, PostgreSQL RLS, AI, or offline synchronization.

## Scope

- Baseline: Git working-tree status, Node/npm versions, source checks and missing relative imports.
- Automated regression: route integrity, navigation preferences, main feature entrypoints, sync journal contract, and accessibility/responsive stylesheet wiring. These are **smoke/static tests**, not end-to-end functional proof.
- Browser QA: optional Playwright automated page errors and horizontal overflow checks at 360, 400, 768, 900, 1024, 1440 px. A visible UI review is still needed.
- Backend: ordinary unit and AI tests; opt-in DB test and API integration only with an isolated test database and test server.
- Release gate: do not mark READY until all critical workflows, mobile layouts, real data backup/restore, RLS permissions, and failure/recovery paths are tested.

## Installation (Windows PowerShell)

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
# Only continue after CHECK OK
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
py checks\phase6_5\audit.py --project . --run
node --test checks/phase6_5/regression.spec.mjs
```

The tool writes a report under `.ccfs-backups/phase6-5-reports/audit.json` by default. The normal audit does not execute database tests. `--db` explicitly opts into the configured `backend test:db` — **never use a live production database for tests**.

## Responsive browser QA

Run the app separately: `npm run dev`. If Playwright is already installed in your test environment, run:

```powershell
node checks/phase6_5/responsive.mjs http://localhost:5173
```

This command runs headless Chromium browser QA and writes `.ccfs-backups/phase6-5-reports/browser.json`. If Playwright is not installed it exits without claiming success. Do not assume element-level overflow means a bug when the specialized editor or Kanban board intentionally scrolls. Inspect flagged routes manually.

### Manual acceptance matrix

| Width | Pages | Verify |
| --- | --- | --- |
| 360, 400 | All main pages | No body horizontal scroll; sidebar opens, closes, and does not overlap fixed controls; Daily Focus and widgets fit |
| 768, 900 | Overview, Notes, AI, Topology, Analytics | Adaptive grid; dialogs fit, content usable, charts and topology scroll/pan scoped |
| 1024, 1440 | All main pages | Sidebar stable, focus states visible, chart layouts readable |
| All | Account and modal flows | Keyboard focus, Escape, focus restoration, no background interaction when modal |
| All | Settings | Motion presets & reduced motion, theme and preferences persist after reload |
| All | Monitor, AI, sync | Browser console, actual backend errors, disconnected/reconnected recovery |

Check mobile landscape, touch scrolling, browser 200% zoom and keyboard-only navigation separately.

## Data and authorization gates (manual + integration evidence)

- Test registration/login/logout/expired cookie and cross-account access **using test users**.
- Verify runtime PostgreSQL connection role is `NOSUPERUSER` and `NOBYPASSRLS` and effective RLS policies enforce isolation; DB unit tests alone do not validate deployed role configurations.
- Confirm user-scoped API authorization and failed access does not disclose data.
- Test offline edits, retries, conflicts, reconciliation, deletions/tombstones and after-reconnect persistence with isolated test records.
- Verify encrypted/secure credential handling and secret-free logs; no `.env` or production data copied into reports.
- Capture backup restore using a disposable workspace; do not run destructive recovery tests on production.

## Release decision

Record the local output for: `npm run build`, `npm run lint`, `npm test`, backend `npm test`, backend `npm run test:ai`, browser matrix, isolated DB and API tests, and manual workflows. Separate pre-existing failures (baseline) from new regressions. Any critical failure means **RELEASE BLOCKED**.

## Rollback

Installer prints `.ccfs-backups/phase6-5-<timestamp>`. To undo installation, from the extracted package folder:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --rollback "D:\Projects\Command Center\command-center\.ccfs-backups\phase6-5-<timestamp>\install-record.json"
```

The rollback refuses to modify any file that changed after installation, to protect newer work. An original `src/main.jsx` copy is retained in the backup.

## Limitations and known unknowns

- GitHub repository state may differ from the developer machine; no local Git status can be checked remotely.
- The Phase 6.4.1 mobile/tablet hotfix was not verified in the repository snapshot.
- Browser layout, backend connectivity, and RLS cannot be certified without executing against a controlled local environment.
- Tests are useful release evidence but cannot prove absence of bugs.
