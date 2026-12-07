# Phase 6.4 — Responsive & Accessibility Polish

Scope: additive CSS design tokens and responsive layouts, plus mobile navigation Esc close/focus restoration enhancement, with no change to application storage or APIs.

## Layout matrix
- 375px mobile: one-column summary/cards and compact top navigation, sidebar opens off-canvas.
- 768px tablet: two-column metrics and single-column long-form content, sidebar remains visible.
- 1024px desktop: multi-column metrics/overview.
- 1440px wide desktop: bounded main content.

## Test manually
1. Open each of the 17 navigation destinations at 375, 768, 1024, 1440px.
2. On mobile open navigation, close with Escape, overlay, X button, and a route selection. Confirm keyboard focus returns to menu button after Escape.
3. Navigate Tab/Shift+Tab; ensure controls have visible focus. Check dialogs and nested tool UI for any pre-existing focus traps.
4. Activate OS reduced motion and test UI transitions. Verify existing Simple/Normal/Smooth/Modern preference is unchanged.
5. Check notes editor, AI chat, charts, Kanban, topology canvas, network monitoring, and horizontal table scrolling. Specialized pages may need per-component refinements.
6. Confirm offline mode, storage data, auth, and sync still function as before.

## Limitations
This is a conservative, incremental stylesheet/navigation update. It **does not** comprehensively fix every feature-specific accessibility issue, implement modal focus trapping, or prove compatibility in every browser without testing against the local project. No database, backend or user-setting migrations are included.
