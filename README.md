# CCFS Phase 5.5.4 — Smart Notifications

Scope: **Tasks & Projects** only. No changes to AI Assistant, AppShell, backend, PostgreSQL, or existing task data.

## What is included
- Collapsible Smart Notifications panel under the Tasks summary.
- Overdue, due today, and approaching deadlines (0/1/3/7 days).
- Optional system desktop notifications, **only after clicking Enable and Send digest**. No periodic popups, no secret browser permission prompts.
- No background notifications when CCFS/Tasks page is closed. The page checks the local date every 60 seconds only while open.
- Browser localStorage stores the small window/enable setting, never task content. No AI or network calls for reminders.
- Read-only; no changes to tasks.

## Windows PowerShell installation
From the **fully extracted installer directory**:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
```

Run the second command **only after CHECK OK**. The first command makes no changes. An existing conflicting installation is refused. A copy of TasksPage.jsx is saved under `.ccfs-backups/smart-notifications-554-...` before edits.

## Verify

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.smart-notifications.spec.mjs
npm run build
npm run lint
```

Open `http://localhost:5173/#/tasks` and expand **Smart Notifications**. Try a task due today, a completed task, and a task due in a week. Choose the lookahead window and explicitly enable desktop notifications only if wanted.

## Limitations
- Desktop delivery is one-time, manually triggered per task/deadline while Tasks is mounted. A digest does not expose task titles to OS notifications; it only states counts.
- Browser permission and OS settings may prevent desktop delivery. No email, WhatsApp, FCM, service worker, or background push.
- This is not a notification guarantee while the page is closed.

## Rollback
Copy the saved `TasksPage.jsx` from the printed `.ccfs-backups` directory back to `src/features/tasks/TasksPage.jsx`; the new component files can be left unused or deleted. Back up your working tree before installation when possible.
