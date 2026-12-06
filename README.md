# CCFS Phase 5.4.5 — Context-Aware Task Planning (Draft Only)

## Scope / safety

- Adds a collapsible **AI Task Planning** panel on the active `AIAssistantUnifiedPage.jsx`.
- Creates a **draft prompt** only. It does not write, create, delete, or complete any task. No new backend API, database migration, or schema changes.
- Makes Smart Context search use an optional short keyword (or the goal from the planning prompt) while keeping approval tied to the full message. This prevents HTTP 400 from over-300-character search queries.
- Existing Knowledge Access permissions, server-side source verification, source receipts, and history remain in use.
- Important: sources must be selected and approved **after** preparing the planning prompt. The prompt builder clears previous context approvals to avoid sending stale references.
- The model's plan is advisory; manually review it before entering tasks.

## Requirements

1. Phase 5.4.3 repaired and `ContextPicker.jsx` contains `configs` and `ccfs:knowledge-permissions-updated`.
2. Phase 5.4.4 active Unified AI Assistant with Context Review and source receipts.
3. Python 3.10+; Node.js compatible with existing project.
4. The local project may differ from the GitHub default branch. Preflight rejects unknown modifications instead of guessing.

## Install (PowerShell)

Extract ZIP and open the extracted `ccfs-phase5-4-5-safe` folder:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Do not proceed if `--check` reports missing prerequisites. Fix those first. All changed files are backed up under `.ccfs-backups/phase5-4-5-*`.

## Tests

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.task-planning.spec.mjs
npm run build
npm run lint
```

No backend restart is required for this phase because the backend is unchanged. If your Vite dev server is not reflecting changes, restart it.

## How to use

1. In AI Assistant, expand **AI Task Planning · Draft Only**.
2. Enter a goal, choose timeframe, strategy, and task limit.
3. Click **Siapkan prompt rencana**. This places a prompt in the chat composer and cancels any older source approval.
4. In Smart Context, optionally enter precise search keywords (max 300 chars), click **Izin** if needed, then **Cari konteks**, choose up to 3 sources, approve, and inspect the Context Viewer.
5. Click **Send**. The AI produces a proposal, not a saved task.
6. Manually review the response. If suitable, add tasks through Tasks & Projects.

## What was deliberately not added

- No AI auto-write or task bulk import.
- No claim of citation accuracy without approved source snippets.
- No database migrations or provider credential changes.

## Recovery

Restore `src/features/ai/AIAssistantUnifiedPage.jsx` from the printed backup folder, then delete the four newly installed 5.4.5 files if you want a complete manual rollback. Back up personal changes made after install before restoring.
