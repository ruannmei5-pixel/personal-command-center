# CCFS Smart Retrieval — HTTP 404 diagnostic and safe repair

Screenshot shows `HTTP 404` when pressing **Cari konteks**, despite existing Notes.

**Most likely:** old CCFS backend process is still running on port 4320. This package does not replace data or AI Assistant UI. It checks whether the retrieval route is installed and adds registration/import only when missing.

## 1. Check code

From the extracted package folder:

```powershell
py repair.py "D:\Projects\Command Center\command-center" --check
```

If it reports missing hooks:

```powershell
py repair.py "D:\Projects\Command Center\command-center"
```

No migration is required. The script backs up `backend/src/server.js` before changing it.

## 2. Identify the existing backend

```powershell
.\diagnose.ps1 -Project "D:\Projects\Command Center\command-center"
```

The command tests the route *without a login cookie*. **401 means the route exists** (expected for anonymous requests); **404 means the backend route is absent**. A 403 means the Origin/CSRF configuration is rejecting the request; it does not prove that the route is missing.

If PowerShell blocks running the script, use a one-off process invocation: `powershell -NoProfile -ExecutionPolicy Bypass -File .\diagnose.ps1`.

## 3. Restart backend — NOT Vite only

Find the PowerShell window running the backend and press Ctrl+C, then:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run start
```

If you cannot find the window, use the PID and command line printed by `diagnose.ps1` to confirm the backend process, then stop **only that confirmed PID** with `Stop-Process -Id <PID>` and start the backend again. Do not kill all Node processes; it would also stop Vite and other tools.

Run diagnostic again: a `401` directly on 4320 and through Vite 5173 is a good sign.

## 4. Browser checks

1. Log in to your account. Settings -> Account & Sync -> **Sync now** -> queued 0. The Notes screen can show browser-local entries that are not yet available in PostgreSQL.
2. Knowledge Access -> Notes ON -> Save Permissions, then Reload to verify.
3. Open AI Assistant; type `Apa yang saya catat tentang OSPF?` -> **Cari konteks**.
4. Select the matching Notes entry -> **Setujui sumber** -> **Send**.

A normal 404 must be fixed before any of these can work; syncing Notes will not repair a missing API route.

If the route returns 401 in the anonymous diagnostic but browser still shows 404, use F12 -> Network to inspect the exact failing request URL and HTTP method.

## Safety

No API keys, PostgreSQL records, chat history or .env are changed. No database reset. No new provider integrations. This is a targeted backend diagnostic/registration repair.
