# CCFS Settings + Account Header UI hotfix

Designed for Command Center For Yours Self Phase 4 structure inspected in GitHub, December 2026.

Changes:
- Settings becomes four categories: General, Workspace, Data & Backup, Account & Sync. Existing settings controls and backup logic are retained.
- Sync Center is embedded in Account & Sync instead of a second full-height Settings page.
- Sign in / Account button appears in header next to notifications on every route. Opens `#/settings?tab=account`.
- Header account label follows the authenticated sync account, without storing cookies/passwords in localStorage.
- Password field label updated to 8+ (server must separately enforce minimum 8).
- Mobile and desktop styling refined.

## Install (PowerShell)

Extract ZIP, open PowerShell in the extracted directory, then:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
npm run dev
```

Visit `http://localhost:5173/#/settings?tab=account` or click **Sign in** beside the bell.

Installer backs up original files under `ccfs-settings-account-ui-backup-YYYYMMDD-HHMMSS` at project root. **Do not commit that backup folder unless reviewed**; add `ccfs-*-backup-*/` to `.gitignore`.

Server/backend code is untouched. Backend remains running on local port 4320 for login and sync; CCFS local-only works without backend. Existing local data is not changed.

If `--check` fails, your local files differ from the inspected repository; no files are overwritten. Send the diagnostic output.
