# CCFS Phase 7.3.1 — Network Operations Console

This is an **incremental update** for your existing `command-center` folder. Do **not** overwrite the project with a separate clean source archive.

## What's new

- Cyber-style Network Monitor UI, scoped to this page only.
- **Deep Test 15s**: three permitted local-agent ICMP probes ~5s apart, one bounded session, real sample collection, cancellation, event log, measured RTT/loss. Agent cooldown and allowlist stay in force.
- **Host RX/TX counters** on Windows via `Get-NetAdapterStatistics`; displayed Mbps are calculated from actual adapter byte-counter deltas ~5s apart. These metrics are the **laptop's network adapter**, not the monitored AP or internet speed test. If data is unavailable the UI shows `—`, never invented data.
- Historical Network Insights from Phase 7.3 remain intact.

## Installation on Windows

1. Extract `CCFS_Phase_7.3.1_Network_Operations_Console.zip` **outside** `D:\Projects\Command Center\command-center`, for example into `D:\CCFS-Installer\Phase-7.3.1`.
2. Open this extracted directory. Verify that `install.py`, `CHECK_ONLY.cmd`, `INSTALL_AFTER_CHECK.cmd`, `payload/`, and `payload-sha256.json` exist at the **same level**. A check can be made with:

   ```powershell
   Get-ChildItem 'D:\CCFS-Installer\Phase-7.3.1'
   ```
3. Run `CHECK_ONLY.cmd`. Or:

   ```powershell
   py 'D:\CCFS-Installer\Phase-7.3.1\install.py' 'D:\Projects\Command Center\command-center' --check
   ```
4. Only after **CHECK OK**, run `INSTALL_AFTER_CHECK.cmd`, or:

   ```powershell
   py 'D:\CCFS-Installer\Phase-7.3.1\install.py' 'D:\Projects\Command Center\command-center'
   ```
5. Close/restart the existing `npm run monitor:agent` terminal. Then start `npm run monitor:agent` again; otherwise the host RX/TX endpoint will not be available.
6. In project directory, run `node --test checks/phase7_3_1/cyberNetwork.spec.mjs`, `npm run build`, `npm run lint` and `npm test`.
7. Open `#/network-monitor` and hard-refresh (`Ctrl+Shift+R`). It may take two valid polls before RX/TX Mbps appear.

If `INSTALL BLOCKED`, **do not copy feature files manually** or delete backups. It signals a mismatched or partially installed codebase, such as missing Phase 7.3. Review the local files first.

## Files modified

- `src/features/engineering/monitor/NetworkMonitorPage.jsx`
- `agent/monitor-agent.mjs`

## Files added

- `src/features/engineering/monitor/deepTest.mjs`
- `src/features/engineering/monitor/DeepDiagnosticsPanel.jsx`
- `src/features/engineering/monitor/HostTelemetryPanel.jsx`
- `src/features/engineering/monitor/hostTelemetryRates.mjs`
- `src/features/engineering/monitor/network-cyber.css`
- `agent/hostTelemetry.mjs`
- `checks/phase7_3_1/cyberNetwork.spec.mjs`
- `docs/phase7/PHASE_7_3_1_CYBER_MONITOR.md`

No changes to PostgreSQL, AI credentials, Tasks, Notes, auth, synchronization, API server 4320, or monitored IP allowlist. The *local monitor agent* has one new read-only endpoint.

## Backup / rollback

Installer saves original files in `.ccfs-backups/phase7-3-1-cyber-*`. For rollback use the actual folder path printed during install:

```powershell
py 'D:\CCFS-Installer\Phase-7.3.1\install.py' 'D:\Projects\Command Center\command-center' --rollback 'D:\Projects\Command Center\command-center\.ccfs-backups\phase7-3-1-cyber-REPLACE_WITH_ACTUAL_BACKUP'
```

The rollback is refused if installed files have changed since update. Restart agent and frontend after rollback.

## Disclaimer

The console provides monitoring and diagnostics, **not vulnerability scanning, intrusion detection, packet capture, or throughput benchmarking**. All measurements must originate from your own approved target and local Windows adapter. No tests run in the background when the page is closed.
