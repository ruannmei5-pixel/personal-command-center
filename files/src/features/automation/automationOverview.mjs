// Phase 5.6.1. Read-only overview derived from existing Task rules.
// No external AI service or browser notification is triggered.
import { localDateKey, taskAlerts } from '../tasks/smartNotificationRules.mjs';
import { workflowSuggestions } from '../tasks/workflowRules.mjs';

export const OVERVIEW_WINDOWS = Object.freeze([0, 1, 3, 7]);
export function buildAutomationOverview(tasks, today = localDateKey(), days = 3) {
  if (!OVERVIEW_WINDOWS.includes(days)) throw new Error('Rentang hari tidak valid.');
  if (!Array.isArray(tasks)) throw new Error('Data Tasks harus berupa array.');
  const alerts = taskAlerts(tasks, today, days);
  const proposals = workflowSuggestions(tasks, today, days);
  return {
    total: tasks.length,
    active: tasks.filter(t => t && t.done !== true && t.status !== 'Done').length,
    overdue: alerts.filter(a => a.days < 0).length,
    approaching: alerts.filter(a => a.days >= 0).length,
    proposals: proposals.length,
    alerts: alerts.slice(0, 8),
    suggestions: proposals.slice(0, 8),
    alertCount: alerts.length,
    suggestionCount: proposals.length,
    limitApplied: alerts.length >= 30 || proposals.length >= 30,
    today,
    windowDays: days,
  };
}
