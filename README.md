# CCFS Quick Tools — Fullscreen Focus Mode

## Install (Windows PowerShell)

1. Backup CCFS first.
2. Extract the ZIP.
3. Open PowerShell in the extracted folder.
4. Run:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm run build
npm test
npm run dev
```

No packages required. The installer patches only the `QuickToolsPage` section in `src/QuickTools.jsx` and adds `src/styles/quicktools-focus.css`. It preserves all eight original calculators/tools and backs up the file to `QuickTools.jsx.pre-fullscreen.bak`. The existing app sidebar remains present on the directory page, but is hidden by the full-viewport overlay while a tool is open.

Click a tool card to open it; click **Close tool** or press **Escape** to return to the list. The installed experience uses a full-viewport overlay, not the browser Fullscreen API.

If your local `src/QuickTools.jsx` structure differs from the public GitHub version, the installer intentionally fails instead of overwriting your changes. Do not copy `QuickToolsPage.replacement.jsx` as an entire standalone `QuickTools.jsx`: it is the replacement for the tail of your existing file, not the implementations for every calculator.
