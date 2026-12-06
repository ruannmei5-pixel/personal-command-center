# CCFS Maintenance 3.6.1 — Data Integrity (safe patch)

## Included
- Fix Calendar `normEvent` to retain description, project, repeat, repeatUntil and reminder through backup import/export normalization.
- Include repository-backed `cc-widgets` in legacy LocalStorage JSON backup.
- **Prevent misleading backups/restores when IndexedDB is active.** The existing backup UI only reads/writes LocalStorage. These operations are disabled on IndexedDB until a repository-aware backup flow is implemented. This patch intentionally does not migrate or erase any IndexedDB data.
- Abort import if the requested pre-import safety backup fails.
- Add five automated regression tests.

## Install (PowerShell)
1. Commit changes and preserve a copy of the CCFS project / data before installation. Stop `npm run dev`.
2. Extract ZIP and run `py install.py "D:\Projects\Command Center\command-center"` from extracted directory.
3. In CCFS folder run `npm test`, `npm run lint`, `npm run build`, `npm run dev`.
4. Test calendar recurring event + reminder with the currently selected storage backend. Test export/import only using disposable test data on LocalStorage. Never test destructive restore on your only copy.

## Notes
- Each changed source is backed up as `.pre-maint361.bak` before modification. Installer can be rerun safely.
- No user data is deleted or modified by the installer.
- **This is not a complete IndexedDB backup solution.** A future patch must export/import directly from the active repositories and handle versioned restore atomically.
- `applyPlan` for legacy LocalStorage remains nontransactional across multiple keys; avoid large restore operations until further maintenance.
- This patch assumes the current CCFS repository files and fails rather than guessing when an anchor has changed.
