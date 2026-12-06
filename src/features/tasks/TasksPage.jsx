import { useMemo, useState } from "react";
import { CheckCircle2, Circle, Plus, Trash2, Pencil, Search } from "lucide-react";
import { confirmDelete } from "../../settingsConfig.js";
import { STATUSES, PRIORITIES, REPEAT, canComplete, completeTask, filterTasks, recordTask } from "./taskModel.js";
import "./tasks-phase2.css";
// CCFS_PHASE_5_5_4_SMART_NOTIFICATIONS
import SmartNotifications from './SmartNotifications.jsx';
import WorkflowAutomation from './WorkflowAutomation.jsx';

const blank = (priority = "Medium") => ({ title: "", description: "", priority, deadline: "", project: "", section: "", status: "Todo", repeat: "none", labels: [], dependsOn: [], subtasks: [], checklist: [] });
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const displayStatus = (task) => task.status || (task.done ? "Done" : "Todo");
function splitTags(text) { return [...new Set(text.split(",").map((x) => x.trim()).filter(Boolean))]; }

export default function TasksPage({ tasks, setTasks, defaultPriority = "Medium" }) {
  const [view, setView] = useState("List");
  const [search, setSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterProject, setFilterProject] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => blank(defaultPriority));
  const [subtaskText, setSubtaskText] = useState("");
  const [checkText, setCheckText] = useState("");
  const [feedback, setFeedback] = useState("");
  const [month, setMonth] = useState(() => new Date());
  const [detailsId, setDetailsId] = useState(null);
  const projects = useMemo(() => [...new Set(tasks.map((t) => t.project).filter(Boolean))].sort(), [tasks]);
  const visible = useMemo(() => filterTasks(tasks, { search, priority: filterPriority, project: filterProject }), [tasks, search, filterPriority, filterProject]);
  const selectedHistory = tasks.find((t) => t.id === detailsId)?.history || [];
  function change(key, value) { setForm((old) => ({ ...old, [key]: value })); }
  function reset() { setEditingId(null); setForm(blank(defaultPriority)); setSubtaskText(""); setCheckText(""); }
  function edit(task) { setEditingId(task.id); setForm({ ...blank(defaultPriority), ...task }); setFeedback(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function save(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    const normalized = { ...form, title: form.title.trim(), project: form.project.trim(), section: form.section.trim(), done: form.status === "Done", labels: [...new Set(form.labels)] };
    if (normalized.done && !canComplete(normalized, tasks)) { setFeedback("Complete the dependent tasks first."); return; }
    if (editingId) setTasks((previous) => previous.map((task) => task.id === editingId ? recordTask(task, "Edited", normalized) : task));
    else setTasks((previous) => [{ ...normalized, id: crypto.randomUUID(), createdAt: now, updatedAt: now, history: [{ id: crypto.randomUUID(), action: "Created", at: now }] }, ...previous]);
    setFeedback("Task saved."); reset();
  }
  function remove(id) { if (!confirmDelete("Delete this task?")) return; setTasks((old) => old.filter((t) => t.id !== id)); if (editingId === id) reset(); if (detailsId === id) setDetailsId(null); }
  function toggle(task) {
    if (task.done) { setTasks((old) => old.map((t) => t.id === task.id ? recordTask(t, "Reopened", { done: false, status: "Todo" }) : t)); return; }
    if (!canComplete(task, tasks)) { setFeedback("This task is blocked by an unfinished dependency."); return; }
    setTasks((old) => completeTask(old.find((t) => t.id === task.id), old).tasks);
    setFeedback("");
  }
  function setStatus(task, status) {
    if (status === "Done") { if (!task.done) toggle(task); return; }
    setTasks((old) => old.map((t) => t.id === task.id ? recordTask(t, `Moved to ${status}`, { status, done: false }) : t));
  }
  function toggleChild(task, group, id) {
    setTasks((old) => old.map((t) => t.id === task.id ? recordTask(t, `Updated ${group}`, { [group]: (t[group] || []).map((x) => x.id === id ? { ...x, done: !x.done } : x) }) : t));
  }
  function addChild(group, text, clear) {
    if (!text.trim()) return;
    change(group, [...(form[group] || []), { id: crypto.randomUUID(), title: text.trim(), done: false }]); clear("");
  }
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (start.getDay() + 6) % 7;
  const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const grid = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, index) => dateKey(new Date(start.getFullYear(), start.getMonth(), index + 1)))];
  return <main className="page-content">
    <div className="page-title"><div><span className="eyebrow">PRODUCTIVITY / PHASE 2</span><h1>Advanced Task Manager</h1><p>Projects, priorities, dependencies and recurring work in one place.</p></div></div>
    <div className="task-summary"><div><strong>{tasks.length}</strong><span>Total tasks</span></div><div><strong>{tasks.filter((t) => t.done).length}</strong><span>Completed</span></div><div><strong>{projects.length}</strong><span>Projects</span></div></div>
    <SmartNotifications tasks={tasks} />
    <WorkflowAutomation tasks={tasks} setTasks={setTasks} />
    {feedback && <p className="phase2-feedback" role="status">{feedback}</p>}
    <section className="panel task-form-panel"><div className="panel-heading"><div><h3>{editingId ? "Edit task" : "Create task"}</h3><p>Changes are saved using the existing task repository.</p></div></div>
      <form className="task-form" onSubmit={save}>
        <label>Task name<input required value={form.title} onChange={(e) => change("title", e.target.value)} placeholder="What needs to be done?" /></label>
        <label>Description<textarea rows={2} value={form.description} onChange={(e) => change("description", e.target.value)} placeholder="Optional details" /></label>
        <div className="phase2-fields">
          <label>Priority<select value={form.priority} onChange={(e) => change("priority", e.target.value)}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Status<select value={form.status} onChange={(e) => change("status", e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Deadline<input type="date" value={form.deadline} onChange={(e) => change("deadline", e.target.value)} /></label>
          <label>Repeat<select value={form.repeat} onChange={(e) => change("repeat", e.target.value)}>{REPEAT.map((v) => <option value={v} key={v}>{v}</option>)}</select></label>
          <label>Project<input value={form.project} onChange={(e) => change("project", e.target.value)} list="phase2-projects" placeholder="e.g. RIN" /><datalist id="phase2-projects">{projects.map((p) => <option key={p} value={p}/>)}</datalist></label>
          <label>Section<input value={form.section} onChange={(e) => change("section", e.target.value)} placeholder="e.g. Research" /></label>
          <label>Labels (comma separated)<input value={form.labels.join(", ")} onChange={(e) => change("labels", splitTags(e.target.value))} placeholder="coding, urgent" /></label>
          <label>Depends on<select value={form.dependsOn[0] || ""} onChange={(e) => change("dependsOn", e.target.value ? [e.target.value] : [])}><option value="">No dependency</option>{tasks.filter((t) => t.id !== editingId && !(t.dependsOn || []).includes(editingId)).map((t) => <option value={t.id} key={t.id}>{t.title}</option>)}</select></label>
        </div>
        {[["subtasks", "Subtasks", subtaskText, setSubtaskText], ["checklist", "Checklist", checkText, setCheckText]].map(([key, name, text, clear]) => <div key={key} className="phase2-child-editor"><strong>{name}</strong><div className="phase2-inline"><input value={text} onChange={(e) => clear(e.target.value)} placeholder={`Add ${name.toLowerCase()} item`} /><button type="button" className="secondary-button" onClick={() => addChild(key, text, clear)}>Add</button></div>{form[key].map((child) => <div className="phase2-child" key={child.id}><label><input type="checkbox" checked={child.done} onChange={() => change(key, form[key].map((x) => x.id === child.id ? { ...x, done: !x.done } : x))}/>{child.title}</label><button type="button" className="icon-button" aria-label={`Remove ${child.title}`} onClick={() => change(key, form[key].filter((x) => x.id !== child.id))}><Trash2 size={14}/></button></div>)}</div>)}
        <div className="form-actions"><button className="primary-button" type="submit"><Plus size={16}/>{editingId ? "Save changes" : "Add task"}</button>{editingId && <button className="secondary-button" type="button" onClick={reset}>Cancel</button>}</div>
      </form>
    </section>
    <section className="panel task-manager-panel"><div className="panel-heading"><div><h3>Workspace tasks</h3><p>Choose a view, search or filter your work.</p></div><span className="panel-count">{visible.length} shown</span></div>
      <div className="phase2-toolbar"><div className="search-box"><Search size={17}/><input aria-label="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks or labels"/></div><select aria-label="Filter priority" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}><option value="all">All priorities</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select><select aria-label="Filter project" value={filterProject} onChange={(e) => setFilterProject(e.target.value)}><option value="all">All projects</option><option value="">Inbox</option>{projects.map((p) => <option key={p}>{p}</option>)}</select></div>
      <div className="phase2-view-switch" role="group" aria-label="Task view">{["List", "Kanban", "Calendar"].map((name) => <button key={name} type="button" className={view === name ? "primary-button" : "secondary-button"} onClick={() => setView(name)}>{name}</button>)}</div>
      {visible.length === 0 && <p className="empty-message">No tasks match these filters. Clear the filters or create a task above.</p>}
      {view === "List" && <div className="managed-task-list">{visible.map((task) => <TaskCard key={task.id} task={task} onToggle={() => toggle(task)} onEdit={() => edit(task)} onDelete={() => remove(task.id)} onHistory={() => setDetailsId(task.id)} onChildToggle={toggleChild}/>)}</div>}
      {view === "Kanban" && <div className="phase2-board">{STATUSES.map((status) => <div className="phase2-column" key={status}><h4>{status} <small>{visible.filter((t) => displayStatus(t) === status).length}</small></h4>{visible.filter((t) => displayStatus(t) === status).map((task) => <div className="phase2-kanban-card" key={task.id}><TaskCard task={task} onToggle={() => toggle(task)} onEdit={() => edit(task)} onDelete={() => remove(task.id)} onHistory={() => setDetailsId(task.id)} onChildToggle={toggleChild}/><select aria-label={`Move ${task.title}`} value={displayStatus(task)} onChange={(e) => setStatus(task, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>)}</div>)}</div>}
      {view === "Calendar" && <><div className="phase2-calendar-header"><button className="secondary-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>Previous</button><strong>{month.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</strong><button className="secondary-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>Next</button></div><div className="phase2-calendar-grid">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d) => <strong key={d}>{d}</strong>)}{grid.map((key, i) => <div className="phase2-day" key={key || `pad-${i}`}>{key && <><span>{Number(key.slice(8))}</span>{visible.filter((t) => t.deadline === key).map((t) => <button className="phase2-calendar-task" key={t.id} onClick={() => edit(t)} title={t.title}>{t.title}</button>)}</>}</div>)}</div></>}
      {detailsId && <div className="phase2-history"><div className="panel-heading"><h3>Task history</h3><button className="secondary-button" onClick={() => setDetailsId(null)}>Close</button></div>{selectedHistory.length ? <ul>{selectedHistory.slice().reverse().map((h, i) => <li key={h.id || i}>{h.action} · {new Date(h.at).toLocaleString("id-ID")}</li>)}</ul> : <p>No history recorded for this task.</p>}</div>}
    </section>
    <footer className="footer"><span>Command Center For Yours Self</span><span>Productivity Core · Task Manager</span></footer>
  </main>;
}
function TaskCard({task, onToggle, onEdit, onDelete, onHistory, onChildToggle}) {
  return <article className="managed-task phase2-task-card"><button type="button" className={`task-check ${task.done ? "checked" : ""}`} onClick={onToggle} aria-label={`Toggle ${task.title}`}>{task.done ? <CheckCircle2 size={20}/> : <Circle size={20}/>}</button><div className="managed-task-info"><strong className={task.done ? "task-done" : ""}>{task.title}</strong>{task.description && <p>{task.description}</p>}<div className="task-meta"><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span><span>{displayStatus(task)}</span>{task.deadline && <span>{task.deadline}</span>}{task.project && <span>{task.project}{task.section ? ` / ${task.section}` : ""}</span>}{task.repeat && task.repeat !== "none" && <span>↻ {task.repeat}</span>}{(task.labels || []).map((label) => <span className="phase2-label" key={label}>#{label}</span>)}</div>{["subtasks", "checklist"].map((group) => (task[group] || []).length > 0 && <div className="phase2-child-group" key={group}><small>{group}</small>{task[group].map((child) => <label key={child.id}><input type="checkbox" checked={child.done} onChange={() => onChildToggle(task, group, child.id)}/>{child.title}</label>)}</div>)}</div><div className="task-actions"><button className="icon-button" type="button" onClick={onHistory} title="History" aria-label={`History ${task.title}`}>↺</button><button className="icon-button" type="button" onClick={onEdit} aria-label={`Edit ${task.title}`}><Pencil size={16}/></button><button className="icon-button delete-button" type="button" onClick={onDelete} aria-label={`Delete ${task.title}`}><Trash2 size={16}/></button></div></article>;
}
