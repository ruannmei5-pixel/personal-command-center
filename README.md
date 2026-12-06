# CCFS Maintenance 3.6.3 — Network Monitor Reliability

## Purpose
Preserve existing inventory/history while improving Network Monitor diagnostics and exports.

- Agent failure/timeout is **not** a fabricated `down` observation.
- Unknown ping output cannot be interpreted as device offline.
- Browser refreshes agent status when the tab becomes visible.
- Errors are visible; old observations remain historical, not live.
- Last 10 real observations: response count, average RTT, average packet loss.
- Export saved observation history to CSV, with spreadsheet-formula protection.
- Does not introduce scheduled scanning, new targets, or agent auto-start.

## Install (PowerShell)

```powershell
py install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
npm run dev
```

Restart your separate `npm run monitor:agent` terminal to apply agent fixes.

The installer checks the expected source markers before changing files, backs up changed source files (`.pre-maint363.bak`) and can be run again. No user data, target allowlist or repository records are deleted.

## Manual checks

1. With agent running, check approved device and verify RTT/history.
2. Export CSV and verify its saved timestamp and measurement values.
3. Stop agent; after Refresh agent, status should show Agent Offline and old results should remain.
4. Restart agent; refresh, and check device again.
5. Confirm `Check now` remains manual, with no auto ping or network scanning.

Requires Node.js supported by the existing Vite project. Tests cover pure logic, but the full desktop browser and Windows ping execution need local validation.
