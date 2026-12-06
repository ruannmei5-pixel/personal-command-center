// CCFS Phase 5.5.5: deterministic, local-only workflow suggestions.
// No model access, no scheduling, no task writes until the user explicitly approves.
const KEY = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
export function validDateKey(value) {
  if (typeof value !== 'string' || !KEY.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}
export function localToday(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}
function signature(t) {
  return JSON.stringify([t.id,t.title,t.priority,t.deadline,t.status,t.done,t.updatedAt]);
}
export function workflowSuggestions(tasks, today, windowDays = 3) {
  if (!Array.isArray(tasks) || !validDateKey(today) || ![0,1,3,7].includes(windowDays)) return [];
  const seen = new Set();
  return tasks.flatMap(task => {
    if (!task || typeof task.id !== 'string' || !task.id || seen.has(task.id)) return [];
    seen.add(task.id);
    if (typeof task.title !== 'string' || !task.title.trim() || task.done === true || task.status === 'Done' || task.priority === 'High' || !['Low','Medium'].includes(task.priority) || !validDateKey(task.deadline)) return [];
    const remaining = daysBetween(today,task.deadline);
    if (remaining > windowDays) return [];
    return [{id:task.id,title:task.title.slice(0,140),project:typeof task.project==='string'?task.project.slice(0,70):'',deadline:task.deadline,from:'priority' in task?task.priority:'Medium',to:'High',remaining,reason:remaining<0?`Terlambat ${Math.abs(remaining)} hari`:remaining===0?'Deadline hari ini':`Deadline dalam ${remaining} hari`,signature:signature(task)}];
  }).sort((a,b)=>a.remaining-b.remaining||a.title.localeCompare(b.title,'id')).slice(0,30);
}
// The entire batch is rejected if a task changed, so a stale preview never partly overwrites changes.
export function applyWorkflowApproved(tasks, proposals, selectedIds, today, stamp, newId) {
  if (!Array.isArray(tasks) || !Array.isArray(proposals) || !Array.isArray(selectedIds) || !validDateKey(today) || typeof stamp !== 'string' || Number.isNaN(Date.parse(stamp)) || typeof newId !== 'function') return {tasks,applied:0,ok:false};
  const ids = [...new Set(selectedIds)];
  if (!ids.length || ids.length>30) return {tasks,applied:0,ok:false};
  const proposed = new Map(proposals.map(x=>[x.id,x]));
  const current = new Map(tasks.map(t=>[t.id,t]));
  const selected = [];
  for (const id of ids) {
    const p = proposed.get(id), t = current.get(id);
    if (!p || !t || signature(t)!==p.signature || p.to!=='High') return {tasks,applied:0,ok:false};
    const eligible = workflowSuggestions([t],today,7)[0];
    if (!eligible || eligible.remaining!==p.remaining || eligible.signature!==p.signature) return {tasks,applied:0,ok:false};
    selected.push(t);
  }
  const chosen = new Set(ids);
  const changed = tasks.map(t=>chosen.has(t.id)?{...t,priority:'High',updatedAt:stamp,history:[...(Array.isArray(t.history)?t.history:[]),{id:newId(),action:'Workflow: priority to High (manually approved)',at:stamp}].slice(-100)}:t);
  return {tasks:changed,applied:selected.length,ok:true};
}
