# CCFS Phase 5.4.3 Repair — compatible with installed Phase 5.4.4

**Why:** `Select-String ... -Pattern "configs"` returned no results in ContextPicker.jsx, retrieval.mjs, retrievalRoutes.js, and routes.js. That confirms the installed app still uses Tasks/Notes-only retrieval even though Phase 5.4.4 installed a context viewer.

The repair updates the missing Configuration Library retrieval while **preserving Phase 5.4.4 ContextReviewPanel/approval.preview and source receipts**. It does not alter migrations, databases, credentials, or chat history.

## Install (Windows PowerShell)

Unzip, open PowerShell in extracted `ccfs-phase5-4-3-repair` directory, then:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

`--check` verifies anchors and writes nothing. The installer backs up existing edited files to `.ccfs-backups/phase5-4-3-...`. If it prints an error, stop and share the complete error rather than changing files manually.

## Restart and verify

Stop existing Node backend and Vite terminals with Ctrl+C; then:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
node --test checks/ai.retrieval.spec.mjs checks/ai.retrieval.configs.spec.mjs
npm run start
```

New PowerShell:

```powershell
cd "D:\Projects\Command Center\command-center"
npm run build
npm run dev -- --port 5173 --strictPort
```

Check `Select-String -Path .\src\features\ai\ContextPicker.jsx -Pattern "configs"` and each of the three backend retrieval files. All should return matching lines.

In AI Assistant, choose Notes and Configuration Library in Knowledge Access (Save permissions), click the **Izin** button in Smart Context to refresh grants, search a term from a synced configuration, review it, approve and Send. Ensure the Context Viewer still lists the approved preview. Query operates only on records **already synced to the account**.

**Privacy:** Configuration snippets are limited to 800 characters and credential-like lines masked best-effort. This is not guaranteed to find all secrets. Review excerpts carefully before sharing with cloud providers.
