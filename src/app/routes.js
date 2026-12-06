// Route table: the single source of truth for page ids, URL paths, navigation groups and keyboard shortcuts.
// Pure data and functions (no React), so it can be tested directly.
//
// Routing uses the URL hash (#/tasks). It needs no server rewrite rules, works when the app is opened from any
// static host, supports the browser back button, and makes every page bookmarkable.
//
// `id` is the page name the rest of the app already uses (settings.startPage, breadcrumbs), so nothing else changes.

export const ROUTES = [
  { id: "Overview", path: "/overview", group: "workspace", needsData: true },
  { id: "Tasks", path: "/tasks", group: "workspace", needsData: true },
  { id: "Notes", path: "/notes", group: "workspace", needsData: true },
  { id: "Calendar", path: "/calendar", group: "workspace", needsData: true },
  { id: "Activity", path: "/activity", group: "workspace", needsData: true },
  { id: "AI Assistant", path: "/ai-assistant", group: "workspace", needsData: false, badge: "AI" },
  { id: "Quick Tools", path: "/quick-tools", group: "workspace", needsData: false },
  { id: "Settings", path: "/settings", group: "preferences", needsData: true },
];

export const DEFAULT_ROUTE_ID = "Overview";

export const getRoute = (id) => ROUTES.find((r) => r.id === id) ?? null;
export const pathForRoute = (id) => (getRoute(id) ?? getRoute(DEFAULT_ROUTE_ID)).path;
export const hashForRoute = (id) => `#${pathForRoute(id)}`;

// "#/tasks" or "#/tasks?x=1" -> route, otherwise null.
export function routeFromHash(hash) {
  if (typeof hash !== "string" || !hash.startsWith("#/")) return null;
  const path = hash.slice(1).split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
  return ROUTES.find((r) => r.path === path) ?? null;
}

// The route to show for a hash, or the fallback page (start page) when the hash is empty or unknown.
export function resolveRoute(hash, fallbackId = DEFAULT_ROUTE_ID) {
  return routeFromHash(hash) ?? getRoute(fallbackId) ?? getRoute(DEFAULT_ROUTE_ID);
}

// Alt + 1..N follows the order of ROUTES.
export const routeForShortcut = (digit) => ROUTES[digit - 1] ?? null;
