# CCFS — AI Focus Layout + Task Insights Repair v3

This repairs the previous installer error:

`INSTALL BLOCKED: Phase 5.4.6 Task Import marker missing`

**What changed:** The preflight now validates the live `Tasks` collection and the `AI Assistant` route separately, tolerates whitespace/prop order, preserves existing Task Import wiring, and adds missing `tasks`, `setTasks`, or `dataReady` props ONLY when they can be derived safely from `AppShell`. It refuses unknown bindings and incomplete Task Import when that feature is present. A comment marker is NOT treated as proof of installation. A complete ZIP extraction (including `payload/`) is mandatory; isolated `install.py` copies are refused.

The installer also adds a focused AI Assistant layout: toggle Chat History and AI Provider, collapse Knowledge Access and Smart Context, show Task Insights on demand. It preserves existing chat, provider, planning, task-import, Mermaid, and topology-zoom components. It changes source files only, no task data or PostgreSQL migrations.

## Windows installation

1. Back up your CCFS user data from the app (separately from code backups).
2. Extract the **entire ZIP** to a folder, for example `%USERPROFILE%\\Downloads\\ccfs-ai-focus-repair-547b`.
3. Open PowerShell in the **extracted folder**, not in your project folder. Check that both `install.py` and `payload` are present:

```powershell
Get-ChildItem .\install.py, .\payload
py .\install.py "D:\Projects\Command Center\command-center" --check
```

4. Only if `CHECK OK` appears, install:

```powershell
py .\install.py "D:\Projects\Command Center\command-center"
```

5. Run tests from your CCFS project directory:

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.task-insights.spec.mjs
npm run build
npm run lint
```

6. Restart your existing Vite server, open `http://localhost:5173/#/ai-assistant`, hard-refresh using `Ctrl+Shift+R`. The toolbar above chat has `Chat History`, `AI Provider`, and `Task Insights`; click the last one to see the read-only panel.

7. Confirm existing chats remain, Smart Context and Task Import still work, and Tasks & Projects count stays unchanged unless you explicitly import a task.

## Rollback and troubleshooting

On success the installer prints a code-backup path in `.ccfs-backups/ai-focus-547-*`. It backs up only overwritten code. If `INSTALL BLOCKED` persists, do not force install and do not copy files manually; inspect the exact error, since your local `AIAssistantUnifiedPage.jsx` may differ from the tested structure.

An additional offline installer test is provided:

```powershell
py .\smoke_test.py
```

These are fixture tests, not proof that the real Windows build/browser integration succeeds. `npm run build`, `npm run lint` and browser acceptance are mandatory.

## V3 compatibility notes

The previous V2 required the exact `CCFS_PHASE_5_4_6` comment; it is no longer required. The new preflight checks actual JSX structure. Where Task Import controls exist, the installer verifies their import, panel, and review button are all present. If Task Import is genuinely absent, Task Insights can be added independently without falsely claiming Task Import exists. All previous code is preserved. A failed check makes no changes.

The installer does not validate or reset the user database, and a successful check is not evidence of full production compatibility. Back up app data and run tests/build/lint on your real project.
