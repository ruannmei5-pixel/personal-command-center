import { SHORTCUT_PAGES } from "../settingsConfig.js";
// Route table: the single source of truth for page ids, URL paths, navigation groups and keyboard shortcuts.
// Pure data and functions (no React), so it can be tested directly.
//
// Routing uses the URL hash (#/tasks). It needs no server rewrite rules, works when the app is opened from any
// static host, supports the browser back button, and makes every page bookmarkable.
//
// `id` is the page name the rest of the app already uses (settings.startPage, breadcrumbs), so nothing else changes.

export const ROUTES = [
  { id: "Overview", path: "/overview", group: "workspace", needsData: true, label: "Overview" },
  { id: "Tasks", path: "/tasks", group: "workspace", needsData: true, label: "Tasks & Projects" },
  { id: "Notes", path: "/notes", group: "workspace", needsData: true, label: "Knowledge Base" },
  { id: "Calendar", path: "/calendar", group: "workspace", needsData: true, label: "Calendar" },
  { id: "Analytics", path: "/analytics", group: "workspace", needsData: false, label: "Analytics" },
  { id: "Network Toolkit", path: "/network-toolkit", group: "engineering", needsData: false, label: "Network Toolkit" },
  { id: "Network Topology", path: "/network-topology", group: "engineering", needsData: true, label: "Topology Designer" },
  { id: "Configuration Library", path: "/configuration-library", group: "engineering", needsData: false, label: "Configuration Library" },
  { id: "Developer Tools", path: "/developer-tools", group: "engineering", needsData: false, label: "Developer Tools" },
  { id: "Network Monitor", path: "/network-monitor", group: "engineering", needsData: false, label: "Network Monitor" },
  { id: "Security Posture", path: "/security-posture", group: "engineering", needsData: true, label: "Security Posture" },
  { id: "AI Assistant", path: "/ai-assistant", group: "intelligence", needsData: false, label: "AI Assistant", badge: "AI" },
  { id: "Automation Center", path: "/automation-center", group: "intelligence", needsData: false, label: "Automation Center" },
  { id: "Command Palette", path: "/command-palette", group: "intelligence", needsData: false, label: "Command Palette" },
  { id: "Quick Tools", path: "/quick-tools", group: "system", needsData: false, label: "Quick Tools" },
  { id: "Activity", path: "/activity", group: "system", needsData: true, label: "Activity Center" },
  { id: "Integrations", path: "/integrations", group: "system", needsData: false, label: "Integrations" },
  { id: "Settings", path: "/settings", group: "system", needsData: true, label: "Settings" },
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
export const routeForShortcut = (digit) => getRoute(SHORTCUT_PAGES[digit - 1]) ?? null;
