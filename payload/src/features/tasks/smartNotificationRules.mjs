// CCFS Phase 5.5.4. Pure local deadline calculations. No network or writes.
export const NOTIFICATION_WINDOW_DAYS = Object.freeze([0, 1, 3, 7]);
export function validDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function localDateKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function daysBetween(from, to) {
  if (!validDateKey(from) || !validDateKey(to)) return null;
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}
export function taskAlerts(tasks, today, windowDays = 3) {
  if (!validDateKey(today) || !NOTIFICATION_WINDOW_DAYS.includes(windowDays)) return [];
  if (!Array.isArray(tasks)) return [];
  return tasks.filter(t => t && typeof t.id === 'string' && typeof t.title === 'string' && !t.done && validDateKey(t.deadline)).map(t => {
    const days = daysBetween(today, t.deadline);
    return { id:t.id, title:t.title.slice(0, 160), deadline:t.deadline, days, priority:t.priority || 'Medium', kind:days < 0 ? 'overdue' : days === 0 ? 'today' : 'soon' };
  }).filter(a => a.days <= windowDays).sort((a,b) => a.days-b.days || a.title.localeCompare(b.title, 'id')).slice(0, 30);
}
export function notificationFingerprint(alert) {
  return `${alert.id}|${alert.deadline}|${alert.kind}`;
}
