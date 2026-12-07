// CCFS Phase 5.6.2 — local deterministic rules, explicitly reviewed edits only.
export const RULE_WINDOWS = Object.freeze([0, 1, 3, 7, 14]);
export const RULE_PRIORITIES = Object.freeze(['Any', 'Low', 'Medium']);
export const RULE_TARGETS = Object.freeze(['Medium', 'High']);
const DAY = 86400000;
const validDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0,10) === v;
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj,key);
export function normalizeRule(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.id !== 'string' || !/^[a-zA-Z0-9_-]{1,90}$/.test(raw.id)) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.trim().length > 70) return null;
  if (!RULE_PRIORITIES.includes(raw.from) || !RULE_TARGETS.includes(raw.to) || !RULE_WINDOWS.includes(raw.days)) return null;
  if (typeof raw.project !== 'string' || raw.project.length > 80 || typeof raw.includeOverdue !== 'boolean' || typeof raw.enabled !== 'boolean') return null;
  if (raw.from === 'Medium' && raw.to === 'Medium') return null;
  return {id:raw.id,name:raw.name.trim(),from:raw.from,to:raw.to,days:raw.days,project:raw.project.trim(),includeOverdue:raw.includeOverdue,enabled:raw.enabled};
}
export const TEMPLATES = Object.freeze([
 {id:'deadline-urgent',name:'Deadline mendesak → High',from:'Any',to:'High',days:3,project:'',includeOverdue:true,enabled:true},
 {id:'overdue-high',name:'Tugas terlambat → High',from:'Any',to:'High',days:0,project:'',includeOverdue:true,enabled:true},
 {id:'low-medium',name:'Low segera → Medium',from:'Low',to:'Medium',days:7,project:'',includeOverdue:false,enabled:true},
]);
export function safeReadRules(storage) {
  try {
    const parsed=JSON.parse(storage.getItem('ccfs:auto:rules:562')||'null');
    if (!Array.isArray(parsed)) return [];
    const used=new Set(), result=[];
    for(const item of parsed.slice(0,15)) {const rule=normalizeRule(item);if(rule&&!used.has(rule.id)){used.add(rule.id);result.push(rule);}}
    return result;
  } catch { return []; }
}
export function saveRules(storage,rules) {
  if (!Array.isArray(rules)||rules.length>15||rules.some(r=>!normalizeRule(r))||new Set(rules.map(r=>r.id)).size!==rules.length) return false;
  try {storage.setItem('ccfs:auto:rules:562',JSON.stringify(rules.map(normalizeRule)));return true;}catch{return false;}
}
function taskSignature(t) {return JSON.stringify([t.id,t.title,t.priority,t.status,t.done,t.deadline,t.project,t.updatedAt]);}
export function proposeRule(tasks, rawRule, today) {
  const rule=normalizeRule(rawRule);
  if (!rule || !rule.enabled || !validDate(today) || !Array.isArray(tasks)) return [];
  const seen=new Set(), result=[];
  for(const task of tasks){
    if (!task||typeof task.id!=='string'||!task.id||seen.has(task.id))continue;
    seen.add(task.id);
    if(typeof task.title!=='string'||!task.title.trim()||task.done===true||task.status==='Done'||!validDate(task.deadline))continue;
    if(!['Low','Medium'].includes(task.priority)||task.priority===rule.to)continue;
    if(rule.from!=='Any' && task.priority!==rule.from)continue;
    if(rule.to==='Medium' && task.priority!=='Low')continue;
    if(rule.project && task.project!==rule.project)continue;
    const delta=Math.round((Date.parse(`${task.deadline}T00:00:00Z`)-Date.parse(`${today}T00:00:00Z`))/DAY);
    if(delta>rule.days||(delta<0&&!rule.includeOverdue))continue;
    result.push({id:task.id,title:task.title.slice(0,140),from:task.priority,to:rule.to,deadline:task.deadline,days:delta,project:task.project||'',signature:taskSignature(task)});
  }
  return result.sort((a,b)=>a.days-b.days||a.title.localeCompare(b.title,'id')).slice(0,30);
}
export function applyApprovedRule(tasks,rawRule,proposals,selectedIds,today,stamp,newId){
  const rule=normalizeRule(rawRule);
  if(!rule||!rule.enabled||!Array.isArray(tasks)||!Array.isArray(proposals)||!Array.isArray(selectedIds)||!validDate(today)||typeof stamp!=='string'||Number.isNaN(Date.parse(stamp))||typeof newId!=='function')return {ok:false,applied:0,tasks};
  const ids=[...new Set(selectedIds)];
  if(ids.length===0||ids.length>30||ids.length!==selectedIds.length)return {ok:false,applied:0,tasks};
  const expected=new Map(proposals.map(p=>[p.id,p]));
  const eligible=new Map(proposeRule(tasks,rule,today).map(p=>[p.id,p]));
  if(ids.some(id=>!expected.has(id)||!eligible.has(id)||expected.get(id).signature!==eligible.get(id).signature||expected.get(id).to!==eligible.get(id).to))return {ok:false,applied:0,tasks};
  const chosen=new Set(ids);
  const updated=tasks.map(t=>chosen.has(t.id)?{...t,priority:rule.to,updatedAt:stamp,history:[...(Array.isArray(t.history)?t.history:[]),{id:newId(),action:'Rule Builder: priority to '+rule.to+' (manually approved)',at:stamp}].slice(-100)}:t);
  return {ok:true,applied:ids.length,tasks:updated};
}
