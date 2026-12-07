// Phase 5.6.3 — read-only audit of events already present in Tasks history.
// Not a server-side audit log; does not prove database persistence.
export const AUDIT_SOURCES = Object.freeze(['all', 'rule-builder', 'workflow']);
export const AUDIT_PERIODS = Object.freeze([7, 30, 90, 0]);
const PREFIXES = Object.freeze([
  ['Rule Builder: priority to ', 'rule-builder'],
  ['Workflow: priority to ', 'workflow'],
]);
export function identifyAuditAction(action) {
  if (typeof action !== 'string') return null;
  for (const [prefix, source] of PREFIXES) {
    if (action.startsWith(prefix) && action.endsWith(' (manually approved)')) {
      const to = action.slice(prefix.length, -' (manually approved)'.length);
      if (to === 'Medium' || to === 'High') return { source, to };
    }
  }
  return null;
}
const iso = value => typeof value === 'string' && !Number.isNaN(Date.parse(value)) && /^\d{4}-\d{2}-\d{2}T/.test(value);
export function extractAuditEvents(tasks) {
  if (!Array.isArray(tasks)) return [];
  const entries = [], seen = new Set();
  for (const task of tasks) {
    if (!task || typeof task.id !== 'string' || !Array.isArray(task.history)) continue;
    for (const item of task.history) {
      const action = identifyAuditAction(item?.action);
      if (!action || !iso(item.at)) continue;
      const at = new Date(item.at).toISOString();
      const eventId = typeof item.id === 'string' && item.id ? item.id : `${at}:${item.action}`;
      const key = `${task.id}:${eventId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({ id:key, taskId:task.id, title:String(task.title || 'Tanpa judul').slice(0,160), project:typeof task.project==='string'?task.project.slice(0,90):'', at, source:action.source, to:action.to, currentPriority:typeof task.priority==='string'?task.priority:'Unknown', action:item.action });
    }
  }
  return entries.sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id));
}
export function filterAuditEvents(events, {source='all', days=30, reference=''}={}) {
  if (!Array.isArray(events) || !AUDIT_SOURCES.includes(source) || !AUDIT_PERIODS.includes(days)) return [];
  const ref = reference ? new Date(reference) : new Date();
  if (Number.isNaN(ref.getTime())) return [];
  const start = days === 0 ? null : new Date(ref.getTime() - days * 86400000);
  return events.filter(e=>e && (source==='all'||e.source===source) && iso(e.at) && new Date(e.at)<=ref && (!start||new Date(e.at)>=start));
}
export function auditSummary(events) {
  if (!Array.isArray(events)) return {total:0, ruleBuilder:0, workflow:0, tasks:0};
  return {total:events.length, ruleBuilder:events.filter(e=>e.source==='rule-builder').length, workflow:events.filter(e=>e.source==='workflow').length, tasks:new Set(events.map(e=>e.taskId)).size};
}
function csvSafe(value) {
  let str = String(value ?? '');
  // Prevent spreadsheet formula execution when CSV is opened in Excel/Sheets.
  if (/^[\s\x00-\x1f]*[=+\-@]/.test(str)) str = "'" + str;
  return '"'+str.replaceAll('"','""')+'"';
}
export function exportAuditCsv(events) {
  const columns=['Timestamp (UTC)','Source','Task ID','Task title (current)','Project (current)','Priority after event','Priority now'];
  const lines=[columns.map(csvSafe).join(',')];
  for (const e of Array.isArray(events)?events:[]) {
    lines.push([e.at,e.source,e.taskId,e.title,e.project,e.to,e.currentPriority].map(csvSafe).join(','));
  }
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
