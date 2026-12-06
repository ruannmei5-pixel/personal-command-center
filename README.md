# CCFS Phase 2.6 — Widget Manager + DevTools CFS

## Requirements
Previously installed CCFS Phase 2.1 through 2.5. Works with the repository layout checked on Dec 6, 2026.

## Install on Windows
1. Export a backup of important CCFS data and commit the project (recommended).
2. Extract this zip, open PowerShell inside the extracted `ccfs-phase2-6` folder.
3. Run: `py scripts/install.py "D:\Projects\Command Center\command-center"` (replace the path with your real CCFS project path).
4. From your CCFS folder run `npm test`, `npm run lint`, `npm run build`, then `npm run dev`.
5. In Overview, click **Customize widgets**. Toggle, move, configure, reset, then refresh.
6. Press **Ctrl + K** for **DevTools CFS** (CCFS's own Command Palette).

## What changes
- `DashboardPage.jsx` replaced with widget-aware dashboard. Previous version backed up with `.pre-phase26.bak`.
- Widget Manager and model added under `src/features/dashboard/`.
- `widgets` collection added to existing repository layer; saved locally as `cc-widgets` (LocalStorage backend) or in IndexedDB version 2.
- `AppShell.jsx` wires the widgets repository and mounts the existing Command Palette (previously absent).
- `vite.config.js` disables Vite DevTools (`devtools: false`) to prevent shortcut conflicts.
- Palette label changes to **DevTools CFS**.
- Old widget switches in Settings removed to avoid competing state; widget controls now live in Overview.

## Important notes
- The Vite overlay is a development-only feature; disabling it does **not** remove CCFS functionality.
- Browsers / extensions may still reserve `Ctrl + K`; there is also a visible launcher at the bottom right.
- `cc-widgets` is added to the legacy local backup key list, but a LocalStorage-only backup does not export data held solely in IndexedDB. Verify your chosen backend before relying on backup.
- No existing task, note, activity, or calendar records are intentionally modified by the installer.
- This package does not include a Playwright end-to-end test. Verify UI in a browser after install.
