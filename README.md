# CCFS Settings Polish — Phase 4 UI

Changes **only** the presentation of Settings and Account & Sync. Existing login modal, auth, IndexedDB journal, backend and user data are not modified.

## Installation (Windows PowerShell)

From the extracted `ccfs-settings-polish` folder:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Then from the CCFS repository root:

```powershell
npm run build
npm test
npm run lint
npm run dev
```

A timestamped source-code backup is created in the repository. Keep `ccfs-settings-ui-backup-*/` out of Git commits.

## What changes
- Compact headings and evenly spaced Settings tabs
- Account status card beside account actions on wide displays
- Responsive single-column layout on smaller windows
- Consistent card spacing, buttons and contrast

## What does not change
- Login/authentication logic
- Database, synchronization queue, conflict resolution
- Account backup or local-only mode

If the preflight fails, don't force install; your local Settings.jsx differs from the expected Phase 4 structure.
