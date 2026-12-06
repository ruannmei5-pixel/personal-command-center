# CCFS Phase 5.3 — Saved Conversations

Adds account-scoped PostgreSQL-backed AI history, with 50 conversations/account, 100 messages/conversation, rename/delete, list/reopen, per-session provider selection, revision conflict detection and Markdown/Mermaid continuity.

## Prerequisites
- Phase 5.2 installed (`src/features/ai/components/AiMessageRenderer.jsx` exists), Phase 5.1 backend and OpenRouter/NVIDIA adapters already installed.
- CCFS account login, PostgreSQL and backend operational.
- **Back up PostgreSQL before migration.** Installer backs up changed source files only; it does not back up the database.

## Installation

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

### Database migration

Stop backend server first. Then:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run migrate
npm run start
```

Use your existing `MIGRATION_DATABASE_URL` (migration/admin role) in `.env`, not your restricted runtime role. New migration `002_ai_conversations.sql` attempts GRANT to `ccfs_runtime` if it exists. If your runtime PostgreSQL username differs, grant `SELECT, INSERT, UPDATE, DELETE` on `ccfs_ai_conversations` to it with your migration/admin role. **Do not promote the runtime role to superuser and do not disable RLS.**

In another terminal:

```powershell
cd "D:\Projects\Command Center\command-center"
npm run build
npm run lint
npm test
npm run dev
```

Visit `http://localhost:5173/#/ai-assistant` after signing in to CCFS Account. Refresh and test saved chat, rename, delete and a second browser signed in as the same account.

## Privacy and behavior
- Chat messages are stored in PostgreSQL under the signed-in user's account. Sessions deleted from the UI are permanently deleted from this table. There are no provider API keys in the frontend.
- Only the latest 12 messages are sent to the selected AI provider per new message. The complete saved conversation remains on the CCFS backend.
- Context access to CCFS Tasks, Notes, Knowledge Base, Network References and Config Library is **not implemented** in Phase 5.3.
- Separate browser edits use `revision` checks; outdated writes are rejected with HTTP 409, never silently overwritten.
- A failed AI call can leave the user's last prompt saved without an assistant reply. Reopening shows the pending user prompt; user can continue in a new turn.
- No automatic migration of ephemeral chat from older Phase 5.1 tabs; existing temporary chat is not captured by this installer.
- Up to 50 conversations per account, with up to 100 messages each and 4000 characters per message.

## Rollback
Stop frontend and backend. Restore backed-up `AppShell.jsx` and `backend/src/server.js` from backup folder, and remove newly added Phase 5.3 source files. **Do not drop the new PostgreSQL table unless your data retention decision explicitly calls for deleting chat history.**
