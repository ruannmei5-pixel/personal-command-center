# CCFS Phase 2.1 — Task Manager starter

This is an **incremental patch** for the existing `personal-command-center` Vite/React repository. It is not all of Phase 2.

## Apply
1. Make a backup / commit your local work.
2. From the repository root, copy the provided `src/` tree into your existing `src/`, keeping other files unchanged. It replaces `src/features/tasks/TasksPage.jsx` and `src/services/storage/schemas.js`; adds `taskModel.js`, CSS and tests.
3. Run `npm install`, `npm test`, `npm run lint`, and `npm run build`.
4. Run `npm run dev`, test create/edit/delete, view switches, recurring completions, and refresh persistence.
5. Review data backup/export/import and IndexedDB migration before using this on irreplaceable data.

## Scope delivered
Task List, Kanban and deadline Calendar views; project/section fields, labels, search, filtering, priorities, recurrence, one prerequisite dependency, subtasks and checklists, task history, repository-backed persistence through the existing `useWorkspaceData()`/`useCollection()` integration. Other Phase 2 modules remain pending.

## Known limitations
- Projects/sections are currently text-based task metadata, not independent entities.
- Only one prerequisite can be edited via UI (the data model supports an array).
- Recurrence happens on marking done; only date-based recurrence, without exception schedules.
- Existing settings backup workflows may need versioned migration tests for the new fields.
- No drag-and-drop Kanban; move with status dropdown.
- This patch has not been run against a live application build in this environment.
- GitHub integration rejected branch creation (HTTP 403), so no remote branch or PR was created.
