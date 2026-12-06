#!/usr/bin/env python3
"""CCFS Phase 5.4.9. Minimal additive extension, no main AI/AppShell edits."""
from pathlib import Path
from datetime import datetime
import argparse
import shutil
import sys

HERE = Path(__file__).resolve().parent
PAYLOAD = HERE / 'payload'
TARGET = Path('src/features/ai/components/TaskInsightsPanel.jsx')
PAYLOAD_FILES = (
    Path('src/features/ai/weeklyReview.mjs'),
    Path('src/features/ai/components/WeeklyReviewPanel.jsx'),
    Path('src/features/ai/weekly-review.css'),
    Path('checks/ai.weekly-review.spec.mjs'),
)
ANCHOR_IMPORT = "import ProductivityDashboard from './ProductivityDashboard.jsx'; // CCFS_PHASE_5_4_8_PRODUCTIVITY"
ANCHOR_MOUNT = '        <ProductivityDashboard tasks={tasks} ready={ready} />'
MARKER = 'CCFS_PHASE_5_4_9_WEEKLY_REVIEW'
ADD_IMPORT = "import WeeklyReviewPanel from './WeeklyReviewPanel.jsx'; // " + MARKER
ADD_MOUNT = '        <WeeklyReviewPanel tasks={tasks} ready={ready} disabled={disabled} currentPrompt={currentPrompt} hasApprovedContext={hasApprovedContext} onUsePrompt={onUsePrompt} />'

def patch(src: str) -> str:
    crlf = '\r\n' in src
    s = src.replace('\r\n', '\n')
    if MARKER in s or '<WeeklyReviewPanel ' in s:
        if s.count(ADD_IMPORT) == 1 and s.count(ADD_MOUNT) == 1:
            return src
        raise ValueError('Partial Phase 5.4.9 detected. Refusing to duplicate or overwrite.')
    needed = [
        'export default function TaskInsightsPanel',
        'onUsePrompt', 'hasApprovedContext', 'currentPrompt',
        'ready?summarizeTasks(tasks',
        '<div className="ccfs-insights-metrics">',
        ANCHOR_IMPORT, ANCHOR_MOUNT,
    ]
    absent = [x for x in needed if x not in s]
    if absent:
        raise ValueError('Existing Task Insights 5.4.7/5.4.8 structure differs: ' + ', '.join(absent))
    if s.count(ANCHOR_IMPORT) != 1 or s.count(ANCHOR_MOUNT) != 1:
        raise ValueError('Dashboard mount/import not uniquely identified. No changes made.')
    s = s.replace(ANCHOR_IMPORT, ANCHOR_IMPORT + '\n' + ADD_IMPORT, 1)
    s = s.replace(ANCHOR_MOUNT, ANCHOR_MOUNT + '\n' + ADD_MOUNT, 1)
    return s.replace('\n','\r\n') if crlf else s

def build_plan(project: Path):
    required = [project/'package.json', project/TARGET,
                project/'src/features/ai/productivityDashboard.mjs',
                project/'src/features/ai/components/ProductivityDashboard.jsx',
                project/'src/features/ai/weeklyReview.mjs']
    # Last path is new, so check the first four only.
    for file in required[:-1]:
        if not file.is_file():
            raise ValueError('Required Phase 5.4.8 file missing: ' + str(file.relative_to(project)))
        if file.is_symlink(): raise ValueError('Refusing symlink: ' + str(file))
    if not (project/'src/features/ai/AIAssistantUnifiedPage.jsx').is_file():
        raise ValueError('AI Assistant page not found.')
    if not (project/'src/app/AppShell.jsx').is_file():
        raise ValueError('AppShell missing.')
    files = {TARGET: patch((project/TARGET).read_bytes().decode('utf-8')).encode('utf-8')}
    for name in PAYLOAD_FILES:
        source = PAYLOAD / name
        dest = project / name
        if not source.is_file(): raise ValueError('Payload incomplete: ' + str(name))
        if dest.is_symlink(): raise ValueError('Refusing symlink: ' + str(name))
        blob = source.read_bytes()
        if dest.exists() and dest.read_bytes() != blob:
            raise ValueError('Existing file differs (will not overwrite): ' + str(name))
        files[name] = blob
    return files

def main():
    parser = argparse.ArgumentParser(description='Install Phase 5.4.9 into CCFS (no database changes).')
    parser.add_argument('project',type=Path)
    parser.add_argument('--check',action='store_true',help='Validate without modifying anything')
    args = parser.parse_args()
    root = args.project.expanduser().resolve()
    files = build_plan(root)
    changes = {name:data for name,data in files.items() if not (root/name).is_file() or (root/name).read_bytes()!=data}
    print('PRECHECK PASS')
    for name in files: print(('CHANGE ' if name in changes else 'UNCHANGED ')+str(name))
    if args.check:
        print('CHECK OK - no files modified');return
    if not changes:
        print('Already installed. No changes required.');return
    backup = root/'.ccfs-backups'/('phase-549-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    originals = {}
    touched = []
    try:
        for rel in changes:
            dest = root/rel
            if dest.exists():
                originals[rel] = dest.read_bytes()
                bak = backup/rel
                bak.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(dest,bak)
        for rel,data in changes.items():
            dest = root/rel
            dest.parent.mkdir(parents=True,exist_ok=True)
            temp = dest.with_name(dest.name+'.phase549-tmp')
            if temp.exists(): raise ValueError('Temporary installation file exists: '+str(temp))
            try:
                temp.write_bytes(data)
                touched.append(rel)
                temp.replace(dest)
            finally:
                temp.unlink(missing_ok=True)
    except Exception:
        for rel in reversed(touched):
            dst=root/rel
            if rel in originals: dst.write_bytes(originals[rel])
            else: dst.unlink(missing_ok=True)
        raise
    print('INSTALL OK - changed:',len(changes))
    print('Backup code:',backup)
    print('Verify: node --test checks/ai.weekly-review.spec.mjs && npm run build && npm run lint')

if __name__=='__main__':
    try: main()
    except (ValueError,OSError,UnicodeError) as exc:
        print('INSTALL BLOCKED:',exc,file=sys.stderr)
        sys.exit(1)
