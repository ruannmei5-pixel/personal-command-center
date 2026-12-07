# CCFS Phase 6.4 — Responsive & Accessibility Polish

Incremental update tailored to `ruannmei5-pixel/personal-command-center`, using the Phase 6.3 repository structure reviewed on 2026-12-07. **Not a complete copy of the repository.**

## Install on Windows (PowerShell or Git Bash terminal)

1. Extract the ZIP anywhere outside the CCFS directory.
2. Run from the extracted folder, replacing the project path if needed:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm run build
npm run lint
npm test
```

**Only install when the preflight shows `CHECK OK`.** The installer edits exactly two files, adds a stylesheet and a QA document, creates a dated backup, and refuses unfamiliar file structures rather than guessing. It never modifies user data, backend, sync or PostgreSQL.

## Rollback

Use the printed backup directory (example below; substitute the real folder):

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --rollback "D:\Projects\Command Center\command-center\.ccfs-backups\phase6-4-responsive-YYYYMMDD-HHMMSS-ffffff"
```

Rollback checks that installed files are unchanged before reverting. If you made further edits, it refuses to overwrite them.

## Included
- `src/styles/phase6-4-responsive.css`: responsive layout, shared tokens, focus styling, reduced motion.
- Keyboard Escape close + focus restoration for mobile navigation.
- `docs/phase6/RESPONSIVE_POLISH.md`: QA checklist and explicit limitations.

This package is additive and conservative. It is **not** a claim that all individual pages or accessibility requirements are automatically fixed; those require visual QA and feature-level work in the actual checkout.
