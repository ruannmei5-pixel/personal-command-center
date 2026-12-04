// Shape validators for the three user collections.
// They are shared by backup/restore and by the storage migrations, so that
// "what counts as a valid task / note / event" is defined in exactly one place.

export const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const isStr = (v) => typeof v === "string";
export const isDateKey = (v) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

// Each normalizer returns a clean item, or null when the item is unusable.
export function normTask(t) {
  if (!isObj(t) || !isStr(t.id) || !isStr(t.title) || typeof t.done !== "boolean") return null;
  if (!["Low", "Medium", "High"].includes(t.priority)) return null;
  const deadline = t.deadline === undefined || t.deadline === "" ? "" : isDateKey(t.deadline) ? t.deadline : null;
  if (deadline === null) return null;
  return { id: t.id, title: t.title, done: t.done, priority: t.priority, deadline };
}

export function normNote(n) {
  if (!isObj(n) || !isStr(n.id) || !isStr(n.title) || !isStr(n.content)) return null;
  if (!isStr(n.updatedAt) || Number.isNaN(Date.parse(n.updatedAt))) return null;
  return { id: n.id, title: n.title, content: n.content, pinned: n.pinned === true, updatedAt: n.updatedAt };
}

export function normEvent(e) {
  if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || !isDateKey(e.date) || !isStr(e.type)) return null;
  const time = e.time === undefined || e.time === "" ? "" : /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ? e.time : null;
  if (time === null) return null;
  return { id: e.id, title: e.title, date: e.date, time, type: e.type };
}

// Normalizing import: returns cleaned items, dropping unusable ones and repeated ids.
export function cleanList(raw, normalize) {
  if (!Array.isArray(raw)) return { value: null, dropped: 0 };
  const seen = new Set();
  const value = [];
  let dropped = 0;
  for (const item of raw) {
    const n = normalize(item);
    if (!n || seen.has(n.id)) dropped++;
    else {
      seen.add(n.id);
      value.push(n);
    }
  }
  return { value, dropped };
}

// Non-destructive check used by storage migrations. Unlike cleanList it keeps the ORIGINAL
// item objects (so unknown extra fields are never stripped) and reports what it rejected.
export function partitionByValidity(raw, normalize) {
  const valid = [];
  const invalid = [];
  const duplicates = [];
  const seen = new Set();
  for (const item of Array.isArray(raw) ? raw : []) {
    if (normalize(item) === null) {
      invalid.push(item);
    } else if (seen.has(item.id)) {
      duplicates.push(item);
    } else {
      seen.add(item.id);
      valid.push(item);
    }
  }
  return { valid, invalid, duplicates };
}
