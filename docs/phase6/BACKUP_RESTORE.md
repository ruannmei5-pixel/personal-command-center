# Backup & Restore — Test Procedure

**Before testing:** use a disposable test account/workspace; never overwrite your primary records to verify a backup.

1. Export application data with CCFS's existing Settings backup UI. Save a copy outside the project directory and browser profile. Confirm downloaded file is nonempty. Avoid distributing data exports.
2. Record counts and stable IDs for tasks, notes, events and important topology records. Export local rule/schedule configurations separately if needed: the Rule Builder `ccfs:auto:rules:562` and scheduling `ccfs:auto:review-schedules:564` LocalStorage keys are not proven to be included by Settings backup.
3. Restore into an isolated browser profile or test workspace using the CCFS restore UI. Confirm the app validates the file and refuses unsupported versions/malformed data without destructive side effects.
4. Compare counts, IDs, due dates, priorities, task histories, calendar recurrence, and notes content before and after. Reload the page; confirm persistence.
5. For sync, use a disposable second device/browser and test simultaneous edits. Verify conflict resolution and offline queue behavior without losing updates.
6. Backend: perform `pg_dump` using an authorized account and test `pg_restore` into a **separate nonproduction database**, then compare counts and tenant isolation. Store dumps encrypted and access controlled.
7. Never clear LocalStorage or IndexedDB before the backup is verified. Browser storage may contain sensitive personal data even if the service worker never caches API responses.

**Status:** The Phase 6 package does not execute this restore test; release remains blocked until a human verifies the full round trip.
