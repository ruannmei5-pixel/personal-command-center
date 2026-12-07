# CCFS Phase 7.2 — Smart Automation: Workflow Simulation & Approval Queue

Incremental package for existing CCFS. **Do not extract inside the CCFS project**. This update does not execute actions in the background. It adds a manual-approval queue that reuses the existing Rule Builder, verifies that candidates have not changed, and records approved edits in Task History.

## Install in Windows PowerShell

```powershell
py "D:\CCFS-Installer\Phase-7.2\install.py" "D:\Projects\Command Center\command-center" --check
# Only proceed after CHECK OK
py "D:\CCFS-Installer\Phase-7.2\install.py" "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
node --test checks/phase7_2/workflowQueue.spec.mjs
npm run build
npm run lint
```

Rollback after installation (replace backup directory with the exact reported path):

```powershell
py "D:\CCFS-Installer\Phase-7.2\install.py" "D:\Projects\Command Center\command-center" --rollback "D:\Projects\Command Center\command-center\.ccfs-backups\phase7-2-YYYYMMDD-HHMMSS-xxxxxx"
```

The installer edits only `src/features/automation/AutomationCenterPage.jsx` and adds five files. It never touches `.env`, user data, PostgreSQL, server code, or existing rule definitions. Strict source anchors, collision checks, checksums, backups and rollback protect against incompatible installations.

**Known limitations:** no real scheduler, no actions without user click, no account sync of local rule definitions, no guarantee of persisted Task edits until CCFS storage/sync confirms. Phase 7.2 is not a production release.
