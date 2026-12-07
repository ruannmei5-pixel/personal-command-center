# CCFS Phase 6.1 — Motion & UX Experience Upgrade

**Safe, incremental installer for Command Center For Yours Self (CCFS).** This is an upgrade **before** continuing Phase 6 release hardening. It does not migrate databases or modify user Tasks/Notes/AI data itself.

## Changed UX
- Settings → General → Appearance → **Animation style**: Off / Normal / Smooth / Modern. Reduce motion and OS preference have priority.
- Overview: refined transition, staggered cards, subtle effects in Modern mode, and Quick Access to Analytics.
- Analytics: real, interactive Tasks/Calendar statistics, time/status filters, CSV export. No fake progress or historic data.
- AI: compact floating Chat History; collapsible AI Health Monitor (same checks, toggles, permissions).
- Network Monitor: indeterminate status animation only while the **real, approved** local agent is probing.
- Notes: folder navigation moved above notes; new notes auto-assigned to selected folder or **Catatan**, with new-folder action. Existing unfiled notes shown under Catatan without migrating them; editing begins in Edit, metadata folded, Preview only by choice.
- All routed pages: appearance transitions tied to the selected animation setting.

## Install on Windows (PowerShell)

1. Extract the ZIP in Downloads to a new directory.
2. Open PowerShell in the extracted directory containing `install.py`.
3. Perform preflight (no file writes):

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
```

Only proceed if it prints `CHECK OK - no files modified`. If it prints `INSTALL BLOCKED`, do not force-edit source files; the local code differs and must be reconciled first.

4. Install:

```powershell
py .\install.py "D:\Projects\Command Center\command-center"
```

A copy of each edited source file is stored in `.ccfs-backups/ux-experience-<timestamp>/` under the project. New files are created only if they do not already exist; different preexisting files block installation.

5. Test:

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ux.analytics.spec.mjs
npm run build
npm run lint
```

`npm run lint` may still report **older, pre-existing issues**. Prior Phase 5 lint output included problems outside these upgrades; those are not hidden or auto-disabled.

6. Open `http://localhost:5173/#/settings?tab=general`, choose **Animation style** and navigate around CCFS. Refresh/restart Vite if the CSS is not seen.

## Verification checklist
- Settings preset persists after refresh; Reduce motion turns off decor; OS reduced-motion works.
- Overview route cards animate softly and links work.
- Analytics shows zero when there are zero tasks; add/complete tasks to verify real values and CSV.
- AI History is compact even with zero chats; manual/optional AI Health checks still operate.
- Notes folder navigation at top; new note in selected folder; metadata and preview do not occupy persistent side columns; existing content intact.
- Network Monitor scan indicator is visible **only during real checks** and no fabricated status appears.
- Test keyboard, screen sizes ~390px/768px/desktop, dark/light, external backend, storage error banners and sync.

## Boundaries / known limitations
- **Not** a database schema migration, and **not** a full automated E2E or visual regression run.
- Notes' folder list is derived from notes. Creating a folder also creates its first blank note because empty-folder entities are not present in the current repository schema.
- Analytics uses current collection state; it is **not** a historic server audit log or evidence of sync success.
- It does not add background AI tasks, ping scans, or new API calls.
- The full Windows production build, actual mobile UI, backup/restore, and sync conflict tests still require local verification.
- The original Phase 6 release report remains on HOLD until lint, critical workflows and data recovery are verified.

See `payload/docs/phase6/UX_EXPERIENCE_UPGRADE.md` for detailed feature and manual QA guidance.
