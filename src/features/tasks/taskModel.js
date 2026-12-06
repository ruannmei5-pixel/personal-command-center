export const STATUSES = ["Todo", "In Progress", "Done"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const REPEAT = ["none", "daily", "weekly", "monthly"];

export function nextDate(date, repeat) {
  if (!date || repeat === "none") return "";
  const [y, m, day] = date.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, day));
  if (repeat === "daily") d.setUTCDate(d.getUTCDate() + 1);
  if (repeat === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  if (repeat === "monthly") {
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return `${y + Math.floor(m / 12)}-${String(m % 12 + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
  }
  return d.toISOString().slice(0, 10);
}

export function canComplete(task, tasks) {
  return (task.dependsOn || []).every((id) => tasks.some((candidate) => candidate.id === id && candidate.done));
}

export function recordTask(task, action, changes = {}) {
  const now = new Date().toISOString();
  return { ...task, ...changes, updatedAt: now, history: [...(task.history || []), { id: crypto.randomUUID(), action, at: now }].slice(-100) };
}

export function completeTask(task, tasks) {
  if (!canComplete(task, tasks)) return { blocked: true, tasks };
  const completed = recordTask(task, "Completed", { done: true, status: "Done" });
  if (!task.repeat || task.repeat === "none") return { blocked: false, tasks: tasks.map((x) => x.id === task.id ? completed : x) };
  const date = nextDate(task.deadline || new Date().toISOString().slice(0, 10), task.repeat);
  const successor = { ...task, id: crypto.randomUUID(), done: false, status: "Todo", deadline: date, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), history: [], dependsOn: [], checklist: (task.checklist || []).map((c) => ({ ...c, done: false })), subtasks: (task.subtasks || []).map((s) => ({ ...s, done: false })) };
  return { blocked: false, tasks: [successor, ...tasks.map((x) => x.id === task.id ? completed : x)] };
}

export function filterTasks(tasks, { search = "", priority = "all", project = "all", status = "all" } = {}) {
  const needle = search.trim().toLowerCase();
  return tasks.filter((task) => {
    const haystack = [task.title, task.description, ...(task.labels || [])].join(" ").toLowerCase();
    return (!needle || haystack.includes(needle)) && (priority === "all" || task.priority === priority) && (project === "all" || (task.project || "") === project) && (status === "all" || (task.status || (task.done ? "Done" : "Todo")) === status);
  });
}
