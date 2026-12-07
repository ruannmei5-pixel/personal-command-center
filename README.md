# CCFS Phase 5.6.4 — Workflow Review Scheduling & Execution Safety

## Scope
Adds a **local schedule for manual rule review** in Automation Center, below the audit panel. Daily or weekly review reminders are based on the device clock. No background process, AI API request, notification, execution of workflows, PostgreSQL migrations, or automatic modification of Tasks. Supports at most 15 schedules per browser. Only valid, active rules from Phase 5.6.2 may be scheduled.

**Important:** "Tandai ditinjau" means the user acknowledged a due review; it is **not** an assertion that any workflow was applied. To apply a priority change, open Rule Builder, select the rule and tasks, review, then confirm. Task History remains the source of record for attempted changes that have reached the Tasks collection; audit is not server-verified synchronization.

Schedule data is stored in `localStorage` (not synced). A schedule created after its day's scheduled time only becomes due at the next occurrence. Browser must be open for the user to see reminders. No push notification or unattended execution.

## Install on Windows
Extract the entire ZIP. In PowerShell inside `ccfs-phase5-6-4-safe`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
```

Proceed with install only if `CHECK OK` appeared. `INSTALL BLOCKED` means stop and inspect the local source, do not circumvent checks.

## Verify

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/automation.schedule-review.spec.mjs
npm run build
npm run lint
```

Go to `http://localhost:5173/#/automation-center`, scroll under Workflow Execution History to Workflow Review Schedule. First create a rule in Rule Builder if none is available; save a schedule, refresh, and verify its state. Do not modify task data just to test the reminder.

## Code files
Installer only modifies `src/features/automation/AutomationCenterPage.jsx` (two narrowly scoped insertions). All other files are new. Installer backs up the changed page in `.ccfs-backups/phase5-6-4-...`. Does not change `AppShell`, backend, or PostgreSQL.

If the local `AutomationCenterPage.jsx` has different imports/mounts, installation is intentionally blocked. Unit test and installer preflight do not replace complete build and UI regression testing on your machine.
