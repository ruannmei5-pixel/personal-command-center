# CCFS AI Usage Analytics visibility hotfix (CSS only)

Hotfix for Phase 5.5.3 where the Analytics component exists in the DOM but is not visible between AI Health Monitor and Privacy Controls.

Changes only `src/features/ai/ai-focus-layout.css`, appending scoped rules. It **does not** alter JSX, chat, backend, databases, metrics or the contents of `ai-usage-analytics.css`.

## Install (PowerShell)

Extract ZIP fully and open PowerShell in folder `ccfs-usage-css-hotfix`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm run build
npm run lint
```

Only run install if the first command displays `CHECK OK`.

Then open AI Assistant > AI Provider, press Ctrl+Shift+R, and locate **AI Usage Analytics** directly below AI Health Monitor. Click its heading to expand metrics. Browser DevTools (F12) narrows page width; close DevTools to check regular layout.

## Backup and restore

Installer displays full `.ccfs-backups/ai-usage-css-*` backup directory. If something is wrong, stop Vite and copy **only** the saved `src/features/ai/ai-focus-layout.css` from that backup over the project original. Do not remove unrelated new work.

## Limitations

CSS addresses visibility/order of an already mounted Analytics component. It cannot repair a JavaScript runtime crash or prove which existing selector caused the hidden panel. On unknown local code, installer refuses to edit. Dashboard still tracks the current browser tab only.
