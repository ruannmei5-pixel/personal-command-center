# CCFS Phase 2.5 — Activity Center

Additive integration for CCFS React/Vite. The installer modifies only integration points in:
`AppShell.jsx`, `routes.js`, `navigation.js`, `useWorkspaceData.js`, `collections.js`, `schemas.js`, `indexedDbAdapter.js`, and `backup.js`. It adds `src/features/activity-center/*`.

## Install (Windows PowerShell)
1. Export your CCFS backup and commit your local changes before upgrading.
2. Extract ZIP, then run from extracted folder:
   `py scripts/install.py "D:\Projects\Command Center\command-center"`
3. From your existing CCFS project: `npm test`, `npm run lint`, `npm run build`, `npm run dev`.
4. Open **Activity** in the sidebar; create/edit/complete a task, edit a note, or add an event. Refresh and confirm the timeline remains.

## Behavior
- Activity events are inferred from snapshot changes after repository hydration, not button clicks. This avoids double logging the initial load.
- Tracks created, updated, deleted; task completed/reopened. Records ID references, title, project, and timestamp but **not** note content.
- Keeps the latest 500 actions to control local storage usage.
- Timeline filters by domain/action/search. Clicking a title opens its relevant *page*, not a selected item.
- Clear history with confirmation. Existing history predating installation is not reconstructed.
- Data stored in `activity` repository (`cc-activity` on local backend). IndexedDB schema upgraded from v1 to v2 to add object store. Existing task/note/event stores are preserved.
- Activity is included in CCFS JSON backups with its own validator.
- Quick Tools and Settings are not modified.
- The Vite DevTools palette shown in your screenshot belongs to the dev tooling, not CCFS. Disable or rebind Vite DevTools' conflicting shortcut in development if it intercepts Ctrl+K.

## Known limitations
- Activity writes are asynchronous through useCollection; an abrupt tab closure before persistence may lose recent entries.
- The tracker detects changes in the current app session only; no cross-tab synchronization.
- Group edits/imports may generate many entries; the history is capped to 500.
- The repository app version may differ from the code you've installed locally; the installer stops safely if expected integration points do not match.
