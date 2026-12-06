# CCFS Phase 3.1 — Network Toolkit

Adds a **Network Toolkit** item to CCFS sidebar and command palette global page search (`ROUTES`), without replacing the existing Quick Tools, Tasks, Notes, Calendar, or Settings code.

## Installation (Windows)
1. Back up your repository and export data before changing source code.
2. Extract this ZIP.
3. In the extracted directory, run: `py scripts/install.py "D:\Projects\Command Center\command-center"` (adjust your folder).
4. In CCFS run: `npm test`, `npm run lint`, `npm run build`, then `npm run dev`.
5. Open `http://localhost:5173/#/network-toolkit` or use the sidebar / DevTools CFS search.

The installer checks insertion points before writing and creates `.pre-phase31.bak` backups of modified files. It is repeatable; rerunning does not insert duplicate routes or imports.

## Included
- IPv4 subnet/CIDR, /31 and /32, prefix mask, range and CIDR summarization.
- VLSM allocation sorted by required capacity; assumes /31 for 2-host point-to-point links.
- IPv6 validation, compression, expansion, prefix, classification. IPv4-embedded and zone ID intentionally unsupported (clear error).
- MAC formatting, bandwidth transfer estimates, TCP MSS with adjustable encapsulation overhead.
- DNS lookup with Cloudflare DNS-over-HTTPS JSON endpoint (external dependency, errors surfaced; no fake data).
- Searchable network reference covering ranges, ports, protocol numbers, OSI, TCP/IP, VLAN and routing.
- Pure modules and Node tests with edge cases.

## Safety and limitations
- Read-only calculators. Nothing configures network devices.
- IP results are calculations, **not discovery or monitoring**.
- DNS names are sent to Cloudflare when Lookup is requested. A browser may block network requests; the UI reports errors.
- MTU/MSS is a reference using minimum IP and TCP headers; actual stacks/encapsulation and PMTUD vary.
- Existing Quick Tools remain available separately.

## Phase 3 roadmap
3.1 Network Toolkit (this package); 3.2 Network Topology Designer; 3.3 Network Configuration Library; 3.4 Developer Tools; 3.5 Network Monitor architecture (requires actual local agent/backend for live results).
