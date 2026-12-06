# CCFS Phase 5.5.1 — AI Health Monitor (Safe)

**Scope:** Add a manually-triggered health/configuration widget INSIDE the existing "AI Provider" panel. No backend changes, no database changes, no task writes, no external provider API calls, and no model token spend.

This widget checks only the existing **authenticated** `/api/sync/ai/providers` endpoint:
- Backend connection OK/HTTP error/login required/timeout
- Response latency
- Whether each of the four providers is **configured** on backend
- Whether provider model identifier is present

**Important limitation:** This does **not** test the upstream availability, credentials validity, or model response of Ollama, OpenAI, OpenRouter, or NVIDIA. A configured provider is **not** verified online. The status is explicit in the UI.

## Install (Windows PowerShell)

Extract the full ZIP. Open PowerShell inside `ccfs-phase5-5-1-safe` (where `install.py` and `payload/` are both present):

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
```

Only proceed on `CHECK OK`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.health-monitor.spec.mjs
npm run build
npm run lint
```

Open **AI Assistant → AI Provider → AI Health Monitor → Periksa sekarang**. Opt-in automatic refresh occurs every 60 seconds only while the provider panel is mounted.

## Protections
- `--check` does not modify files.
- One *additive* change to `src/features/ai/AIAssistantUnifiedPage.jsx`: import and `<AiHealthMonitor />` before the privacy paragraph in the existing provider panel.
- Uses unique anchors independent of whether provider closing `</aside>` shares a line with other JSX.
- Does not touch `AppShell.jsx`, Task Import, Insights, Smart Context, or the backend.
- Refuses to overwrite any existing new file with different content.
- Repeat installs are no-ops; partial installs are rejected.
- Backs up original AI page under `.ccfs-backups/ai-health-551-.../`.
- Rollback if write fails; the backup survives.

## Manual restore
1. Stop Vite dev server.
2. From the backup folder shown by installer, copy its `src/features/ai/AIAssistantUnifiedPage.jsx` back to the project at the same relative path.
3. Delete only the four freshly added files listed in `install.py` if they did not previously exist.
4. Run `npm run build`.

If `INSTALL BLOCKED`, do not force installation. Share the message and the relevant JSX snippet to diagnose the mismatch.
