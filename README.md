# CCFS Maintenance 3.6.5 — Final Regression Audit

A **non-destructive audit kit**, not a code upgrade. It does not modify app source, repository data, agent/targets.json or browser storage. The `npm run build` command produces Vite's normal `dist/` output and the script writes `ccfs-regression-report.json` in your project folder.

## On Windows

Extract the ZIP, open PowerShell in the extracted folder, then run:

```powershell
py scripts/audit.py "D:\Projects\Command Center\command-center"
```

To also check whether the local monitoring agent is running (health only, **no ping**):

```powershell
py scripts/audit.py "D:\Projects\Command Center\command-center" --agent
```

This executes: `npm test`, `npm run lint`, `npm run build`, checks all 17 navigation routes and 5 Engineering integrations, required files, and agent loopback binding.

## Manual browser acceptance checklist

Use test records, not important data. Confirm:

- [ ] Overview loads in dark/light theme without overlapping profile/sidebar.
- [ ] Tasks: create, edit, complete, refresh; verify persistence.
- [ ] Knowledge Base: create Markdown note; edit; refresh.
- [ ] Calendar: recurring event + reminder + project stays after reload.
- [ ] Activity Center logs a new task/note/calendar change.
- [ ] Widget Manager: disable a widget, reorder, refresh and restore defaults.
- [ ] Ctrl+K opens Command Palette; Navigate to page; Escape closes.
- [ ] Quick Tools Focus Mode opens a tool; Close returns to list.
- [ ] Network Toolkit: IPv4 /31, /32 and VLSM two-host LAN /30 vs PTP /31.
- [ ] Topology: create cable, zoom, pan, save, refresh, reopen; export JSON and PNG/SVG.
- [ ] Topology virtual terminal makes **diagram-only** changes; no real ping claim.
- [ ] Configuration Library: search; create private entry, refresh, copy code.
- [ ] Developer Tools: valid/invalid JSON, Base64 Unicode, SHA-256 test.
- [ ] Network Monitor: agent offline => not live; agent connected => check approved AP and see measured history.
- [ ] Network Monitor export CSV works; no fake measurements.
- [ ] Settings: confirm current storage backend; backup/restore **only when supported**. Avoid replace with main data.
- [ ] Resize browser to narrow/mobile viewport and check navigation, tables, dialogs.
- [ ] Browser DevTools Console contains no uncaught errors.

## Definition of done

- All automated checks PASS (agent health can be SKIP if agent is intentionally stopped).
- All relevant manual acceptance items pass.
- Verify repository backend and backup before trying risky import/restore operations.
- Report any FAILs with `ccfs-regression-report.json` and relevant screenshots.

## Caution

The current GitHub branch might differ from your local files after installing patch ZIPs. This audit runs against **your local project** so its results are more relevant. The check does not assert that placeholder routes (Analytics / Automation / Integrations / AI Assistant) are fully implemented.
