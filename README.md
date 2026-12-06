# CCFS Phase 5.4.1 — Knowledge Access & Permissions

This package adds **per-account permission preferences**, not retrieval. It does not send tasks, notes, configurations or topology data to providers.

## Install (PowerShell)

Extract zip, enter this folder, then:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

## Database migration (required)

Keep `DATABASE_URL` set to the low-privilege `ccfs_runtime` account and `MIGRATION_DATABASE_URL` configured for the migration/admin account, as in your Phase 5.3 setup. Back up PostgreSQL first. Stop the backend, then:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run migrate
node --test checks/ai.permissions.spec.mjs
npm run test:ai
npm run start
```

In another terminal:

```powershell
cd "D:\Projects\Command Center\command-center"
npm run build
npm run lint
npm test
npm run dev
```

Open AI Assistant, sign in, look under **Knowledge Access** in the sidebar. All four switches should initially be OFF. Enable a source, click **Save permissions**, reload the page, and verify it remains saved. Use a second account to verify its switches are still OFF. Test concurrent edits from two browsers: the second outdated update should get HTTP 409.

## Security / limitations

- Permissions are stored per authenticated CCFS account in PostgreSQL with RLS. The route also filters by user ID.
- No data access or retrieval feature is enabled by these settings in Phase 5.4.1. Cloud requests still contain only the conversation text already typed by the user.
- A successful save uses a revision precondition to prevent silent overwrites.
- API tokens remain in `backend/.env`. Never commit credentials.
- `003_ai_knowledge_permissions.sql` grants `ccfs_runtime` table DML permissions when that role exists. The migration must be run with a migration user with CREATE rights.
- The UI component is inserted within existing AI sidebar without replacing the conversation/history behavior.
