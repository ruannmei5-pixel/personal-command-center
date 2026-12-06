# CCFS Phase 2.6 — Widget Manager UI hotfix

Fixes: the Widget Manager used to increase the Dashboard header's height, pushing all widgets below the visible page. It is now a fixed, scrollable panel with a backdrop.

This hotfix also makes widget controls explicit and displays immediate feedback. Actual persistence still relies on the app's repository layer; verify by refreshing after a change.

## Install (Windows)

1. Export/backup your CCFS user data.
2. Open PowerShell in the extracted ZIP directory.
3. Run: `py scripts/install.py "D:\Projects\Command Center\command-center"` (adjust the path).
4. From the project directory, run `npm test`, `npm run build`, then `npm run dev`.
5. Refresh the browser. Open Customize widgets, turn off Task statistics, close the dialog, then refresh again.

Only WidgetManager.jsx and widget-manager.css are overwritten. Previous versions are saved as `.before-widget-fix.bak` files.
