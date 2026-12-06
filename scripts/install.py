"""CCFS Phase 2.5 additive installer; run: py scripts/install.py C:\\...\\command-center"""
from pathlib import Path
import sys, shutil, re

ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) != 2:
    raise SystemExit('Usage: py scripts/install.py "PATH_TO_CCFS"')
TARGET = Path(sys.argv[1]).expanduser().resolve()
required = ["package.json", "src/app/AppShell.jsx", "src/hooks/useWorkspaceData.js", "src/services/storage/collections.js", "src/services/storage/indexedDbAdapter.js", "src/services/storage/schemas.js", "src/app/routes.js", "src/app/navigation.js", "src/services/backup.js"]
for item in required:
    if not (TARGET / item).is_file():
        raise SystemExit(f"Missing {item}; check project root. No changes applied.")

updates = {}
def edit(path, func):
    f = TARGET / path
    source = updates.get(path, f.read_text(encoding='utf-8'))
    updates[path] = func(source)

def once(text, old, new, where):
    if new in text: return text
    if text.count(old) != 1:
        raise ValueError(f"Expected unique integration point in {where}: {old[:80]}")
    return text.replace(old, new, 1)

def patch_collections(s):
    if 'activity: { name: "activity"' in s: return s
    s = once(s, 'normEvent, normNote, normTask', 'normEvent, normNote, normTask, normActivity', 'collections imports')
    return once(s, '  events: { name: "events", legacyKey: "cc-events", normalize: normEvent },', '  events: { name: "events", legacyKey: "cc-events", normalize: normEvent },\n  activity: { name: "activity", legacyKey: "cc-activity", normalize: normActivity },', 'collections')
edit('src/services/storage/collections.js', patch_collections)

def patch_schemas(s):
    if 'export function normActivity(' in s: return s
    addition = '''\n// Activity history is normalized for backup/restore without storing original record content.\nexport function normActivity(x) {\n  if (!isObj(x) || !isStr(x.id) || !isStr(x.referenceId) || !isStr(x.title)) return null;\n  if (!["tasks", "notes", "events"].includes(x.domain) || !["created", "updated", "deleted", "completed", "reopened"].includes(x.action)) return null;\n  if (!isStr(x.at) || Number.isNaN(Date.parse(x.at))) return null;\n  return { id: x.id, domain: x.domain, action: x.action, referenceId: x.referenceId, title: x.title, at: x.at, project: isStr(x.project) ? x.project : "" };\n}\n'''
    return s + addition
edit('src/services/storage/schemas.js', patch_schemas)

def patch_indexed(s):
    # Version 2 adds activity object store for already-initialized IndexedDB users.
    if 'version = 2,' in s: return s
    return once(s, 'version = 1,', 'version = 2,', 'IndexedDB version')
edit('src/services/storage/indexedDbAdapter.js', patch_indexed)

def patch_workspace(s):
    if 'const activity = useCollection(' in s: return s
    s = once(s, '  const events = useCollection(layer.repositories.events, NO_ITEMS);', '  const events = useCollection(layer.repositories.events, NO_ITEMS);\n  const activity = useCollection(layer.repositories.activity, NO_ITEMS);', 'workspace hooks')
    s = once(s, 'const all = [tasks, notes, events];', 'const all = [tasks, notes, events, activity];', 'workspace status')
    s = once(s, '  const { retry: retryEvents } = events;', '  const { retry: retryEvents } = events;\n  const { retry: retryActivity } = activity;', 'workspace retry')
    s = once(s, '    retryEvents();', '    retryEvents();\n    retryActivity();', 'workspace retry')
    s = once(s, '[retryTasks, retryNotes, retryEvents]', '[retryTasks, retryNotes, retryEvents, retryActivity]', 'workspace dependencies')
    return once(s, 'return { tasks, notes, events, status, error, saveError, persisted, retry };', 'return { tasks, notes, events, activity, status, error, saveError, persisted, retry };', 'workspace return')
edit('src/hooks/useWorkspaceData.js', patch_workspace)

def patch_routes(s):
    if 'id: "Activity"' in s: return s
    return once(s, '  { id: "Calendar", path: "/calendar", group: "workspace", needsData: true },', '  { id: "Calendar", path: "/calendar", group: "workspace", needsData: true },\n  { id: "Activity", path: "/activity", group: "workspace", needsData: true },', 'routes')
edit('src/app/routes.js',patch_routes)

def patch_navigation(s):
    if 'Activity: ActivityIcon' in s: return s
    s = once(s, 'import {\n', 'import {\n  Activity as ActivityIcon,\n', 'navigation imports')
    return once(s, '  Calendar: CalendarDays,', '  Calendar: CalendarDays,\n  Activity: ActivityIcon,', 'navigation icons')
edit('src/app/navigation.js',patch_navigation)

def patch_shell(s):
    if 'ActivityTracker' in s: return s
    s = once(s, 'import ComingSoon from "../features/placeholder/ComingSoon.jsx";', 'import ComingSoon from "../features/placeholder/ComingSoon.jsx";\nimport ActivityTracker from "../features/activity-center/ActivityTracker.jsx";\nimport ActivityPage from "../features/activity-center/ActivityPage.jsx";', 'shell imports')
    s = once(s, '      case "Calendar":', '      case "Activity":\n        return <ActivityPage activity={data.activity.items} setActivity={data.activity.setItems} navigate={navigate} />;\n      case "Calendar":', 'shell pages')
    return once(s, '    <div className="app-shell">', '    <div className="app-shell">\n      <ActivityTracker data={data} />', 'shell layout')
edit('src/app/AppShell.jsx', patch_shell)

def patch_backup(s):
    if 'label: "Activity history"' in s: return s
    s = once(s, 'normEvent, normNote, normTask', 'normEvent, normNote, normTask, normActivity', 'backup imports')
    return once(s, '  { key: STORAGE_KEYS.events, label: "Calendar events", kind: "list", clean: (r) => cleanList(r, normEvent) },', '  { key: STORAGE_KEYS.events, label: "Calendar events", kind: "list", clean: (r) => cleanList(r, normEvent) },\n  { key: "cc-activity", label: "Activity history", kind: "list", clean: (r) => cleanList(r, normActivity) },', 'backup')
edit('src/services/backup.js', patch_backup)

# Validate every patch before touching disk; work on copies and back up originals.
files = list((ROOT / 'src/features/activity-center').rglob('*'))
for path in files:
    if path.is_file():
        dest = TARGET / path.relative_to(ROOT)
        if dest.exists() and dest.read_bytes() != path.read_bytes():
            raise SystemExit(f'Existing file differs: {dest}. Refusing to overwrite it.')
for relative, new_source in updates.items():
    original = TARGET / relative
    if original.read_text(encoding='utf-8') != new_source:
        bak = original.with_name(original.name + '.pre-phase25.bak')
        if not bak.exists(): shutil.copy2(original, bak)
        original.write_text(new_source, encoding='utf-8')
        print('Patched',relative)
for path in files:
    if path.is_file():
        dest = TARGET / path.relative_to(ROOT)
        dest.parent.mkdir(parents=True,exist_ok=True)
        if not dest.exists(): shutil.copy2(path,dest); print('Added',dest.relative_to(TARGET))
print('Phase 2.5 installed. Run npm test && npm run lint && npm run build.')
