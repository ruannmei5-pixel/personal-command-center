# CCFS Phase 2.3 — Advanced Calendar

Adds Day / Week / Month / Agenda views, event CRUD, recurring series (daily/weekly/monthly), optional occurrence end dates, project links (by name), editable descriptions, task deadline scheduling and browser notification reminders.

## Install on Windows

1. **Back up your project and export CCFS user data first.** This patch is designed for CCFS after Phase 2.1 & 2.2.
2. Extract the ZIP anywhere. Do **not** blindly replace your whole `src` folder.
3. In PowerShell or VS Code terminal, run:

   `py "C:\path\to\ccfs-phase2-3\scripts\install.py" "C:\path\to\command-center"`

   (use `python` instead of `py` if needed; replace both paths)
4. From the existing project directory run `npm test`, `npm run lint`, `npm run build`, then `npm run dev`.
5. Open Calendar from the left sidebar. Any modified existing files are backed up as `*.pre-phase23.bak`.

## File changes
- `src/features/calendar/CalendarPage.jsx` — replaces Calendar UI (original is backed up).
- `src/features/calendar/calendarModel.js` — pure recurrence/date logic.
- `src/features/calendar/advanced-calendar.css` — scoped responsive CSS.
- `src/features/calendar/__tests__/calendarModel.test.js` — six tests.
- `src/app/AppShell.jsx` — **only** passes existing `setTasks` into CalendarPage.
- `src/services/storage/schemas.js` — **only** replaces the `normEvent` function while preserving `normTask` and `normNote` from previous phases. Normalizing backups then retains advanced event data.

## Known limits
- Notification reminders run only while Calendar is open and the browser permits notifications; they are not background OS notifications or reliable when the browser is closed/suspended.
- Recurring-event editing/deletion applies to the **entire series**, not one occurrence. Monthly dates are clamped to each month's last day.
- Project relationship uses a project **name**, not a project ID. No event-to-task ID linkage beyond task deadlines.
- No drag-and-drop, invitations, or time-zone-specific scheduling. Recurrence expansion has a safety cap of 10,000 iterations and is designed for ordinary calendars.
- This patch keeps existing repository-managed `events` and `tasks`, rather than adding a second state store. The actual browser UI integration must be tested locally.
