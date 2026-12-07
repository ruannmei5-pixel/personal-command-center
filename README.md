# CCFS Phase 6.4.1 — Mobile & Tablet Hotfix

Targets the visible 400px Overview clipping and responsive spacing problems in CCFS Phase 6.4.

**Scope:** new CSS + one import in `src/main.jsx`. No data, migrations, APIs, Tasks, Notes or authentication modified. Based on the repository structure and screenshot, NOT browser-tested on your local running instance.

## Installation (PowerShell)

1. Extract this zip.
2. Run `py .\install.py "D:\Projects\Command Center\command-center" --check`.
3. Proceed ONLY after `CHECK OK`:
   `py .\install.py "D:\Projects\Command Center\command-center"`
4. `cd "D:\Projects\Command Center\command-center"`
5. `npm run build; npm run lint; npm test; npm run dev`
6. Hard reload your browser with Ctrl+Shift+R.

### QA

At 360, 375, 400, 768, 900, and 1024px inspect Overview, Daily Focus, Tasks, Notes, AI Chat, Topology and Settings. Test sidebar open/close and document overflow:

```js
// DevTools Console — wide boxes still escaping viewport
[...document.querySelectorAll('body *')].filter(el => {
 const r = el.getBoundingClientRect();
 return r.width && (r.right > innerWidth + 2 || r.left < -2) && getComputedStyle(el).position !== 'fixed';
}).slice(0,30).map(el => ({tag:el.tagName, class:el.className, width:Math.round(el.getBoundingClientRect().width)}));
```

This code is for diagnosis; offcanvas sidebar or intentionally horizontally scrolling boards may show up.

### Rollback

Take the exact backup folder printed by installer:

`py .\install.py "D:\Projects\Command Center\command-center" --rollback "D:\Projects\Command Center\command-center\.ccfs-backups\phase6-4-1-..."`

Rollback refuses changes made after installation. Your existing Phase 6.4 package remains installed.
