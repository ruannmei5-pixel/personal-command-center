"""Install CCFS Phase 3.4 Developer Tools without overwriting existing features.
Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"
"""
from pathlib import Path
import shutil
import sys

SRC = Path(__file__).resolve().parents[1]
FEATURE = Path('src/features/engineering/devtools')
IMPORTED = 'const DeveloperToolsPage = lazy(() => import("../features/engineering/devtools/DeveloperToolsPage.jsx"));'
CASE = '      case "Developer Tools":\n        return <DeveloperToolsPage />;\n'

def backup_once(path):
    dest = path.with_name(path.name + '.pre-phase34.bak')
    if path.exists() and not dest.exists():
        shutil.copy2(path, dest)
        print(f'Backup: {dest}')

def install(target):
    root = Path(target).expanduser().resolve()
    app = root / 'src/app/AppShell.jsx'
    if not app.is_file() or not (root / 'package.json').is_file():
        raise RuntimeError(f'Folder proyek CCFS tidak ditemukan: {root}')
    old = app.read_text(encoding='utf-8')
    new = old
    if IMPORTED not in new:
        anchor = 'const CalendarPage = lazy(() => import("../features/calendar/CalendarPage.jsx"));'
        if anchor not in new:
            raise RuntimeError('AppShell berbeda dari versi yang didukung. Tidak ada file yang diubah.')
        new = new.replace(anchor, anchor+'\n'+IMPORTED, 1)
    if 'case "Developer Tools":' not in new:
        anchor = '      case "Quick Tools":'
        if anchor not in new:
            raise RuntimeError('Case Quick Tools tidak ditemukan. Tidak ada file yang diubah.')
        new = new.replace(anchor, CASE+anchor, 1)
    # Ensure route exists, but do not modify existing routes because it should be in Phase 3.3.
    routes = (root/'src/app/routes.js').read_text(encoding='utf-8')
    if 'id: "Developer Tools"' not in routes:
        raise RuntimeError('Route Developer Tools belum ada. Pasang Navigation Restructure terlebih dahulu.')
    print('Installing Phase 3.4 Developer Tools...')
    feature_source = SRC / FEATURE
    feature_target = root / FEATURE
    if not feature_source.is_dir():
        raise RuntimeError('Source code Developer Tools tidak ditemukan di paket.')
    # Safe to replace Phase 3.4 files while retaining any unrelated existing files.
    for file in feature_source.rglob('*'):
        if not file.is_file():
            continue
        rel=file.relative_to(feature_source)
        dest=feature_target/rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists() and dest.read_bytes()==file.read_bytes():
            print(f'Unchanged: {dest.relative_to(root)}')
            continue
        backup_once(dest)
        shutil.copy2(file,dest)
        print(f'Copied: {dest.relative_to(root)}')
    if new!=old:
        backup_once(app)
        app.write_text(new, encoding='utf-8')
        print('Patched: src/app/AppShell.jsx')
    else:
        print('AppShell integration already installed.')
    print('Done. Open http://localhost:5173/#/developer-tools')

if __name__=='__main__':
    if len(sys.argv)!=2:
        print('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"')
        sys.exit(2)
    try:
        install(sys.argv[1])
    except Exception as exc:
        print('Install error:', exc)
        sys.exit(1)
