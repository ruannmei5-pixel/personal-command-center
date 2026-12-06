import { ROUTES } from '../../app/routes.js';
import { TOOLS } from '../quick-tools/toolRegistry.js';

export function getPaletteEntries() {
  return [
    ...ROUTES.map((route) => ({ id: `page:${route.id}`, kind: 'page', title: route.id, subtitle: 'Open page', target: route.id, search: `${route.id} ${route.path}` })),
    ...TOOLS.map((tool) => ({ id: `tool:${tool.id}`, kind: 'tool', title: tool.name, subtitle: tool.ready ? `Quick Tools · ${tool.category}` : 'Not available yet', target: 'Quick Tools', ready: tool.ready, search: [tool.name, tool.category, tool.description, ...(tool.keywords || [])].join(' ') })),
    { id: 'command:theme', kind: 'command', title: 'Toggle light / dark theme', subtitle: 'Appearance · Safe command', action: 'theme', search: 'theme dark light appearance switch' },
    { id: 'command:today', kind: 'command', title: 'Open Calendar', subtitle: 'Schedule · Safe command', action: 'calendar', search: 'today date schedule calendar' },
  ];
}
export function searchPalette(entries, query) {
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return entries;
  return entries.filter((entry) => words.every((word) => `${entry.title} ${entry.subtitle} ${entry.search || ''}`.toLocaleLowerCase().includes(word)));
}
export function newQuickTask(title, priority = 'Medium', id = crypto.randomUUID(), now = new Date().toISOString()) {
  return { id, title: title.trim(), description: '', priority, deadline: '', done: false, status: 'Todo', project: '', section: '', labels: [], dependsOn: [], subtasks: [], checklist: [], repeat: 'none', createdAt: now, updatedAt: now, history: [{ id: `${id}-created`, action: 'Created via Command Palette', at: now }] };
}
export function newQuickNote(title, id = crypto.randomUUID(), now = new Date().toISOString()) {
  return { id, title: title.trim(), content: '', pinned: false, folder: '', tags: [], project: '', template: 'blank', createdAt: now, updatedAt: now };
}
