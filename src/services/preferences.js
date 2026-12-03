// Defaults + sanitizers for every user preference. Pure functions: no React, no storage.
// Each sanitizer accepts anything (including null or damaged data) and returns a valid object.

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

// ---- Appearance ----------------------------------------------------------
// All accents keep roughly 4.5:1 contrast with white button text in the light theme.
export const ACCENTS = [
  { id: "#5969e8", name: "Indigo", value: "#5969e8" },
  { id: "#0f7f76", name: "Teal", value: "#0f7f76" },
  { id: "#c23468", name: "Rose", value: "#c23468" },
  { id: "#a86a0a", name: "Amber", value: "#a86a0a" },
  { id: "#8a4fe0", name: "Violet", value: "#8a4fe0" },
];

export const DEFAULT_SETTINGS = { accent: ACCENTS[0].value, density: "comfortable", fontSize: "medium" };
export const FONT_ZOOM = { small: 0.94, medium: 1, large: 1.1 };

export function sanitizeAppearance(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(isObj(raw) ? raw : {}) };
  if (typeof s.accent !== "string" || !/^#[0-9a-f]{6}$/i.test(s.accent)) s.accent = DEFAULT_SETTINGS.accent;
  if (!["comfortable", "compact"].includes(s.density)) s.density = DEFAULT_SETTINGS.density;
  if (typeof s.fontSize !== "string" || !Object.hasOwn(FONT_ZOOM, s.fontSize)) s.fontSize = DEFAULT_SETTINGS.fontSize;
  return { accent: s.accent, density: s.density, fontSize: s.fontSize };
}

// ---- Profile -------------------------------------------------------------
export const PROFILE_LIMITS = { name: 40, initials: 2, bio: 160 };
export const DEFAULT_PROFILE = { displayName: "", initials: "", bio: "" };

export function sanitizeProfile(raw) {
  const r = isObj(raw) ? raw : {};
  return {
    displayName: text(r.displayName, PROFILE_LIMITS.name),
    initials: text(r.initials, PROFILE_LIMITS.initials).toUpperCase(),
    bio: text(r.bio, PROFILE_LIMITS.bio),
  };
}

export function deriveInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Y";
  const first = [...parts[0]];
  const letters = parts.length === 1 ? first.slice(0, 2) : [first[0], [...parts[parts.length - 1]][0]];
  return letters.join("").toUpperCase();
}

export const profileInitials = (profile) => profile.initials || deriveInitials(profile.displayName);

// ---- Notifications -------------------------------------------------------
export const LEAD_MINUTES = [0, 5, 10, 15, 30, 60];
export const DEFAULT_NOTIFICATIONS = {
  tasks: { enabled: false, leadDays: 0, time: "09:00" },
  calendar: { enabled: false, leadMinutes: 15 },
  timer: { enabled: false },
  sound: false,
};

export function sanitizeNotifications(raw) {
  const r = isObj(raw) ? raw : {};
  const t = isObj(r.tasks) ? r.tasks : {};
  const c = isObj(r.calendar) ? r.calendar : {};
  const f = isObj(r.timer) ? r.timer : {};
  const d = DEFAULT_NOTIFICATIONS;
  return {
    tasks: {
      enabled: t.enabled === true,
      leadDays: t.leadDays === 1 ? 1 : 0,
      time: typeof t.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time) ? t.time : d.tasks.time,
    },
    calendar: {
      enabled: c.enabled === true,
      leadMinutes: LEAD_MINUTES.includes(c.leadMinutes) ? c.leadMinutes : d.calendar.leadMinutes,
    },
    timer: { enabled: f.enabled === true },
    sound: r.sound === true,
  };
}

// ---- Dashboard -----------------------------------------------------------
export const WIDGETS = [
  { id: "welcome", label: "Welcome header", description: "Greeting, date and clock" },
  { id: "stats", label: "Statistics", description: "Task counts and progress" },
  { id: "tasks", label: "Today's tasks", description: "Your task list with quick add" },
  { id: "agenda", label: "Daily agenda", description: "Today's events and deadlines" },
  { id: "quick", label: "Quick Access", description: "Shortcuts to other pages" },
];

export const QUICK_ACCESS = [
  { id: "notes", title: "My Notes", description: "Capture your ideas", page: "Notes" },
  { id: "tasks", title: "Task Manager", description: "Organize your priorities", page: "Tasks" },
  { id: "calendar", title: "My Calendar", description: "Manage your schedule", page: "Calendar" },
  { id: "tools", title: "Quick Tools", description: "Everyday utilities", page: "Quick Tools" },
  { id: "ai", title: "AI Assistant", description: "Placeholder page, not built yet", page: "AI Assistant" },
  { id: "settings", title: "Settings", description: "Customize your workspace", page: "Settings" },
];

export const DEFAULT_DASHBOARD = {
  widgets: { welcome: true, stats: true, tasks: true, agenda: true, quick: true },
  quickAccess: ["notes", "ai", "tools", "calendar"],
};

export function sanitizeDashboard(raw) {
  const r = isObj(raw) ? raw : {};
  const w = isObj(r.widgets) ? r.widgets : {};
  const known = new Set(QUICK_ACCESS.map((q) => q.id));
  return {
    widgets: Object.fromEntries(WIDGETS.map(({ id }) => [id, w[id] !== false])),
    quickAccess: Array.isArray(r.quickAccess)
      ? [...new Set(r.quickAccess.filter((id) => typeof id === "string" && known.has(id)))]
      : [...DEFAULT_DASHBOARD.quickAccess],
  };
}
