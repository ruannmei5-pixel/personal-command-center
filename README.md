# CCFS — Phase 5.5.5 Workflow Automation (Manual Approval)

## What it does

A conservative, deterministic rule-engine **inside Tasks & Projects**, immediately under Smart Notifications.

- Proposes raising the priority of unfinished Low/Medium tasks with overdue or upcoming deadlines to High.
- No selections by default. Select tasks, review changes, then confirm in a second dialog.
- Rejects a batch if task fields have changed since preview (including concurrent updates).
- Records an audit history event for each changed task through the existing task repository.
- Never automatically marks tasks done, deletes tasks, creates tasks, uses AI providers, or runs in the background.
- No database migration or new server endpoint.

**Important:** This is a rule-based first step in Phase 5.5.5, not autonomous AI action execution. It does not call an LLM or schedule jobs. The familiar AI Assistant remains unchanged.

## Install on Windows

Extract the ZIP completely. In PowerShell enter the extracted directory `ccfs-phase5-5-5-safe`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
```

Proceed **only if** the response is `CHECK OK - no files modified`.

```powershell
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.workflow-automation.spec.mjs
npm run build
npm run lint
```

Go to **Tasks & Projects → Workflow Automation · Manual Approval**.

## Safety and limitations

- Installer changes only `src/features/tasks/TasksPage.jsx` (inserts import + mount); adds three feature files and a test. It does not overwrite other code.
- Installer preflight refuses unknown prior setup and file collisions; never bypass `INSTALL BLOCKED`.
- Backup of TasksPage.jsx is created under `.ccfs-backups/phase5-5-5-*` before editing.
- Installer makes backups of code, NOT user data. Make a separate data backup from CCFS before trying actions.
- App repository saves asynchronously; verify task priority and that there is no storage failure banner afterward.
- Batch conflict prevention uses a functional state update and source fingerprints. It is not a cross-device transactional lock, and cannot guarantee protection against truly simultaneous backend edits from another device.
- At most 30 suggestions; no opt-in selections persist between panel sessions.
