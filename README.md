# CCFS — Integration Repair Before Phase 7.4

**Goal:** Restore missing/unwired Phase 7.2 and 7.3 components on the GitHub-verified version of CCFS, without rewriting existing frontend, AI, backend or database code. No automatic network probes, no background task execution, no DB migrations. Existing installed files are never silently replaced.

## Windows setup

Extract this ZIP outside the CCFS project, e.g. `D:\CCFS-Installer\Repair-Before-7.4`.

```powershell
py "D:\CCFS-Installer\Repair-Before-7.4\install.py" "D:\Projects\Command Center\command-center" --check
# Only after CHECK OK:
py "D:\CCFS-Installer\Repair-Before-7.4\install.py" "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
py checks\pre7_4\integration_audit.py --project .
node --test checks/phase7_2/workflowQueue.spec.mjs checks/phase7_3/networkInsights.spec.mjs
npm run build
npm run lint
npm test
```

The installer displays the backup directory. Restore, only if source files have not changed since applying this repair:

```powershell
py "D:\CCFS-Installer\Repair-Before-7.4\install.py" "D:\Projects\Command Center\command-center" --rollback "D:\Projects\Command Center\command-center\.ccfs-backups\pre7-4-repair-REPLACE-WITH-ACTUAL-TIMESTAMP"
```

If `INSTALL BLOCKED` occurs, do not overwrite files manually: review the reason. For example if local Phase 7.2/7.3 modules already exist but differ, your local code may be ahead of the GitHub branch.

## Verified repository findings

- Active AI uses `AIAssistantUnifiedPage.jsx`, not legacy `AIAssistantPage.jsx`. Existing Unified already contains ContextPicker + consent + source receipt logic; Phase 7.1's old installer targeted legacy and is deliberately **not** reinstalled here.
- README claimed Phase 7.3 but active Network Monitor source lacked the panel and the module file was absent in the reviewed branch.
- Phase 7.2 WorkflowQueuePanel was also not present in that branch.
- Browser screenshot showing old `Historical` ICMP status is expected when latest ping is older than 2 minutes; it is not itself a bug.

## What this does *not* prove

Fixture tests verify installer behavior and pure model tests. Actual user workspace, browser rendering, PostgreSQL, agent and end-to-end app build must be checked locally. Do not call this a full bug-free release or proceed to Phase 7.4 until those checks are completed. See `docs/phase7/PRE_7_4_REPAIR_REPORT.md` after installation.
