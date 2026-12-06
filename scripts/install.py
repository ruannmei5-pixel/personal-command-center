"""Install Phase 2.6 as non-destructive source overlay. Does not touch user data."""
from pathlib import Path
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: py scripts/install.py "PATH_TO_COMMAND_CENTER"')
    target = Path(sys.argv[1]).expanduser().resolve()
    if not (target / 'src/app/AppShell.jsx').is_file():
        raise SystemExit('Not a CCFS project: missing src/app/AppShell.jsx')
    paths = [
        'src/app/AppShell.jsx', 'src/hooks/useWorkspaceData.js', 'src/services/storage/collections.js',
        'src/services/storage/schemas.js', 'src/services/storage/indexedDbAdapter.js',
        'src/settingsConfig.js', 'src/Settings.jsx', 'vite.config.js',
        'src/features/command-palette/CommandPalette.jsx',
        'src/features/command-palette/command-palette.css',
    ]
    original = {p: (target / p).read_text(encoding='utf-8') for p in paths}
    if 'ActivityTracker' not in original['src/app/AppShell.jsx']:
        raise SystemExit('Phase 2.5 is not installed in AppShell.jsx; install it first.')
    if 'getPaletteEntries' not in original['src/features/command-palette/CommandPalette.jsx']:
        raise SystemExit('Phase 2.4 Command Palette missing; install it first.')
    files = original.copy()

    def once(path, old, new):
        value = files[path]
        if new in value:
            return
        if old not in value:
            raise ValueError(f'Cannot patch {path}: expected anchor not found: {old[:75]!r}')
        files[path] = value.replace(old, new, 1)

    # add a first-class collection, with a single persisted dashboard record
    once('src/services/storage/collections.js',
         'export const COLLECTIONS = {',
         'export const COLLECTIONS = {\n  widgets: { name: "widgets", legacyKey: "cc-widgets", normalize: normWidget },')
    once('src/services/storage/collections.js',
         'normEvent, normNote, normTask, normActivity',
         'normEvent, normNote, normTask, normActivity, normWidget')
    if 'export function normWidget(' not in files['src/services/storage/schemas.js']:
        files['src/services/storage/schemas.js'] += '''\n// Widget configuration is validated for backup and backend migration.\nexport function normWidget(value) {\n  if (!isObj(value) || value.id !== "dashboard") return null;\n  const ids = ["welcome", "stats", "tasks", "agenda", "quick"];\n  const order = [...new Set(Array.isArray(value.order) ? value.order.filter(id => ids.includes(id)) : [])];\n  const limit = (n, fallback) => Number.isInteger(n) && n >= 1 && n <= 20 ? n : fallback;\n  return { id: "dashboard", order: [...order, ...ids.filter(id => !order.includes(id))],\n    enabled: Object.fromEntries(ids.map(id => [id, value.enabled?.[id] !== false])),\n    config: { tasks: { limit: limit(value.config?.tasks?.limit, 5), showCompleted: value.config?.tasks?.showCompleted !== false },\n    agenda: { limit: limit(value.config?.agenda?.limit, 5) }, quick: { showAI: value.config?.quick?.showAI !== false } } };\n}\n'''
    once('src/services/storage/indexedDbAdapter.js', 'version = 1,', 'version = 2,')
    # Allow upgrade from an existing IndexedDB with version 1. New store is created in onupgradeneeded.
    once('src/hooks/useWorkspaceData.js',
         'import { initialTasks } from "../features/tasks/defaultTasks.js";',
         'import { initialTasks } from "../features/tasks/defaultTasks.js";\nimport { restoreWidgets } from "../features/dashboard/widgetModel.js";')
    once('src/hooks/useWorkspaceData.js',
         '  const activity = useCollection(layer.repositories.activity, NO_ITEMS);',
         '  const activity = useCollection(layer.repositories.activity, NO_ITEMS);\n  const widgets = useCollection(layer.repositories.widgets, [restoreWidgets()]);')
    once('src/hooks/useWorkspaceData.js',
         'const all = [tasks, notes, events, activity];',
         'const all = [tasks, notes, events, activity, widgets];')
    once('src/hooks/useWorkspaceData.js',
         '  const { retry: retryActivity } = activity;',
         '  const { retry: retryActivity } = activity;\n  const { retry: retryWidgets } = widgets;')
    once('src/hooks/useWorkspaceData.js', '    retryActivity();', '    retryActivity();\n    retryWidgets();')
    once('src/hooks/useWorkspaceData.js',
         '[retryTasks, retryNotes, retryEvents, retryActivity]',
         '[retryTasks, retryNotes, retryEvents, retryActivity, retryWidgets]')
    once('src/hooks/useWorkspaceData.js',
         'return { tasks, notes, events, activity, status, error, saveError, persisted, retry };',
         'return { tasks, notes, events, activity, widgets, status, error, saveError, persisted, retry };')
    once('src/app/AppShell.jsx',
         'import ActivityPage from "../features/activity-center/ActivityPage.jsx";',
         'import ActivityPage from "../features/activity-center/ActivityPage.jsx";\nimport CommandPalette from "../features/command-palette/CommandPalette.jsx";')
    once('src/app/AppShell.jsx',
         'events={events} setActive={navigate} settings={prefs} />',
         'events={events} setActive={navigate} settings={prefs} widgets={data.widgets.items} setWidgets={data.widgets.setItems} />')
    once('src/app/AppShell.jsx',
         '      <ActivityTracker data={data} />',
         '      <ActivityTracker data={data} />\n      <CommandPalette navigate={navigate} setTasks={setTasks} setNotes={setNotes} defaultPriority={prefs.defaultPriority} onToggleTheme={toggleTheme} dataReady={data.status === "ready"} />')
    # Disable Vite's own command palette at development time: it intercepts Ctrl+K.
    files['vite.config.js'] = re.sub(r'\bdevtools\s*:\s*\{[^{}]*\}\s*,?', 'devtools: false,', files['vite.config.js'], count=1)
    if 'devtools: false' not in files['vite.config.js']:
        raise ValueError('Could not disable Vite DevTools safely')
    # Brand CCFS's own command palette, not Vite's overlay.
    p = 'src/features/command-palette/CommandPalette.jsx'
    files[p] = files[p].replace('title="Command Palette (Ctrl+K)"', 'title="DevTools CFS (Ctrl+K)"')
    files[p] = files[p].replace('aria-label="Command Palette"', 'aria-label="DevTools CFS"')
    if 'className="cp-brand"' not in files[p]:
        files[p] = files[p].replace('<section className="cp-dialog" role="dialog" aria-modal="true" aria-label="DevTools CFS">',
            '<section className="cp-dialog" role="dialog" aria-modal="true" aria-label="DevTools CFS"><div className="cp-brand">DevTools CFS <span>Command Palette</span></div>')
    style = 'src/features/command-palette/command-palette.css'
    if '.cp-brand{' not in files[style]:
        files[style] += "\n.cp-brand{padding:12px 18px 6px;font-size:15px;font-weight:800;color:var(--text);display:flex;justify-content:space-between;gap:10px}.cp-brand span{font-size:11px;font-weight:500;color:var(--muted)}\n"

    # Reuse existing Settings preferences as one-way defaults only? Not applicable: widget repo is canonical.
    # Remove competing settings switches so there is no duplicate widget state.
    p = 'src/Settings.jsx'
    for title in ['Show stats cards', 'Show quick access']:
        regex = r'\s*<Row title="' + re.escape(title) + r'"[^>]*>.*?</Row>'
        files[p], count = re.subn(regex, '', files[p], count=1, flags=re.S)
        if count != 1 and title in files[p]:
            raise ValueError('Could not remove obsolete widget option '+title)
    if 'Widget visibility, order and configuration' not in files[p]:
        needle = '      {/* QUICK TOOLS */}'
        if needle not in files[p]: raise ValueError('Settings anchor missing')
        files[p] = files[p].replace(needle, '      <section className="panel settings-section"><h3>Dashboard widgets</h3><p>Widget visibility, order and configuration are managed on the Overview page via Customize widgets.</p></section>\n\n'+needle, 1)
    # Include local backend backup. If IndexedDB is active, do not claim localStorage backup covers it.
    once('src/settingsConfig.js', '  "cc-events",', '  "cc-events",\n  "cc-widgets",')

    # Validate every patch before writing; backup files with unique suffix to avoid overwriting older backups.
    for path, content in files.items():
        if path == 'src/app/AppShell.jsx' and content.count('<CommandPalette ') != 1:
            raise ValueError('CommandPalette installation must occur exactly once')
    for path, content in files.items():
        if content == original[path]: continue
        dest = target / path
        backup = dest.with_name(dest.name + '.pre-phase26.bak')
        if not backup.exists(): shutil.copy2(dest, backup)
        dest.write_text(content, encoding='utf-8')
        print('Patched', path)
    for path in ['src/features/dashboard/DashboardPage.jsx', 'src/features/dashboard/WidgetManager.jsx',
                 'src/features/dashboard/widgetModel.js', 'src/features/dashboard/widget-manager.css',
                 'src/features/dashboard/__tests__/widgetModel.test.js']:
        dest = target / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists():
            backup = dest.with_name(dest.name + '.pre-phase26.bak')
            if not backup.exists(): shutil.copy2(dest, backup)
        shutil.copy2(ROOT / path, dest)
        print('Installed', path)
    print('Phase 2.6 installed. Run npm test, npm run lint, npm run build, npm run dev.')

if __name__ == '__main__':
    main()
