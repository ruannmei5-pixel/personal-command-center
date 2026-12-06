"""Patch only AppShell.jsx; preserve all pre-existing CCFS feature pages."""
from pathlib import Path
import shutil, sys

if len(sys.argv) != 2:
    raise SystemExit('Usage: py scripts/install.py "C:\\path\\to\\command-center"')
root = Path(sys.argv[1]).expanduser().resolve()
source = Path(__file__).resolve().parents[1]
app = root / 'src/app/AppShell.jsx'
if not app.exists() or not (root / 'package.json').exists():
    raise SystemExit('ERROR: invalid CCFS project folder (AppShell.jsx/package.json not found)')
s = app.read_text(encoding='utf-8')
marker = 'import CommandPalette from "../features/command-palette/CommandPalette.jsx";'
anchor = 'import Sidebar from "../components/layout/Sidebar.jsx";'
mount = '<CommandPalette navigate={navigate} setTasks={setTasks} setNotes={setNotes} defaultPriority={prefs.defaultPriority} onToggleTheme={toggleTheme} dataReady={data.status === "ready"} />'
if marker not in s:
    if s.count(anchor) != 1:
        raise SystemExit('ERROR: AppShell import anchor not found. No files modified.')
    s = s.replace(anchor, marker + '\n' + anchor)
if mount not in s:
    anchor2 = '<div className="app-shell">'
    if s.count(anchor2) != 1:
        raise SystemExit('ERROR: AppShell mount anchor not found. No files modified.')
    s = s.replace(anchor2, anchor2 + '\n      ' + mount)
backup = app.with_suffix('.jsx.pre-phase24.bak')
if not backup.exists(): shutil.copy2(app, backup)
feature_src = source / 'src/features/command-palette'
feature_dst = root / 'src/features/command-palette'
feature_dst.mkdir(parents=True, exist_ok=True)
for f in feature_src.rglob('*'):
    if f.is_file():
        dest = feature_dst / f.relative_to(feature_src)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
app.write_text(s, encoding='utf-8')
print('OK: Command Palette installed. Backup:', backup)
print('Next: npm test && npm run lint && npm run build && npm run dev')
