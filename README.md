# CCFS Phase 2.4 — Command Palette

Ctrl+K / Cmd+K to open. Search pages and tools, navigate to pages, create tasks/notes with repository-backed state setters, and run allowlisted safe commands (toggle theme, open Calendar). Quick Tools are listed and open the Quick Tools page; this version does not auto-launch a particular tool. Unavailable tools are excluded from results. No arbitrary code execution.

## Install

1. Back up your project and export data first.
2. Extract this ZIP.
3. Open PowerShell in the extracted folder and run:

```powershell
py scripts/install.py "C:\\path\\to\\command-center"
```

4. In CCFS project root:

```powershell
npm test
npm run lint
npm run build
npm run dev
```

Only `src/app/AppShell.jsx` is patched. Its prior version is saved as `AppShell.jsx.pre-phase24.bak`. New files are added to `src/features/command-palette/`. Existing Tasks, Notes, Calendar, Quick Tools, and Settings code and schemas are left unchanged. Installer refuses unknown AppShell structure without modifications.

## Usage

- `Ctrl + K`: open or close palette
- Type `calendar`, `calculator`, `notes`, etc. to find pages/tools
- Type `Routing lab` and pick `Create task` or `Create note`
- Arrow keys to select; Enter to run; Esc to close
- `Toggle light / dark theme` executes only the registered theme action

## Limitations

- Unfinished tools are excluded from search results; only available tools appear.
- Selecting a ready tool navigates to Quick Tools; it does not auto-open the internal tool card.
- Quick-created notes are persisted but not automatically opened in the Notes editor.
- Data persistence is asynchronous through existing CCFS repositories; errors are shown through existing storage banners.
- This release adds five unit tests; browser integration and build must be verified in the full local project.
