// CCFS Phase 6 UX: truthful, local-only dashboard aggregation; no database or API calls.
export const PERIODS = Object.freeze([7, 30, 90]);
export const FILTERS = Object.freeze(['all', 'open', 'done']);
const MAX_ITEMS = 20000;
const DAY = 86400000;
const validDate = d => {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const ms = Date.parse(d + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === d;
};
export function localDate(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
const dateDelta = (value, today) => Math.round((Date.parse(value+'T00:00:00Z') - Date.parse(today+'T00:00:00Z'))/DAY);
const done = t => Boolean(t?.done) || t?.status === 'Done';
const label = (s, fallback) => typeof s === 'string' && s.trim() ? s.trim().slice(0,80) : fallback;

export function calculateAnalytics(tasks, events, {today=localDate(), period=7, filter='all'}={}) {
  if (!Array.isArray(tasks) || !Array.isArray(events) || !validDate(today) || !PERIODS.includes(period) || !FILTERS.includes(filter)) return null;
  const selected = tasks.slice(0,MAX_ITEMS).filter(t => t && typeof t === 'object' && (filter === 'all' || (filter === 'done' ? done(t) : !done(t))));
  const summary = {total:selected.length, complete:0, open:0, overdue:0, dueSoon:0, withDeadline:0, completion:0, events:0};
  const priorities = {High:0, Medium:0, Low:0, Other:0};
  const status = {Todo:0, 'In Progress':0, Done:0, Other:0};
  const buckets = {'Terlambat':0,'Hari ini':0,'1–3 hari':0,'4–7 hari':0,'8+ hari':0};
  const projects = new Map();
  for (const t of selected) {
    const complete = done(t);
    if (complete) summary.complete++; else summary.open++;
    const p = typeof t.priority === 'string' && Object.hasOwn(priorities,t.priority) ? t.priority : 'Other';
    priorities[p]++;
    const st = complete ? 'Done' : t.status === 'In Progress' ? 'In Progress' : t.status === 'Todo' || !t.status ? 'Todo' : 'Other';
    status[st]++;
    const project = label(t.project,'Tanpa project');
    const group = projects.get(project) || {name:project,total:0,complete:0};
    group.total++; if (complete) group.complete++;
    projects.set(project,group);
    if (validDate(t.deadline)) {
      summary.withDeadline++;
      if (!complete) {
        const delta = dateDelta(t.deadline,today);
        if (delta<0) {summary.overdue++;buckets['Terlambat']++;}
        else if (delta<period) {
          summary.dueSoon++;
          if(delta===0)buckets['Hari ini']++;
          else if(delta<=3)buckets['1–3 hari']++;
          else if(delta<=7)buckets['4–7 hari']++;
          else buckets['8+ hari']++;
        }
      }
    }
  }
  summary.completion = summary.total ? Math.round(summary.complete / summary.total * 100) : 0;
  summary.events = events.slice(0,MAX_ITEMS).filter(e=> e && validDate(e.date) && dateDelta(e.date,today)>=0 && dateDelta(e.date,today)<period).length;
  return {summary, priorities, status, buckets, projects:[...projects.values()].sort((a,b)=>b.total-a.total || a.name.localeCompare(b.name,'id')).slice(0,8),
    selected, truncated:tasks.length>MAX_ITEMS||events.length>MAX_ITEMS, period, filter, today};
}
function csvCell(value) {
  let s = String(value ?? '');
  // A task title is user-controlled. Prevent formula injection when opened in Excel/Sheets.
  if (/^[\s]*[=+@-]/.test(s) || /^[\s]*[\t\r\n]/.test(s)) s = "'" + s;
  return '"'+s.replaceAll('"','""')+'"';
}
export function analyticsCsv(report) {
  if(!report || !Array.isArray(report.selected)) return '';
  const lines = [['Task ID','Title','Project','Status','Priority','Deadline','Completed'].map(csvCell).join(',')];
  for(const t of report.selected) lines.push([t.id,t.title,t.project,t.status,t.priority,t.deadline,done(t)?'Yes':'No'].map(csvCell).join(','));
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
