# CCFS Phase 3.3 — Network Configuration Library

This package adds a **Configuration Library** page to the Engineering section of the existing Command Center For Yours Self (CCFS) application.

## Included features

- 21 built-in educational RouterOS v6/v7 examples for bridge, VLAN, DHCP, NAT, firewall, static routing, OSPF, BGP, VRRP, VPN and troubleshooting
- Search by title, code content, category and tags, plus filters for firmware version, source and tags
- Copy command blocks to clipboard (manual copying only)
- Create, edit, duplicate and delete personal configuration entries
- Entries persist to `configs` repository using the app's selected LocalStorage/IndexedDB backend
- User entries participate in the LocalStorage JSON backup mechanism; built-ins stay separate and read-only
- Responsive light/dark layout, informative empty/error states
- No device connection, SSH, Telnet, or automatic execution

## Install (Windows)

1. Back up your project and export your CCFS user data. Stop Vite (`Ctrl + C`).
2. Extract this ZIP and open PowerShell in the extracted `ccfs-phase3-3` folder.
3. Run:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
npm run dev
```

4. Open `http://localhost:5173/#/configuration-library` or click **Configuration Library** under Engineering.

The installer adds `configs` to `src/services/storage/collections.js`, exports its schema in `schemas.js`, adds `cc-configs` to the backup list, bumps the IndexedDB database version to at least 4, and registers the React page in `AppShell.jsx`. Existing data is not erased. It creates `.pre-phase33.bak` copies of modified app files.

## Important scope notes

- These snippets are *educational references*, not guaranteed production-ready or complete router configurations. RouterOS v7 and v6 differ, and v7 minor releases sometimes change routing menus. Review official MikroTik docs and your exact device/version before using in your own lab or managed network.
- Never store router credentials, private keys or access tokens in the library. Snippets are saved as plain text locally, which is not secret storage.
- The built-in snippets are authored CCFS examples. The library does not fetch executable commands from the internet.
- This phase does not connect to routers. It will **never automatically execute** saved configurations.
- The existing app's LocalStorage backup flow does not necessarily include data stored exclusively in IndexedDB: if you use IndexedDB backend, also preserve database data or export user entries through an appropriate storage-aware backup strategy (future maintenance work).

## Files

```
src/features/engineering/config-library/
  ConfigurationLibraryPage.jsx
  configuration-library.css
  configModel.js
  builtins.js
  __tests__/configModel.test.js
scripts/install.py
```

## Tests

Run the standalone model test without dependencies:

```bash
node --test src/features/engineering/config-library/__tests__/configModel.test.js
```

Then run the full CCFS tests and build in your project.
