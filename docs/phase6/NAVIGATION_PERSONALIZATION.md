# Phase 6.3 — Workspace Navigation & Personalization

## New behavior

- Search for a destination directly in the grouped sidebar. This filters *only existing routes*, and does not search private task/note contents.
- Star up to six sidebar destinations. Favorites are stored under `cc-settings` and covered by Settings' regular JSON backup (when that backup includes `cc-settings`).
- See up to five recently visited destinations; this is **sessionStorage**, scoped to the current browser tab/session. It is intentionally NOT synced or included in normal backup.
- Settings > Workspace: Compact sidebar, display Favorites, display Recents, clear favorite list. Default sidebar remains expanded and familiar.
- All labels remain visible in compact layout. Sidebar search and star buttons are focusable, keyboard accessible, and have clear labels.
- No changes to Tasks, Notes, Events, AI conversation history, database, or sync APIs.

## Manual QA

1. Search `network`, choose Network Monitor, confirm route changes.
2. Click star on Analytics or Notes, navigate to another page, confirm Favorites is still visible; reload, verify star persists.
3. Toggle Compact sidebar in Settings > Workspace and inspect at desktop and mobile widths.
4. Toggle Recent pages off and on; verify only visits from the current browser session appear.
5. Use Tab/Shift+Tab and Enter/Space on search, pinned links, and star buttons.
6. Confirm existing Command Palette (Ctrl+K) still works.
7. Check no reordering of main navigation, no lost profile sidebar, and no layout clipping.

## Limits

- Recents are tab/session-local, not account-wide; favorites are local settings subject to user's existing settings backup/sync behavior.
- Search matches route title and navigation group only.
- The mobile sidebar remains the pre-existing off-canvas menu; this phase does not replace its behavior.
- Build and full responsive smoke tests must be run on the actual Windows project.
