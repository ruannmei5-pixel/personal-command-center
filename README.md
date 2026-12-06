# CCFS Topology Designer — Guided Cables + Device Terminal

This is an **incremental patch**, not a replacement for CCFS. Install **Phase 3.2 Network Topology Designer** and the previous **Sidebar + Topology Plus** update first.

## New features

- **Cable Connection Assistant** with 3 visible steps, cable plug icon on each device, and free-port dropdowns for source/target before confirming. Shows connected link interfaces, blocks occupied ports, and supports Esc to cancel.
- **Simulated Device Terminal** for Router, Switch, PC, Server, Access Point and Internet Cloud. Double-click a device, or select it and click **Open device terminal** in Properties.
- Terminal can edit device name, primary IPv4 label, gateway label, VLAN label, and per-interface IP/VLAN/up-down **diagram settings**. It can list model interfaces and links, and simulate a cable-path check with `ping`.
- Saved diagram JSON includes new per-interface configuration, while existing saved topologies remain compatible.

**Important:** This is an offline diagram simulator; it does not establish SSH/WinBox sessions, run RouterOS/Cisco/Linux commands, perform real ICMP ping, implement packet forwarding or VLAN/routing/firewall behavior, or provide real Internet connectivity. Terminal commands use a small **CCFS-specific vocabulary** and must not be pasted into live network equipment.

## Install (PowerShell / Windows)

1. Back up CCFS project and export any important diagrams.
2. Extract this ZIP, open PowerShell in the extracted `ccfs-topology-terminal-upgrade` folder.
3. Stop the dev server (`Ctrl + C`).
4. Check changes first: `py scripts/install.py "D:\Projects\Command Center\command-center" --dry-run`.
5. Install: `py scripts/install.py "D:\Projects\Command Center\command-center"`.
6. From the CCFS project root run `npm test`, `npm run lint`, `npm run build`, `npm run dev`.
7. Visit `http://localhost:5173/#/network-topology`.

Existing changed files receive `.pre-guided-terminal.bak` backups; installer only copies the 6 listed topology files, not the rest of CCFS. Re-running is safe; no data gets reset. Adjust the path to your actual project.

## Guided cabling

- New diagram, add two devices or choose a template.
- Click **Connect devices** or the plug icon at a device's top-right.
- Choose source device and destination device on the canvas.
- Pick two free ports in the bar, then click **Connect cable**.
- Click the cable line to edit VLAN/label or remove it. The current model supports one cable per device pair (not parallel links between the same two nodes).

## Terminal quick reference

```text
help
show status
show interfaces
show links
show running-config
ipconfig
set hostname Router-TJKT
set ip 192.168.10.1/24
set gateway 192.168.10.254
set vlan 10
set interface ether1 ip 10.0.0.1/30
set interface ether1 vlan 10
set interface ether1 state down
set interface ether1 state up
ping 192.168.10.10
clear
```

To clear values use `none`, for example `set ip none` or `set interface ether1 vlan none`. Port names depend on the selected device model. **Press Save in the main editor after a terminal change.** A green path result means devices are connected by cable in the diagram; it does not prove IP connectivity.

## Tests and limitations

`node --test src/features/engineering/topology/__tests__/*.test.js` checks cabling, terminal parsing, validation, JSON round-tripping, and backwards compatibility. Run the full CCFS build on your machine before deciding it is ready for production. For real device configuration or real ping, a separate authenticated local agent/backend with explicit user authorization is needed.
