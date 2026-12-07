# Phase 7.2 — Workflow Simulation & Approval Queue

This is a narrow, intentionally safe increment to the existing Automation Center. It reuses Phase 5.6.2 rules, `proposeRule`, and `applyApprovedRule` rather than building a second rule store. The manual review queue lets the user inspect and approve priority changes (max 20 per review). It revalidates each task signature at commit time and writes existing Task History records.

Not provided: background execution, cloud orchestration, notifications, multi-step DAG scheduler, user-account sync for rule definitions, server-side audit guarantees, or any AI calls. Scheduling review remains provided by Phase 5.6.4.

QA: create an enabled rule in Automation Center, reload rules in the new panel, check matching tasks, review, confirm, inspect Tasks & Projects and Task History; retest with changed task/rule; test 360, 400, 768, 1024 px. Run `node --test checks/phase7_2/workflowQueue.spec.mjs`, `npm run build`, `npm run lint` and existing tests.

Security / preservation: no backend or DB migration; no secret access; no write before explicit approval; local workflow rules from localStorage; check sync status separately. Release is not marked READY until local UI/build tests pass.
