# CCFS Knowledge Access — Persistent HTTP 409 Fix

**Bug**: The previous SQL query used `INSERT ... SELECT ... WHERE $3=0 ON CONFLICT DO UPDATE`. On all saves after the first, `$3>0`, so there are no INSERT candidates and `ON CONFLICT` never executes, resulting in HTTP 409 even if the revision is current.

**Fix**: Optimistic-concurrency `UPDATE ... WHERE revision=$3` first. Only if revision is zero and nothing was updated, attempt `INSERT ... ON CONFLICT DO NOTHING`. Real concurrent stale writes still receive 409.

## Install on Windows

Extract this ZIP, open PowerShell in the extracted folder, then:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Next, **stop the old backend process listening on port 4320** (check its command line before stopping), and start from `backend`:

```powershell
node --check .\src\ai\permissionRoutes.js
npm run start
```

In CCFS, click **Reload**, turn **Configuration Library** ON, **Save permissions**, refresh, then repeat toggling to verify revision 2 and onward.

No DB reset, migration, secret changes or frontend changes are required.
