# Phase 7.3.1 — Network Operations Console

## Scope

- Scoped UI refresh for Network Monitor only, including a cyber-style header, cards, agent status, Deep Test Console and Host RX/TX metrics.
- Deep Test issues **three existing allowlisted ICMP probes** through `/api/monitor/probe`, at approximately 0, 5 and 10 seconds after initiation, and aims to finish no earlier than 15 seconds. A probe that runs slowly can extend the session. It is *not* a bandwidth or penetration test.
- Host RX/TX data comes from **the Windows laptop's active network adapter counters**, not a router/AP. `powershell.exe` runs a constant command `Get-NetAdapter | ... | Get-NetAdapterStatistics`; no IP or user input is interpolated. Counter rates are computed from two or more timestamped samples ~5 seconds apart. No counters = `—`. Rates include all host traffic and are **not** internet upload/download speeds.
- No IDS/IPS capability, threats found, ports scanned, internet throughput benchmark, remote SNMP or fake speed values.

## Security & compatibility

- Agent remains bound to `127.0.0.1:4318` and validates original `X-CCFS-Agent` and local Origin controls.
- Only IPs in the existing `agent/targets.json` can be probed, with existing 4-second per-IP cooldown and 2-probe concurrency limits unchanged.
- Valid results append to the monitor repository using the existing `addObservation`, preserving the history limit. No DB migrations, user data exports, or schema changes.
- UI runs with existing dark/light themes, responsive layout, reduced motion and keyboard-focus controls.
- Telemetry endpoint is available only when updated local agent has been restarted. Unsupported PowerShell, permissions, and non-Windows platforms display Unavailable; no fabricated fallback.

## QA scenarios

1. At `#/network-monitor`, ensure the cyber header, Host Interface RX/TX, Deep Test Console and Historical Network Insights are visible.
2. With agent OFF, Deep Test disabled; host RX/TX shows `—` / Unavailable.
3. With permitted host online, Deep Test takes ~15 seconds; progress should never claim a result before a real probe returns.
4. Cancel at round 1 or 2; no further probes. Existing recorded samples remain in history. Confirm no exception in console.
5. An IP not in `agent/targets.json` is never probed.
6. Check standard `Check now` and `Check approved` buttons still work.
7. Restart `npm run monitor:agent`; wait two telemetry readings to see Mbps. Values represent the host adapter and may legitimately read zero.
8. Change Wi-Fi state and interface selection; unavailable or reset counters should not show stale measurements.
9. Check layout at 360, 400, 768, 1024 and 1440 CSS pixels, keyboard tab order, reduced-motion.
10. Verify root tests, build, lint and test the rollback on a copy before production.

## Rollback

Follow printed backup path and use installer `--rollback`. Never delete `.ccfs-backups` before full verification. A rollback is blocked when any modified file has changed since installation, so no new user edits are overwritten.
