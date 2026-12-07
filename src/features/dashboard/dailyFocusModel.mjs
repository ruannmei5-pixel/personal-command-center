// CCFS Phase 6.2 — pure read-only task and agenda selectors.
// No guessed task completions, network requests or background task mutations.
export const FOCUS_STORAGE_KEY = 'ccfs:daily-focus:v1';
const MS_DAY = 86400000;
const isKey = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value;
export function localDay(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function dayDelta(day, today) {
  if (!isKey(day) || !isKey(today)) return null;
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / MS_DAY);
}
export function isOpenTask(task) {
  return !!task && typeof task.id === 'string' && task.id.length > 0 &&
    typeof task.title === 'string' && task.title.trim().length > 0 && task.done !== true && task.status !== 'Done';
}
export function taskBucket(task, today) {
  if (!isOpenTask(task)) return 'complete';
  const diff = dayDelta(task.deadline, today);
  if (diff === null) return 'unscheduled';
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'today';
  return diff <= 7 ? 'upcoming' : 'later';
}
const rank = Object.freeze({overdue:0,today:1,upcoming:2,unscheduled:3,later:4});
const priority = Object.freeze({High:0,Medium:1,Low:2});
export function buildDailyFocus(tasks, events, today) {
  if (!isKey(today) || !Array.isArray(tasks) || !Array.isArray(events)) return null;
  const unique = new Set();
  const all = [];
  for (const task of tasks) {
    if (!isOpenTask(task) || unique.has(task.id)) continue;
    unique.add(task.id);
    const bucket = taskBucket(task,today);
    all.push({id:task.id, title:task.title, bucket, deadline:isKey(task.deadline)?task.deadline:null,
      priority:typeof task.priority==='string'?task.priority:'',project:typeof task.project==='string'?task.project:''});
  }
  all.sort((a,b)=>(rank[a.bucket]??5)-(rank[b.bucket]??5) ||
    (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31') ||
    (priority[a.priority]??3)-(priority[b.priority]??3) || a.title.localeCompare(b.title,'id'));
  const counts = {overdue:0,today:0,upcoming:0,unscheduled:0,later:0};
  for (const task of all) counts[task.bucket]++;
  const agenda=events.filter(e=>e && typeof e.id==='string' && e.date===today && typeof e.title==='string' && e.title.trim())
    .slice(0,100).map(e=>({id:e.id,title:e.title,time:typeof e.time==='string'?e.time:''}))
    .sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99')||a.title.localeCompare(b.title,'id'));
  return {counts,totalOpen:all.length,all,agenda};
}
export function visibleFocusTasks(all, filter='priority', limit=8) {
  if (!Array.isArray(all)) return [];
  const selected=filter==='priority' ? all.filter(t=>['overdue','today','upcoming'].includes(t.bucket)) :
    filter==='all' ? all : all.filter(t=>t.bucket===filter);
  return selected.slice(0,Math.min(30,Math.max(1,Number.isInteger(limit)?limit:8)));
}
export function normalizeFocus(raw, today, taskIds) {
  if (!raw || typeof raw!=='object' || Array.isArray(raw) || raw.date!==today ||
    typeof raw.id!=='string' || !Array.isArray(taskIds) || !taskIds.includes(raw.id)) return null;
  return {id:raw.id,date:today};
}
export function readFocus(storage, today, taskIds) {
  try { return normalizeFocus(JSON.parse(storage?.getItem(FOCUS_STORAGE_KEY)||'null'),today,taskIds); }
  catch { return null; }
}
export function writeFocus(storage, value, today, taskIds) {
  try {
    if (!storage) return false;
    if (value===null) {storage.removeItem(FOCUS_STORAGE_KEY);return true;}
    const record=normalizeFocus({id:value,date:today},today,taskIds);
    if (!record) return false;
    storage.setItem(FOCUS_STORAGE_KEY,JSON.stringify(record));
    return true;
  } catch {return false;}
}
