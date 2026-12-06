import { STORAGE_KEYS, storageService } from "./storage/storageService.js";
import { SCHEMA_VERSION } from "./storage/migrations/schemaMigrations.js";
import { cleanList, isObj, isStr, normEvent, normNote, normTask, normActivity, normTopology, normConfig , normMonitorDevice, normWidget } from "./storage/schemas.js";
import { sanitizeAppearance, sanitizeProfile, sanitizeNotifications, sanitizeDashboard } from "./preferences.js";

export const BACKUP_APP = "command-center";
const MAX_BYTES = 5 * 1024 * 1024;

const cleanObject = (raw, sanitize) => (isObj(raw) ? { value: sanitize(raw), dropped: 0 } : { value: null, dropped: 0 });
const ids = (list) => (Array.isArray(list) ? [...new Set(list.filter(isStr))].slice(0, 50) : []);

// What a backup contains. Timer and calculator history are session data and are deliberately left out.
export const BACKUP_ITEMS = [
  { key: "cc-widgets", label: "Dashboard widget layout", kind: "list", clean: (r) => cleanList(r, normWidget) },
  { key: "cc-monitors", label: "Network Monitor inventory and history", kind: "list", clean: (r) => cleanList(r, normMonitorDevice) },
  { key: "cc-configs", label: "User network configurations", kind: "list", clean: (r) => cleanList(r, normConfig) },
  { key: "cc-topologies", label: "Network topologies", kind: "list", clean: (r) => cleanList(r, normTopology) },
  { key: STORAGE_KEYS.tasks, label: "Tasks", kind: "list", clean: (r) => cleanList(r, normTask) },
  { key: STORAGE_KEYS.notes, label: "Notes", kind: "list", clean: (r) => cleanList(r, normNote) },
  { key: STORAGE_KEYS.events, label: "Calendar events", kind: "list", clean: (r) => cleanList(r, normEvent) },
  { key: "cc-activity", label: "Activity history", kind: "list", clean: (r) => cleanList(r, normActivity) },
  { key: STORAGE_KEYS.theme, label: "Theme", kind: "value",
    clean: (r) => (["light", "dark", "system"].includes(r) ? { value: r, dropped: 0 } : { value: null, dropped: 0 }) },
  { key: STORAGE_KEYS.settings, label: "Appearance", kind: "object", clean: (r) => cleanObject(r, sanitizeAppearance) },
  { key: STORAGE_KEYS.profile, label: "Profile", kind: "object", clean: (r) => cleanObject(r, sanitizeProfile) },
  { key: STORAGE_KEYS.notifications, label: "Notification preferences", kind: "object", clean: (r) => cleanObject(r, sanitizeNotifications) },
  { key: STORAGE_KEYS.dashboard, label: "Dashboard layout", kind: "object", clean: (r) => cleanObject(r, sanitizeDashboard) },
  { key: STORAGE_KEYS.tools, label: "Quick Tools favorites", kind: "object",
    clean: (r) => (isObj(r) ? { value: { favorites: ids(r.favorites), recent: ids(r.recent) }, dropped: 0 } : { value: null, dropped: 0 }) },
];

export function buildBackup(readValue) {
  const data = {};
  for (const item of BACKUP_ITEMS) {
    const value = readValue(item.key);
    if (value !== undefined) data[item.key] = value;
  }
  return { app: BACKUP_APP, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
}

const fail = (error) => ({ ok: false, error });

export function validateBackup(textInput) {
  if (!isStr(textInput) || !textInput.trim()) return fail("The file is empty.");
  if (textInput.length > MAX_BYTES) return fail("The file is larger than 5 MB, which is far more than a Command Center backup.");

  let parsed;
  try {
    parsed = JSON.parse(textInput);
  } catch {
    return fail("This file is not valid JSON.");
  }

  if (!isObj(parsed) || parsed.app !== BACKUP_APP) return fail("This is not a Command Center backup file.");
  if (!Number.isInteger(parsed.schemaVersion) || parsed.schemaVersion < 1) return fail("The backup has no valid schema version.");
  if (parsed.schemaVersion > SCHEMA_VERSION) {
    return fail(`This backup was made by a newer version of the app (schema ${parsed.schemaVersion}). Update the app before importing it.`);
  }
  if (!isObj(parsed.data)) return fail("The backup contains no data.");

  const payload = {};
  const report = [];
  const warnings = [];

  for (const item of BACKUP_ITEMS) {
    if (!Object.hasOwn(parsed.data, item.key)) continue;
    const { value, dropped } = item.clean(parsed.data[item.key]);
    if (value === null) {
      report.push({ key: item.key, label: item.label, kind: item.kind, incoming: 0, dropped: 0, valid: false });
      warnings.push(`${item.label}: the data has the wrong format and will be skipped.`);
      continue;
    }
    payload[item.key] = value;
    report.push({ key: item.key, label: item.label, kind: item.kind, incoming: item.kind === "list" ? value.length : 1, dropped, valid: true });
    if (dropped > 0) warnings.push(`${item.label}: ${dropped} invalid or duplicate ${dropped === 1 ? "entry" : "entries"} will be skipped.`);
  }

  const known = new Set(BACKUP_ITEMS.map((i) => i.key));
  const unknown = Object.keys(parsed.data).filter((k) => !known.has(k)).length;
  if (unknown > 0) warnings.push(`${unknown} unrecognized ${unknown === 1 ? "entry" : "entries"} will be ignored.`);

  if (Object.keys(payload).length === 0) return fail("The backup has nothing this version of the app can restore.");

  return { ok: true, payload, report, warnings, exportedAt: isStr(parsed.exportedAt) ? parsed.exportedAt : null };
}

// mode "merge": only adds list items whose id is not present yet; settings and preferences are untouched.
// mode "replace": overwrites every item that is present in the backup. Items missing from the backup are never touched.
export function planRestore(payload, mode, readValue) {
  return BACKUP_ITEMS.filter((i) => Object.hasOwn(payload, i.key)).map((item) => {
    const incoming = payload[item.key];
    const current = readValue(item.key);

    if (item.kind === "list") {
      const cur = Array.isArray(current) ? current : [];
      if (mode === "replace") {
        return { key: item.key, name: item.label, write: true, value: incoming, before: cur.length, after: incoming.length };
      }
      const have = new Set(cur.map((x) => x && x.id));
      const add = incoming.filter((x) => !have.has(x.id));
      return { key: item.key, name: item.label, write: add.length > 0, value: [...cur, ...add], before: cur.length, after: cur.length + add.length };
    }

    const before = current === undefined ? 0 : 1;
    if (mode === "replace") return { key: item.key, name: item.label, write: true, value: incoming, before, after: 1 };
    return { key: item.key, name: item.label, write: false, value: null, before, after: before };
  });
}

// Writes the plan. Stops before touching anything if the browser cannot persist data.
export function applyPlan(plan) {
  if (!storageService.isPersistent()) {
    return { ok: false, error: "Your browser is blocking local storage, so the backup cannot be restored." };
  }
  for (const step of plan) {
    if (!step.write) continue;
    const res = storageService.write(step.key, step.value);
    if (!res.persisted) return { ok: false, error: `Could not save "${step.name}". Some items may already have been restored.` };
  }
  return { ok: true };
}

export function readForBackup(key) {
  return storageService.read(key, undefined);
}

export function downloadBackup() {
  const backup = buildBackup(readForBackup);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const name = `command-center-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

// Removes every key this app owns (cc-*), including corrupted-data copies. Caller reloads afterwards.
export function clearAllAppData() {
  for (const key of storageService.keys()) storageService.remove(key);
}
