# Architecture

Command Center is a React 19 + Vite single-page app that works fully offline. Data lives in the browser.
This document describes the structure introduced in Phase 1.

## Folder layout

```
src/
  main.jsx                 Entry: runs the storage schema migration, then renders <App/>
  App.jsx                  Root: ErrorBoundary > DataProvider > AppShell
  app/
    AppShell.jsx           Layout, theme/accent/zoom effects, shortcuts, page switch, storage banners
    DataProvider.jsx       Provides the data layer (repositories) to the app
    DataContext.js         React context for the data layer
    routes.js              Route table (pure data/functions, unit-tested)
    navigation.js          Route table + icons for the sidebar
  components/
    layout/                Sidebar, Header
    feedback/              LoadingState, ErrorState, ErrorBoundary, Banner
    common/                Small shared controls (CopyButton, RadioGroup, Switch)
  features/                One folder per page/feature
    dashboard/ tasks/ notes/ calendar/ placeholder/
    quick-tools/ settings/   (modular versions; see "Known state" below)
  hooks/
    useCollection.js       Async load + queued write-through for one collection
    useWorkspaceData.js    tasks + notes + events together, with one combined status
    useHashRoute.js        Current route from the URL hash
    useDataLayer.js        Access the data layer
    useLocalStorage.js     Sync preference state (LocalStorage)
    useClock.js, ...
  services/
    storage/               See docs/storage.md
    backup.js, preferences.js, notifications.js, reminders.js
```

Layering rule: **UI -> hooks -> repositories -> adapters.** Pages never touch LocalStorage or IndexedDB directly.

## Routing

Hash routing (`#/tasks`). It needs no server configuration, supports the Back button and bookmarks.

- `app/routes.js` is the single source of truth: id, path, navigation group, `needsData`, shortcut order.
- Page ids are the names the app already used (`Overview`, `Tasks`, ...), so the saved `startPage` setting and
  the Alt+1..7 shortcuts keep working. A test asserts that the route order equals the saved shortcut list.
- An empty or unknown hash opens the user's **start page**; the resolved page is written into the URL without
  adding a history entry. A hash that names a page always wins over the start page (so reloading stays on the page).
- Calendar, Quick Tools and Settings are code-split and loaded on demand (`React.lazy` + `Suspense`).

## Loading and error handling

| Situation | Behaviour |
|---|---|
| Collections still loading | `LoadingState` in the page area (sidebar/header stay visible) |
| A collection fails to load | `ErrorState` with a retry button. **Nothing is written** until a load succeeds, so a read error can never overwrite stored data |
| A page throws while rendering | `ErrorBoundary` shows an error state for that page only; navigating elsewhere clears it |
| The whole app throws | Full-screen boundary with a reload button |
| Storage blocked or full | Banner; the app keeps working in memory and tells the user to export a backup |
| Last save failed | Error banner |
| Migration failed / data from a newer version | Banner (data is untouched, see docs/storage.md) |
| IndexedDB selected but unusable | Falls back to LocalStorage and says why |

## Testing

```bash
npm test        # node --test: storage, migrations, data layer, routes (no extra dependencies)
npm run lint
npm run build
```

Tests use Node's built-in runner so Phase 1 adds no dependency. The IndexedDB adapter shares the same
contract suite (`services/storage/__tests__/repositoryContract.js`) as the other adapters; Node has no IndexedDB, so
that suite must be run in a browser (or with `fake-indexeddb`, a good dev-dependency to add in Phase 2).

## Known state / deliberately not done in Phase 1

- `src/QuickTools.jsx` and `src/Settings.jsx` (the versions in use) are still the original files. The modular
  `features/quick-tools` and `features/settings` exist but are not wired in: their preference schema conflicts with
  the `cc-settings` shape the live app uses, which needs its own migration.
- The live Settings page reads and writes backups straight from LocalStorage. That is correct for the default
  backend, and is the reason IndexedDB is not selectable from the UI yet.
- Remote synchronization is not implemented or enabled.
