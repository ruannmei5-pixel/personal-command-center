"""Phase 5.3 CCFS AI sessions: fail-fast, idempotent file installer with backups."""
from pathlib import Path
from datetime import datetime
import shutil
import sys

ROOT = Path(__file__).resolve().parent
if len(sys.argv) < 2:
    raise SystemExit('Usage: py install.py "D:\\Projects\\Command Center\\command-center" [--check]')
target = Path(sys.argv[1]).resolve()
check = '--check' in sys.argv[2:]
server = target / 'backend/src/server.js'
shell = target / 'src/app/AppShell.jsx'
old_page = target / 'src/features/ai/AIAssistantPage.jsx'
renderer = target / 'src/features/ai/components/AiMessageRenderer.jsx'
provider = target / 'backend/src/ai/providers.mjs'
for path in (server, shell, old_page, renderer, provider):
    if not path.is_file():
        raise SystemExit(f'MISSING: {path}. Install Phase 5.2 and 5.1 first. No changes made.')
s = server.read_text(encoding='utf-8-sig')
a = shell.read_text(encoding='utf-8-sig')
if "registerAiRoutes(app,auth,asyncRoute)" not in s and "registerAiRoutes(app, auth, asyncRoute)" not in s and 'registerAiHistoryRoutes(app, auth, asyncRoute, db);' not in s:
    raise SystemExit('Could not find AI route registration in backend/src/server.js. No changes made.')
old_route = 'import("../features/ai/AIAssistantPage.jsx")'
new_route = 'import("../features/ai/AIAssistantHistoryPage.jsx")'
if old_route not in a and new_route not in a:
    raise SystemExit('Could not find lazy AI Assistant import in AppShell.jsx. No changes made.')
if "import { registerAiHistoryRoutes } from './ai/historyRoutes.js';" not in s:
    s = "import { registerAiHistoryRoutes } from './ai/historyRoutes.js';\n" + s
if 'registerAiHistoryRoutes(app, auth, asyncRoute, db);' not in s:
    anchor = 'registerAiRoutes(app,auth,asyncRoute);' if 'registerAiRoutes(app,auth,asyncRoute);' in s else 'registerAiRoutes(app, auth, asyncRoute);'
    s = s.replace(anchor, anchor + '\nregisterAiHistoryRoutes(app, auth, asyncRoute, db);', 1)
a = a.replace(old_route, new_route)
assets = {
    server: s,
    shell: a,
}
package = target / 'backend/package.json'
if not package.is_file():
    raise SystemExit(f'MISSING: {package}. No changes made.')
import json
pkg = json.loads(package.read_text(encoding='utf-8-sig'))
if 'test:ai' in pkg.get('scripts', {}):
    old_script = pkg['scripts']['test:ai']
    if 'ai.history.spec.mjs' not in old_script:
        pkg['scripts']['test:ai'] = 'node --test checks/ai.providers.spec.mjs checks/ai.history.spec.mjs'
        assets[package] = json.dumps(pkg, indent=2, ensure_ascii=False) + '\n'

for name in ('backend/migrations/002_ai_conversations.sql','backend/src/ai/historyRoutes.js','src/features/ai/AIAssistantHistoryPage.jsx','src/features/ai/ai-history.css','backend/checks/ai.history.spec.mjs'):
    assets[target / name] = (ROOT / 'files' / name).read_text(encoding='utf-8')
changes = {path: value for path,value in assets.items() if not path.exists() or path.read_text(encoding='utf-8-sig') != value}
print('Changes:', ', '.join(str(x.relative_to(target)) for x in changes) or 'none')
if check:
    print('CHECK OK — no changes applied.')
    raise SystemExit(0)
backup = target.parent / ('ccfs-phase5-3-backup-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
for path, content in changes.items():
    if path.exists():
        dest = backup / path.relative_to(target)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, dest)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding='utf-8')
    print('UPDATED', path.relative_to(target))
print('INSTALL OK. Existing-file backups:', backup)
print('NEXT: cd backend; npm run migrate; npm run start. Then run frontend build/test/lint.')
