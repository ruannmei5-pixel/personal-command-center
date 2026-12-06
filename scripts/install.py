"""Install CCFS Phase 3.5 on an existing CCFS React project, preserving user files.
Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"
"""
import json
import re
import shutil
import sys
from pathlib import Path

BUNDLE = Path(__file__).resolve().parents[1]


def require(expr, detail):
    if not expr:
        raise RuntimeError(detail)


def add_import(text, token, snippet):
    if token not in text:
        text = snippet + text
    return text


def patch_files(root):
    app = root / 'src/app/AppShell.jsx'
    routes = root / 'src/app/routes.js'
    coll = root / 'src/services/storage/collections.js'
    schemas = root / 'src/services/storage/schemas.js'
    idb = root / 'src/services/storage/indexedDbAdapter.js'
    backup = root / 'src/services/backup.js'
    vite = root / 'vite.config.js'
    pkg = root / 'package.json'
    for p in [app, routes, coll, schemas, idb, backup, vite, pkg]:
        require(p.is_file(), f'Missing CCFS file: {p}')
    updated = {}

    text = app.read_text(encoding='utf-8')
    if 'NetworkMonitorPage' not in text:
        require('const CalendarPage = lazy(' in text, 'Cannot locate lazy page imports in AppShell.jsx')
        text = text.replace('const CalendarPage = lazy(', 'const NetworkMonitorPage = lazy(() => import("../features/engineering/monitor/NetworkMonitorPage.jsx"));\nconst CalendarPage = lazy(', 1)
    if 'case "Network Monitor":' not in text:
        require('case "Quick Tools":' in text, 'Cannot locate route switch in AppShell.jsx')
        text = text.replace('      case "Quick Tools":', '      case "Network Monitor":\n        return <NetworkMonitorPage />;\n      case "Quick Tools":', 1)
    updated[app] = text

    text = routes.read_text(encoding='utf-8')
    if 'id: "Network Monitor"' not in text:
        require('id: "Developer Tools"' in text, 'Cannot locate Engineering route group')
        line = '  { id: "Network Monitor", path: "/network-monitor", group: "engineering", needsData: false, label: "Network Monitor" },\n'
        text = text.replace('  { id: "Developer Tools"', line + '  { id: "Developer Tools"', 1)
    updated[routes] = text

    text = coll.read_text(encoding='utf-8')
    if 'normMonitorDevice' not in text:
        require('from "./schemas.js";' in text, 'Cannot locate schema imports')
        text = text.replace('} from "./schemas.js";', ', normMonitorDevice } from "./schemas.js";', 1)
    if 'monitors: {' not in text:
        require('export const COLLECTIONS = {' in text, 'Cannot locate COLLECTIONS')
        text = text.replace('export const COLLECTIONS = {', 'export const COLLECTIONS = {\n  monitors: { name: "monitors", legacyKey: "cc-monitors", normalize: normMonitorDevice },', 1)
    updated[coll] = text

    text = schemas.read_text(encoding='utf-8')
    if 'export const normMonitorDevice' not in text:
        text = 'import { normalizeMonitorDevice } from "../../features/engineering/monitor/monitorModel.js";\nexport const normMonitorDevice = normalizeMonitorDevice;\n' + text
    updated[schemas] = text

    text = idb.read_text(encoding='utf-8')
    m = re.search(r'\bversion\s*=\s*(\d+)\s*,', text)
    require(m, 'Cannot locate IndexedDB version for store upgrade')
    old_version = int(m.group(1))
    if old_version < 5:
        text = text[:m.start(1)] + '5' + text[m.end(1):]
    updated[idb] = text

    text = backup.read_text(encoding='utf-8')
    if 'normMonitorDevice' not in text:
        require(' from "./storage/schemas.js";' in text, 'Cannot locate backup schema imports')
        text = text.replace('} from "./storage/schemas.js";', ', normMonitorDevice } from "./storage/schemas.js";', 1)
    if 'key: "cc-monitors"' not in text:
        require('export const BACKUP_ITEMS = [' in text, 'Cannot locate BACKUP_ITEMS')
        insert = 'export const BACKUP_ITEMS = [\n  { key: "cc-monitors", label: "Network Monitor inventory and history", kind: "list", clean: (r) => cleanList(r, normMonitorDevice) },'
        text = text.replace('export const BACKUP_ITEMS = [', insert, 1)
    updated[backup] = text

    text = vite.read_text(encoding='utf-8')
    if '"/api/monitor"' not in text and "'/api/monitor'" not in text:
        match = re.search(r'\bserver\s*:\s*{', text)
        require(match, 'Cannot locate Vite server config to insert local-agent proxy')
        text = text[:match.end()] + '\n    proxy: { "/api/monitor": { target: "http://127.0.0.1:4318", changeOrigin: false } },' + text[match.end():]
    updated[vite] = text

    data = json.loads(pkg.read_text(encoding='utf-8'))
    require(isinstance(data.get('scripts'), dict), 'package.json needs scripts object')
    data['scripts'].setdefault('monitor:agent', 'node agent/monitor-agent.mjs')
    updated[pkg] = json.dumps(data, indent=2, ensure_ascii=False) + '\n'
    return updated


def install(root):
    root = Path(root).expanduser().resolve()
    require((root / 'src/app/AppShell.jsx').is_file(), f'Not a CCFS project: {root}')
    patch = patch_files(root)  # Validate before changing any existing file.
    copies = [
        ('src/features/engineering/monitor/monitorModel.js', False),
        ('src/features/engineering/monitor/NetworkMonitorPage.jsx', False),
        ('src/features/engineering/monitor/network-monitor.css', False),
        ('src/features/engineering/monitor/__tests__/monitorModel.test.js', False),
        ('agent/agentUtils.mjs', False),
        ('agent/monitor-agent.mjs', False),
        ('agent/__tests__/agentUtils.test.mjs', False),
        ('agent/targets.json', True),
    ]
    # Preserve a user-customized targets file on repeat installs.
    for name, preserve in copies:
        src = BUNDLE / name
        target = root / name
        require(src.is_file(), f'Missing installer source {name}')
        target.parent.mkdir(parents=True, exist_ok=True)
        if preserve and target.exists():
            print(f'PRESERVED {name} (your allowlist)')
            continue
        if target.exists() and target.read_bytes() == src.read_bytes():
            print(f'UNCHANGED {name}')
            continue
        if target.exists():
            bak = target.with_name(target.name + '.pre-phase35.bak')
            if not bak.exists():
                shutil.copy2(target, bak)
        shutil.copy2(src, target)
        print(f'COPIED {name}')
    for path, content in patch.items():
        original = path.read_text(encoding='utf-8')
        if content == original:
            print(f'UNCHANGED {path.relative_to(root)}')
            continue
        bak = path.with_name(path.name + '.pre-phase35.bak')
        if not bak.exists():
            shutil.copy2(path, bak)
        path.write_text(content, encoding='utf-8')
        print(f'PATCHED {path.relative_to(root)}')
    print('\nPhase 3.5 installed. Agent is OFF until you run: npm run monitor:agent')
    print('Start Vite separately: npm run dev. Review agent/targets.json for allowed addresses.')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        print('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"')
        sys.exit(2)
    try:
        install(sys.argv[1])
    except Exception as exc:
        print('INSTALL FAILED:', exc, file=sys.stderr)
        sys.exit(1)
