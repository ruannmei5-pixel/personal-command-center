# Phase 7.3 — Historical Network Insights

This incremental phase adds a **local deterministic interpretation** panel to existing Network Monitor. It does not use an LLM to infer health automatically. An optional **Copy AI prompt** button prepares a metadata-only historical summary that users can review and paste manually into AI Assistant. No API call is made by the new panel.

## Existing components reused
- `monitorModel.js`: existing validated local agent observations, 60-sample history, 2-minute freshness boundary
- `NetworkMonitorPage.jsx`: existing `repo.items`, `agent` and `now` states
- Existing `#/ai-assistant` route. No auth/storage schema/backend API changes

## Safeguards
- No probe, network scan, device write, or external request is triggered by the panel
- No automatic cloud disclosure; clipboard requires button click
- Export omits device name, address and note by default; it contains sample count, last timestamp, RTT/loss summaries and device type
- A no-reply ICMP observation is **not** proof that a host is down
- 'Fresh' means last observation is within 120 seconds **and** local agent connected and address approved; not a full health claim
- Averages are descriptive, thresholds heuristic; patterns should not be treated as diagnosis
- Review before pasting, especially if timestamps or device type are sensitive

## QA checklist
1. No registered devices shows empty panel; no errors.
2. Select device with 0/1/3+ samples; inspect status and findings.
3. Disconnect agent; previous observation becomes historical, not live.
4. Validate mobile widths 360/400/768/1024px; no document horizontal overflow.
5. Copy prompt; verify actual clipboard excludes IP/name/note.
6. Test `node --test checks/phase7_3/networkInsights.spec.mjs`, `npm run build`, `npm run lint`.
7. Check Network Monitor 'Check now', Add/Edit/Delete, AI Assistant and Automation Center regression manually.
8. Verify data and settings unchanged and rollback restores file.

## Non-goals and limitations
No AI network diagnosis is automatically computed; no anomaly model, scheduled report, smart alerts, or automation engine integration. The tool presents descriptive historical heuristics and a user-controlled AI handoff. Do not claim production release readiness without local full build and browser checks.
