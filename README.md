# CCFS Phase 3.5 — Network Monitor (real local agent, explicit allowlist)

Installs a dedicated React Network Monitor screen, persistent manual inventory/history, and an **optional, opt-in local ICMP agent**. The UI NEVER invents live results. If the agent is offline, no device is presented as currently online.

## Requirements

- Your existing CCFS React/Vite project through Phase 3.4.
- Node.js compatible with your project's Vite version (typically Node 22.12+).
- Windows or Linux with the system `ping` command.
- Network devices that **you own or are authorized to monitor**.

## Install on Windows

1. Back up CCFS data (Settings → Export) and commit/save your project before patching.
2. Extract this ZIP; open PowerShell in the extracted `ccfs-phase3-5` folder.
3. Run:

   ```powershell
   py scripts/install.py "D:\Projects\Command Center\command-center"
   ```

4. In your project root, run:

   ```powershell
   npm test
   npm run lint
   npm run build
   ```

5. Edit **`agent/targets.json`** and explicitly list only private/loopback IPv4 addresses of devices you are authorized to monitor, e.g. `"allowedIPv4": ["127.0.0.1", "192.168.1.1"]`. The file begins with `127.0.0.1` only. The agent reads the file before each request; no restart is necessary.
6. Open two separate PowerShell terminals in the project folder:

   Terminal 1:
   ```powershell
   npm run monitor:agent
   ```

   Terminal 2:
   ```powershell
   npm run dev
   ```

7. Open `http://localhost:5173/#/network-monitor`. Add an inventory entry with the same IPv4 address you approved in `targets.json`. Press **Refresh agent**, then **Check now** or **Check approved**.

## Architecture

- Frontend inventory and up to 60 ICMP results per device: `cc-monitors` repository collection (LocalStorage or IndexedDB).
- IndexedDB version upgraded to 5 to create `monitors` object store without clearing existing stores.
- Settings backup/export includes monitored device inventory and history for LocalStorage-based backups.
- Agent: `agent/monitor-agent.mjs`, listens **127.0.0.1:4318** only; Vite dev-server proxies `/api/monitor` to that address.
- Only explicit IP literals in `agent/targets.json` can be probed. Public or multicast addresses, hostnames, CIDR ranges and network scans are refused. Agent imposes 4-second per-target cooldown, maximum 2 concurrent checks, and process timeouts. The agent uses the OS `ping` executable via `spawn` with `shell:false`.
- No device credentials, SNMP, SSH, passwords, firewall changes, or arbitrary command execution.
- Agent performs checks only when the user clicks **Check now**/**Check approved**; no hidden background scanner.
- History is actual attempted ICMP observations, *not* proof of device uptime. Firewalls can block ICMP. Latest status is considered current for only two minutes, and only while the agent responds.
- **Production note:** Vite proxy only exists in dev mode. A deployed static site needs a trusted local reverse proxy/agent integration; without it the app correctly shows Agent Offline.

## Troubleshooting

- `Agent Offline`: ensure `npm run monitor:agent` is running; restart `npm run dev` after Vite config changes; ensure port 4318 isn't already occupied.
- `Not approved`: add the exact IPv4 in `agent/targets.json` and click Refresh agent.
- `No ICMP reply`: target may be offline or its firewall may block ping; don't assume that it's down.
- Ping binary missing or output unrecognized: agent responds with an error and does not store a fabricated result.
- If upgrading with IndexedDB tabs open, close other CCFS tabs and refresh after the version bump.
- The bundled tests use synthetic fixtures only to validate parsers and storage. The **monitor UI never displays those fixtures**.

## File changes

New: `src/features/engineering/monitor/`, `agent/`. Patched existing: `AppShell.jsx`, `collections.js`, `schemas.js`, `indexedDbAdapter.js`, `backup.js`, `vite.config.js`, `package.json` (and `routes.js` only if needed).

Backup copies of modified source files end in `.pre-phase35.bak`. The installer is idempotent and preserves existing `agent/targets.json` on reinstallation. The installer cannot change the user's active web app or GitHub branch remotely; it patches only the local project path provided.

## Phase 3 acceptance summary

- Inventory: manual entry with strict private IPv4 validation.
- Availability: measured real ICMP responsiveness only (not fictional online status).
- Latency / packet loss: parsed from real OS ping output; failures are shown as errors rather than guessed metrics.
- History: stored in CCFS repository and viewable as a chart/table.
- No arbitrary network scans or unrestricted command execution.
