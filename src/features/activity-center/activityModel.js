// Pure activity calculations. No browser storage or UI side effects.
export const TRACKED_DOMAINS = ["tasks", "notes", "events"];
export const DOMAIN_LABELS = { tasks: "Task", notes: "Note", events: "Event" };
export const MAX_ACTIVITY = 500;

export function makeActivityEntry(domain, action, item, now = new Date().toISOString(), uid = () => crypto.randomUUID()) {
  return {
    id: uid(), domain, action,
    referenceId: item.id,
    title: String(item.title || "Untitled").slice(0, 160),
    at: now,
    project: typeof item.project === "string" ? item.project : "",
  };
}

// Compare snapshots after initial load. Avoid logging unchanged items and UI-only state.
export function diffCollection(domain, previous, current, now = new Date().toISOString(), uid = () => crypto.randomUUID()) {
  const oldById = new Map(previous.map((x) => [x.id, x]));
  const newById = new Map(current.map((x) => [x.id, x]));
  const changes = [];
  for (const item of current) {
    const before = oldById.get(item.id);
    if (!before) changes.push(makeActivityEntry(domain, "created", item, now, uid));
    else if (JSON.stringify(before) !== JSON.stringify(item)) {
      const action = domain === "tasks" && Boolean(before.done) !== Boolean(item.done)
        ? (item.done ? "completed" : "reopened") : "updated";
      changes.push(makeActivityEntry(domain, action, item, now, uid));
    }
  }
  for (const item of previous) {
    if (!newById.has(item.id)) changes.push(makeActivityEntry(domain, "deleted", item, now, uid));
  }
  return changes;
}

export function filterActivity(entries, { query = "", domain = "all", action = "all" } = {}) {
  const q = query.trim().toLowerCase();
  return entries.filter((entry) =>
    (domain === "all" || entry.domain === domain) &&
    (action === "all" || entry.action === action) &&
    (!q || [entry.title, entry.project, entry.action, entry.domain].some((v) => String(v || "").toLowerCase().includes(q)))
  ).sort((a, b) => b.at.localeCompare(a.at));
}

export function capActivity(entries) {
  return entries.slice(-MAX_ACTIVITY);
}
