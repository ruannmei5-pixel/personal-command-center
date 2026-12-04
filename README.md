# Command Center

Personal productivity dashboard built with React 19 + Vite.

## Features

- Overview dashboard
- Task Manager
- Notes
- Calendar
- Quick Tools (Calculator, Focus Timer; more tools planned)
- Settings: Profile & Greeting, Appearance, Workspace, Quick Tools, Data & Backup, Keyboard Shortcuts, About

The AI Assistant page and the remaining Quick Tools are still in development.

## Run locally

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` start the dev server
- `npm test` run the storage, migration, data-layer and routing tests (Node's built-in runner)
- `npm run build` production build
- `npm run lint` run Oxlint
- `npm run preview` preview the production build

## Architecture

See [docs/architecture.md](docs/architecture.md) (structure, routing, loading/error handling) and
[docs/storage.md](docs/storage.md) (repositories, schema versioning, migrations, snapshots).
Pages are reachable by URL (`#/tasks`, `#/calendar`, ...).

## Data storage

All data is stored in your browser's LocalStorage (keys prefixed with `cc-`).
Storage access is asynchronous and goes through repositories; IndexedDB support is implemented but not enabled yet.
On upgrade a verified snapshot of your data is saved first (`cc-backup-*`).
Nothing is sent to a server. Use Settings, then Data & Backup, to export or restore a JSON backup.

The modular `features/settings` (Notifications, Dashboard layout, Privacy, Integrations) and `features/quick-tools` code exists in the repo but is not wired in yet; see docs/architecture.md.
