# CCFS Phase 7.3 — Historical Network Insights (Safe AI Handoff)

Incremental installer for the existing CCFS React/Vite project. The package changes only `src/features/engineering/monitor/NetworkMonitorPage.jsx` and adds 4 feature/test files plus documentation. It does not change backend routes, schema, AI credentials, Tasks, or PostgreSQL.

## Windows PowerShell

Extract this ZIP **outside** the CCFS project, e.g. `D:\CCFS-Installer\Phase-7.3`.

```powershell
py "D:\CCFS-Installer\Phase-7.3\install.py" "D:\Projects\Command Center\command-center" --check
# Only after CHECK OK:
py "D:\CCFS-Installer\Phase-7.3\install.py" "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
node --test checks/phase7_3/networkInsights.spec.mjs
npm run build
npm run lint
```

Do not claim the full app is tested until the local build and QA complete. See `docs/phase7/PHASE_7_3_NETWORK_INSIGHTS.md` after installation.

## Rollback

Installer prints the backup directory. To restore **only if installed files haven't changed**:

```powershell
py "D:\CCFS-Installer\Phase-7.3\install.py" "D:\Projects\Command Center\command-center" --rollback "D:\Projects\Command Center\command-center\.ccfs-backups\phase7-3-network-insights-YYYYMMDD-HHMMSS-ffffff"
```

Replace the example folder name with the backup path printed by your installer. Don't delete backup records before confirming success.
