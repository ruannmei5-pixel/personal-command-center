# CCFS integration audit / repair before Phase 7.4

## Evidence / actual scope

The examined GitHub branch had README.md indicating Phase 7.3, but the active `NetworkMonitorPage.jsx` did not import/render `NetworkInsightsPanel` and `NetworkInsightsPanel.jsx` was missing. Likewise `AutomationCenterPage.jsx` did not import/render `WorkflowQueuePanel` and that module was missing. The actual active AI route points to `AIAssistantUnifiedPage.jsx`, already containing ContextPicker, context approval and receipts; an earlier Phase 7.1 installer instead modified legacy `AIAssistantPage.jsx` (not mounted by the route). Do not insert a duplicate context panel into Unified.

## Changes

- Restore Phase 7.2 Workflow Queue using existing Rule Builder. Explicit user approval only.
- Restore Phase 7.3 Historical Network Insights. Historical ICMP samples only; read-only, no scans, no automatically sent data; pasted AI prompts exclude names and IPs.
- Read-only integration audit script, no schema migration, no backend modifications.
- Strict compatibility check, unique backup dir, hashes, rollback; conflict detection refuses overwriting existing different files.

## NOT tested by repository review alone

- Local uncommitted differences, production build, browser rendering, cross-user PostgreSQL RLS, real monitoring agent, sync behavior, installed provider configuration. Run these locally. A repository having files does not prove a running page uses them; check the active route and browser output.

## Local commands (PowerShell)

```powershell
py checks\pre7_4\integration_audit.py --project .
node --test checks/phase7_2/workflowQueue.spec.mjs checks/phase7_3/networkInsights.spec.mjs
npm run build
npm run lint
npm test
cd backend
npm test
npm run test:ai
```

For `backend test:db` and `test:api`, start a dedicated test database and API with isolated credentials; **do not** use production/user data or run destructive migrations merely to satisfy tests.

## Manual responsive and UI tests

- 360, 400, 768, 900, 1024, 1440px: Overview, AI Assistant, Automation Center, Network Monitor, Notes and Topology Designer, no inaccessible content or clipped controls.
- Network Monitor → after four summary cards, the Historical Network Insights panel must appear before Device Inventory.
- Agent offline or stale sample → never claim live connectivity.
- Copy AI prompt → verify excluded IP, name, note and no automatic requests.
- Automation Center → Workflow Simulation & Approval Queue appears; preview does not change tasks; confirmation updates only approved candidates and adds Task History; stale review fails closed.
- AI Assistant remains Unified; source selection requires explicit consent and backend validation.
- Test existing tasks, note edit, saved calendar, login/logout, sync and network monitoring after installing.

## Exit criteria

Phase 7.4 must remain BLOCKED until local build and relevant tests pass and screenshot QA verifies panels render. This repair does not claim full repository regression PASS.
