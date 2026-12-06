import { ROUTES } from '../../app/routes.js';
// Metadata-only Quick Tools index: native Node tests must not import React/JSX.
// Keep these labels and IDs synchronized with quick-tools/toolRegistry.js.
const TOOLS = [
  {id:'calculator',name:'Calculator',category:'Productivity',ready:true,keywords:['math','scientific','calculate']},
  {id:'focus-timer',name:'Focus Timer',category:'Productivity',ready:true,keywords:['pomodoro','stopwatch','countdown','timer','focus']},
  {id:'quick-notes',name:'Quick Notes',category:'Productivity',ready:false,keywords:['notes','scratch']},
  {id:'network-toolkit',name:'Network Toolkit',category:'Network',ready:false,keywords:['ip','subnet','cidr','mac']},
  {id:'developer-tools',name:'Developer Tools',category:'Developer',ready:false,keywords:['json','base64','url','encode']},
  {id:'color-picker',name:'Color Picker',category:'Developer',ready:false,keywords:['hex','rgb','hsl','palette']},
  {id:'unit-converter',name:'Unit Converter',category:'Converter',ready:false,keywords:['convert','units']},
  {id:'password-generator',name:'Password Generator',category:'Security Utilities',ready:false,keywords:['password','random','security']},
];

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
