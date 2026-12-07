# CCFS Phase 5.6.2 — Workflow Templates & Rule Builder

## Scope
Adds a **Workflow Templates & Rule Builder** panel below Phase 5.6.1 Automation Overview.

- Three built-in templates: urgent deadlines → High; overdue → High; Low with nearby deadlines → Medium.
- Save up to 15 custom configurations in this browser's localStorage.
- Conditions: source priority, deadline window (0/1/3/7/14 days), include overdue, optional exact project name.
- Outcome: priority → Medium or High **only**. No completion, deletion, or creation.
- Preview (max 30 proposals); checkbox selection; review; explicit browser confirm.
- Revalidate every selected task against the latest Tasks collection and reject the entire batch on conflict.
- Record each approved priority change in Task History through the existing `setTasks` collection setter.
- No background scheduling, no AI calls, no new backend endpoint, no PostgreSQL migrations.

**Important:** Saving rules does NOT activate background automation or modify Tasks. Rules are browser-local and not automatically synced to other devices. Before applying approved changes, back up CCFS data as well as the installer-managed code backup.

## Install from extracted ZIP (Windows)

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
```

Only if `CHECK OK - no files modified`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center"
```

The installer adds 4 files and changes ONLY:
- `src/app/AppShell.jsx`
- `src/features/automation/AutomationCenterPage.jsx`

The original source files are backed up under `.ccfs-backups/phase-5-6-2-<timestamp>/`.
If you see `INSTALL BLOCKED`, do not bypass it. It means your local Phase 5.6.1 integration diverges from the verified baseline. Contact the developer with the exact error. It never overwrites unknown destination files.

## Verify

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/automation.rule-builder.spec.mjs
npm run build
npm run lint
```

Open `http://localhost:5173/#/automation-center` and scroll below **Snapshot Tugas**. Use a sample task with a deadline in the configured window to verify proposals. Changes only occur after two confirmations. Verify the Task History and storage/sync status afterwards.

## Constraints

- Only tests of the module and a simulated Phase 5.6.1 integration were performed for this bundle; a full build of your local CCFS cannot be claimed until you run it on Windows.
- Unlike account-synced Tasks, custom rule configurations are stored only on this browser. Clearing site data may remove them.
- The workflow engine is deterministic; despite appearing under Automation Center, it is not yet a background agent or an autonomous AI action tool.
