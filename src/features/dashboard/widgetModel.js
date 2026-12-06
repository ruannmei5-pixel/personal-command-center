export const WIDGET_CATALOG = [
  { id: 'welcome', label: 'Welcome & clock', description: 'Greeting, date and clock' },
  { id: 'stats', label: 'Task statistics', description: 'Progress and task counts' },
  { id: 'tasks', label: 'Task list', description: 'Latest tasks and quick add' },
  { id: 'agenda', label: 'Daily agenda', description: 'Today’s events and deadlines' },
  { id: 'quick', label: 'Quick access', description: 'Links to workspace pages' },
];
export const DEFAULT_WIDGETS = {
  id: 'dashboard',
  order: WIDGET_CATALOG.map(x => x.id),
  enabled: Object.fromEntries(WIDGET_CATALOG.map(x => [x.id, true])),
  config: { tasks: { limit: 5, showCompleted: true }, agenda: { limit: 5 }, quick: { showAI: true } },
};
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export function normalizeWidgets(input) {
  const v = isObj(input) ? input : {};
  const ids = WIDGET_CATALOG.map(x => x.id);
  const ordered = Array.isArray(v.order) ? [...new Set(v.order.filter(id => ids.includes(id)))] : [];
  return {
    id: 'dashboard',
    order: [...ordered, ...ids.filter(id => !ordered.includes(id))],
    enabled: Object.fromEntries(ids.map(id => [id, v.enabled?.[id] !== false])),
    config: {
      tasks: { limit: clamp(v.config?.tasks?.limit, 1, 20, 5), showCompleted: v.config?.tasks?.showCompleted !== false },
      agenda: { limit: clamp(v.config?.agenda?.limit, 1, 20, 5) },
      quick: { showAI: v.config?.quick?.showAI !== false },
    },
  };
}
function clamp(v, min, max, fallback) {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}
export function moveWidget(record, id, offset) {
  const current = normalizeWidgets(record);
  const from = current.order.indexOf(id);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= current.order.length) return current;
  const order = [...current.order];
  order.splice(from, 1);
  order.splice(to, 0, id);
  return { ...current, order };
}
export function toggleWidget(record, id, enabled) {
  const v = normalizeWidgets(record);
  if (!Object.hasOwn(v.enabled, id)) return v;
  return { ...v, enabled: { ...v.enabled, [id]: Boolean(enabled) } };
}
export function configureWidget(record, id, patch) {
  const v = normalizeWidgets(record);
  if (!Object.hasOwn(v.config, id)) return v;
  return normalizeWidgets({ ...v, config: { ...v.config, [id]: { ...v.config[id], ...patch } } });
}
export function restoreWidgets() { return normalizeWidgets(DEFAULT_WIDGETS); }
