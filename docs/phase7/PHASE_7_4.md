# CCFS Phase 7.4 — Intelligent Analytics

- Builds read-only, deterministic recommendations from the existing `calculateAnalytics` report.
- Uses current Tasks and Calendar data only; no new DB schema, network call, AI provider call, or task modification.
- Histogram counts events in retained `task.history` **only**, not a daily completion rate or durable audit trail. Dates in UTC.
- Does not claim AI usage metrics or network traffic are included. This is intentionally deferred until data-source permissions/contracts are validated.
- Responsive CSS scoped to the panel. Reduced-motion supported.

## QA

1. Run `node --test checks/phase7_4/insights.spec.mjs`.
2. Run `npm run build`, `npm run lint`, `npm test`.
3. Analytics: verify empty data, overdue, due soon, High priority, and historical event captions.
4. Test layouts 360, 400, 768, 1024, 1440px; verify no horizontal page overflow.
5. Verify Tasks and Calendar data remain unchanged after using Analytics.

No browser or PostgreSQL verification was performed in this package build environment.
