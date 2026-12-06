# CCFS Maintenance 3.6.2 — Engineering Accuracy

This patch updates only Network Toolkit VLSM behavior and diagram-only cable reachability; it does not touch browser data, the Network Monitor agent, or saved diagrams.

## Install (Windows)

1. Stop Vite, and back up the CCFS project and data first.
2. Extract this ZIP and open PowerShell in its directory.
3. `py install.py "D:\Projects\Command Center\command-center"`
4. In the CCFS root, run `npm test`, `npm run lint`, `npm run build`, then `npm run dev`.

The installer checks expected source markers before making edits. It saves original source files as `*.pre-maint362.bak`. Re-running it avoids duplicate changes.

## VLSM

Each request line is `Name,hosts,LAN` or `Name,2,PTP`. The third field defaults to `LAN` for compatibility. Two-host LAN requests use /30; explicit two-endpoint PTP uses /31 (RFC 3021 scenario).

## Topology connectivity

Diagram cable-path checks exclude links when either endpoint interface is explicitly marked `down`. Even if a path exists, this **does not prove ICMP/IP connectivity**. VLANs, L3 routing, forwarding behavior, firewalls, STP, radio conditions and real network performance are not emulated.

## Limitations

Local device monitoring remains a separate real ICMP feature in Network Monitor. No device commands execute outside the browser simulation. Tests cannot replace a full browser and repository integration test.
