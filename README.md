# CCFS AI Focus UI + Task Insights Repair

Target: **Phase 5.4.6 installed**. This package corrects the Phase 5.4.7 mounting mismatch without altering Task Import, task data, PostgreSQL, or AI providers.

## What's fixed

- **Task Insights** explicitly accessible from a toolbar button. It opens a read-only local progress panel including deadlines, unfinished dependencies, priorities and optional *review-before-send* AI summary.
- **Knowledge Access** collapsed by default, but permissions remain available.
- **Chat History** and **AI Provider** hidden by default and can be shown independently, so the chat gets most of the screen.
- **Smart Context** folds into a compact section. Approved sources are still displayed outside the fold for review.
- Keeps Task Planning, Task Import, Markdown/Mermaid, Topology Zoom, and provider status functionality.

## Install safely (PowerShell)

1. Export a user-data backup from CCFS Settings first (installer backs up **code**, not personal data). Stop Vite so old cached chunks don't confuse verification.
2. Extract ZIP and open PowerShell **inside this folder**:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Run the second command **only** after `CHECK OK`. The installer only modifies `src/features/ai/AIAssistantUnifiedPage.jsx` and writes new components, styles and one unit-test file. It **requires** the exact task props from Phase 5.4.6 and refuses unknown or conflicting changes. Existing files are never silently overwritten.

3. Test from CCFS project root:

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.task-insights.spec.mjs
npm run build
npm run lint
npm run dev -- --port 5173 --strictPort
```

4. Browser verification:

- Go to `http://localhost:5173/#/ai-assistant`, hard-refresh using `Ctrl+Shift+R`.
- Toolbar appears above the chat: `Chat History`, `AI Provider`, `Task Insights`.
- Open **Task Insights**. Metrics should match Tasks & Projects and use only local tasks.
- Expand **Knowledge Access**, check `Tasks & Projects` permission, save, then click Task Insights' button for an AI summary. Verify confirmation and that the prompt appears **before** clicking `Send`.
- Expand **Smart Context** and test search/approval, Task Planning, Task Import, Mermaid and Topology Zoom. Verify old chats are still present and tasks have not changed.

## Known boundaries

- The local project can differ from GitHub. The preflight refuses unsupported JSX instead of guessing.
- Installer backup is under `.ccfs-backups/ai-focus-547-*`. The app's persisted data must be backed up separately.
- Read-only Task Insights uses task data already loaded into AppShell. No new read/write routes or database migrations.
- Existing task titles **may be shown in the review prompt**; only click Send if you intend to send it to your selected provider. No provider call occurs when merely showing insights.
- We cannot validate your Windows runtime from this environment. The `npm run build` and browser checks are mandatory.
