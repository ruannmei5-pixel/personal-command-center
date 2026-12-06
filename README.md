# CCFS — Phase 3.4 Developer Tools

Adds a native Developer Tools page to Engineering, reusing the existing sidebar route and CCFS theme.

## Included

- JSON formatter and validator
- Base64 UTF-8 encoder/decoder
- URL component encoder/decoder
- JWT header/payload decoder (**no signature verification**)
- Regex tester (conservative length and pattern limits; not an execution sandbox)
- Safe, lightweight Markdown editor/preview with `.md` export (temporary content; use Knowledge Base to save notes)
- SHA-256, SHA-384, SHA-512 generator using Web Crypto
- Timestamp converter: seconds, milliseconds, ISO date, local time
- Color picker and HEX/RGB conversion
- Unit converter for length, mass, temperature, data, bandwidth, and time

All calculations run locally. JWT and text inputs are **not uploaded**. Nothing is automatically persisted. Native browser clipboard permission may be required for Copy. The existing Notes preview is reused; no Markdown HTML is executed.

## Install on Windows

1. Stop Vite (`Ctrl+C`). Export a CCFS backup first.
2. Extract this ZIP.
3. Open PowerShell inside the extracted `ccfs-phase3-4` folder.
4. Run:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center"
```

Use your actual path. The installer copies ONLY the new Developer Tools files and adds a lazy import + route case to `src/app/AppShell.jsx`. Original files receive `.pre-phase34.bak` backups (once). Re-running is safe.

```powershell
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
npm run dev
```

Then open `http://localhost:5173/#/developer-tools` or click **Engineering → Developer Tools**.

## Verification checklist

- Developer Tools opens from sidebar and `Ctrl+K` global search.
- Click JSON Formatter, enter invalid JSON, then correct it.
- Base64 round-trip Unicode / emoji.
- JWT displays disclaimer **not verified**.
- Regex Tester rejects risky nested quantifiers and limits text size.
- Hash SHA-256 of `abc` = `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`.
- Unit Converter: 1 km = 1000 m; 32 °F = 0 °C.
- Markdown editor preview escapes HTML, exports `.md`.
- Switch dark/light, open Quick Tools and Topology Designer to check regressions.

## Boundaries

This is not a complete Markdown renderer or JWT verifier. Regex guard is not mathematically guaranteed to eliminate all catastrophic backtracking. Hashing text with SHA-256 is not a password storage solution. This package does not send commands to devices or connect to external servers.
