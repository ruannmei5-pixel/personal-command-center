# CCFS — Sidebar Maintenance & Topology Designer Plus

A targeted patch for the CCFS codebase after Phase 3.2 and the grouped-sidebar update.

## Fixes

- Sidebar uses a flex column with **a scrollable navigation region** and a fixed profile footer; this prevents overlay with AI Assistant and removes the white scrollbar track.
- Model catalog: routers, switches, PCs, servers, APs, and a **diagram-only** Internet Cloud. Port lists are representative examples, **not verified inventory or router emulation**.
- Add device by type and model. Connect devices by clicking **Connect devices**, the first node, then the second node; free interfaces are assigned automatically.
- Click a connection line to change the source and destination interfaces and VLAN/connection label. Port collision checks protect existing links.
- Save and reopen diagrams with existing topologies repository. Old v1 diagrams are normalized to v2 with additional `modelId` and `gateway` fields. No change to database schema or underlying storage keys is required.
- Click a PC and **Open virtual PC**, or double-click a PC, to open a simulated terminal with `ipconfig` and `ping <IP or device name>`.
- Templates: Blank, Small Office LAN, Router Redundancy, Office + Internet Cloud; JSON/SVG/PNG import/export.

**Simulation limitation:** `ping` checks graph connectivity within the diagram only. It does not emit ICMP packets, emulate router configuration, test DNS, or verify VLAN/routing/firewall behaviour. Internet Cloud is a diagram symbol, not a real WAN link. To monitor actual devices, a trusted local backend/agent is required in a later phase.

## Install (Windows PowerShell)

1. Stop the Vite dev server (`Ctrl+C`) and export/backup any important CCFS data.
2. Extract this ZIP, open PowerShell **inside the extracted folder**.
3. Optional preview:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center" --dry-run
```

4. Install:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
npm run dev
```

Open `http://localhost:5173/#/network-topology`.

Backups have the suffix `.before-topology-plus.bak`. The patch is idempotent and touches only the targeted Sidebar, its CSS, and Topology files. If your version has significant local edits in those files, inspect the backups and diff carefully.

## Smoke test

- Scroll menu; profile remains visible at bottom and no white scrollbar appears.
- New diagram → choose Office + Internet; add router and switch; **Connect devices**, click the first and second devices.
- Click cable; edit ports; attempt to use an already occupied port (should show validation warning).
- Click PC → Open virtual PC → `ipconfig`, `ping 10.0.0.1`, `ping 1.1.1.1` (both simulated, based on diagram links).
- Save → refresh → reopen diagram; test JSON export/import and SVG/PNG exports.

## Tests

`node --test src/features/engineering/topology/__tests__/*.test.js`

No dependencies are added. Full browser testing on your local installation is still needed.
