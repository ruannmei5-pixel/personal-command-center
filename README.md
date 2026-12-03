# Command Center

Personal productivity dashboard built with React 19 + Vite.

## Features

- Overview dashboard
- Task Manager
- Notes
- Calendar
- Quick Tools (Calculator, Focus Timer; more tools planned)
- Settings: Appearance, Profile, Notifications, Dashboard layout, Data & Backup, Privacy, Integrations (informational)

The AI Assistant page and the remaining Quick Tools are still in development.

## Run locally

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` start the dev server
- `npm run build` production build
- `npm run lint` run Oxlint
- `npm run preview` preview the production build

## Data storage

All data is stored in your browser's LocalStorage (keys prefixed with `cc-`).
Nothing is sent to a server. Use Settings, then Data & Backup, to export or restore a JSON backup.

Reminders (Settings, then Notifications) use browser notifications and only fire while the app is open in a tab.
