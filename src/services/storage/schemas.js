import { normalizeMonitorDevice } from "../../features/engineering/monitor/monitorModel.js";
export const normMonitorDevice = normalizeMonitorDevice;
import { normalizeConfig } from "../../features/engineering/config-library/configModel.js";
// Backward-compatible validators. Optional Phase 2 fields are normalized for export/import.
import { normalizeTopology } from "../../features/engineering/topology/topologyModel.js";
export const normTopology = normalizeTopology;

export const normConfig = normalizeConfig;
export const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const isStr = (v) => typeof v === "string";
export const isDateKey = (v) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
const stringList = (v) => Array.isArray(v) ? [...new Set(v.filter(isStr).map((s) => s.trim()).filter(Boolean))] : [];
const checklist = (v) => Array.isArray(v) ? v.filter((x) => isObj(x) && isStr(x.id) && isStr(x.title)).map((x) => ({ id: x.id, title: x.title, done: x.done === true })) : [];
const history = (v) => Array.isArray(v) ? v.filter((x) => isObj(x) && isStr(x.action) && isStr(x.at) && !Number.isNaN(Date.parse(x.at))).map((x) => ({ id: isStr(x.id) ? x.id : "", action: x.action, at: x.at })).slice(-100) : [];
export function normTask(t) {
  if (!isObj(t) || !isStr(t.id) || !isStr(t.title) || typeof t.done !== "boolean") return null;
  if (!["Low", "Medium", "High"].includes(t.priority)) return null;
  const deadline = t.deadline === undefined || t.deadline === "" ? "" : isDateKey(t.deadline) ? t.deadline : null;
  if (deadline === null) return null;
  const status = ["Todo", "In Progress", "Done"].includes(t.status) ? t.status : t.done ? "Done" : "Todo";
  return { id: t.id, title: t.title, done: t.done, priority: t.priority, deadline, status,
    description: isStr(t.description) ? t.description : "", project: isStr(t.project) ? t.project : "", section: isStr(t.section) ? t.section : "",
    labels: stringList(t.labels), dependsOn: stringList(t.dependsOn).filter((id) => id !== t.id), subtasks: checklist(t.subtasks), checklist: checklist(t.checklist),
    repeat: ["none", "daily", "weekly", "monthly"].includes(t.repeat) ? t.repeat : "none", history: history(t.history),
    createdAt: isStr(t.createdAt) && !Number.isNaN(Date.parse(t.createdAt)) ? t.createdAt : "",
    updatedAt: isStr(t.updatedAt) && !Number.isNaN(Date.parse(t.updatedAt)) ? t.updatedAt : "" };
}
export function normNote(n) {
  if (!isObj(n) || !isStr(n.id) || !isStr(n.title) || !isStr(n.content)) return null;
  if (!isStr(n.updatedAt) || Number.isNaN(Date.parse(n.updatedAt))) return null;
  return {
    id: n.id, title: n.title, content: n.content, pinned: n.pinned === true, updatedAt: n.updatedAt,
    folder: isStr(n.folder) ? n.folder : "",
    tags: stringList(n.tags),
    project: isStr(n.project) ? n.project : "",
    template: isStr(n.template) ? n.template : "",
    createdAt: isStr(n.createdAt) && !Number.isNaN(Date.parse(n.createdAt)) ? n.createdAt : n.updatedAt,
  };
}

export function normEvent(e) {
  if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || !isDateKey(e.date) || !isStr(e.type)) return null;
  const time = e.time === undefined || e.time === '' ? '' : /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ? e.time : null;
  if (time === null) return null;
  const description = isStr(e.description) ? e.description : '';
  const project = isStr(e.project) ? e.project : '';
  const repeat = e.repeat === undefined ? 'none' : e.repeat;
  if (!['none', 'daily', 'weekly', 'monthly'].includes(repeat)) return null;
  const repeatUntil = e.repeatUntil === undefined || e.repeatUntil === '' ? '' : isDateKey(e.repeatUntil) && e.repeatUntil >= e.date ? e.repeatUntil : null;
  if (repeatUntil === null) return null;
  const reminder = e.reminder === undefined || e.reminder === '' || e.reminder === null ? null : e.reminder;
  if (reminder !== null && ![0, 5, 10, 15, 30, 60, 1440].includes(reminder)) return null;
  return { id: e.id, title: e.title, date: e.date, time, type: e.type,
    description, project, repeat, repeatUntil, reminder };
}
export function cleanList(raw, normalize) {
  if (!Array.isArray(raw)) return { value: null, dropped: 0 };
  const seen = new Set(); const value = []; let dropped = 0;
  for (const item of raw) { const n = normalize(item); if (!n || seen.has(n.id)) dropped++; else { seen.add(n.id); value.push(n); } }
  return { value, dropped };
}
export function partitionByValidity(raw, normalize) {
  const valid = [], invalid = [], duplicates = [], seen = new Set();
  for (const item of Array.isArray(raw) ? raw : []) {
    if (normalize(item) === null) invalid.push(item);
    else if (seen.has(item.id)) duplicates.push(item);
    else { seen.add(item.id); valid.push(item); }
  }
  return { valid, invalid, duplicates };
}

// Activity history is normalized for backup/restore without storing original record content.
export function normActivity(x) {
  if (!isObj(x) || !isStr(x.id) || !isStr(x.referenceId) || !isStr(x.title)) return null;
  if (!["tasks", "notes", "events"].includes(x.domain) || !["created", "updated", "deleted", "completed", "reopened"].includes(x.action)) return null;
  if (!isStr(x.at) || Number.isNaN(Date.parse(x.at))) return null;
  return { id: x.id, domain: x.domain, action: x.action, referenceId: x.referenceId, title: x.title, at: x.at, project: isStr(x.project) ? x.project : "" };
}

// Widget configuration is validated for backup and backend migration.
export function normWidget(value) {
  if (!isObj(value) || value.id !== "dashboard") return null;
  const ids = ["welcome", "stats", "tasks", "agenda", "quick"];
  const order = [...new Set(Array.isArray(value.order) ? value.order.filter(id => ids.includes(id)) : [])];
  const limit = (n, fallback) => Number.isInteger(n) && n >= 1 && n <= 20 ? n : fallback;
  return { id: "dashboard", order: [...order, ...ids.filter(id => !order.includes(id))],
    enabled: Object.fromEntries(ids.map(id => [id, value.enabled?.[id] !== false])),
    config: { tasks: { limit: limit(value.config?.tasks?.limit, 5), showCompleted: value.config?.tasks?.showCompleted !== false },
    agenda: { limit: limit(value.config?.agenda?.limit, 5) }, quick: { showAI: value.config?.quick?.showAI !== false } } };
}
