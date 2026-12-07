# Phase 6.2 — Daily Focus & Smart Workspace

The Daily Focus panel appears on **Overview** beneath Widget Manager controls. It provides real counts from Tasks and today's Calendar events. Deadline buckets: overdue, today, next 7 days, no deadline and later. Completed tasks are excluded. It never invents results.

- Filter queue by due date, choose a focus task via the pin button, or remove the focus.
- Focus preference is **browser-only** in `localStorage` key `ccfs:daily-focus:v1` with task ID and local calendar date; it does **not sync to PostgreSQL** and resets when date changes. It never updates Tasks records.
- **Buka Tasks** and **Buka Calendar** route to the actual pages; the panel does not claim to open specific record details.
- Shows at most 8 tasks and 6 agenda entries, plus links to the full pages.
- Animation respects Settings > Animation style and OS `prefers-reduced-motion`.
- The panel doesn't alter migrations, network access, auth, AI, or the PWA service worker.

## Smoke check

1. Open Overview with no tasks: empty state visible and counts zero.
2. Create 1 task with deadline today in Tasks, reopen Overview: today's count increases.
3. Pin it, reload: stays pinned today (same browser); switching to another day invalidates preference.
4. Verify `Buka Tasks` and `Buka Calendar` navigate to corresponding pages.
5. In Settings choose Off or Reduce Motion and verify transitions stop.
6. Verify dark theme, 390px mobile width and keyboard Tab navigation.
7. Run `node --test checks/ux.daily-focus.spec.mjs`, `npm run build`, `npm run lint`.

Known limitations: the focus selection is a local preference, not synced across devices; no background reminders; no task mutation by the panel. Lint errors elsewhere may still need remediation. No release certification implied.
