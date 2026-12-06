#!/usr/bin/env python3
"""CCFS Phase 5.4.8: additive-only Task Insights extension.
Preflight checks complete plan, backups source files, and rolls back on I/O failures.
No regex surgery on AI Assistant / AppShell / provider / history JSX.
"""
from pathlib import Path
from datetime import datetime
import argparse
import shutil
import sys

ROOT = Path(__file__).resolve().parent
PAYLOAD = ROOT / 'payload'
TARGET = Path('src/features/ai/components/TaskInsightsPanel.jsx')
MARKER = 'CCFS_PHASE_5_4_8_PRODUCTIVITY'
IMPORT_ANCHOR = "import '../task-insights.css';"
INSERT_ANCHOR = '        <p>Prioritas aktif:'
ADD_IMPORT = "import ProductivityDashboard from './ProductivityDashboard.jsx'; // " + MARKER
ADD_MOUNT = '        <ProductivityDashboard tasks={tasks} ready={ready} />'
EXPECTED_FILES = (
    'src/features/ai/components/ProductivityDashboard.jsx',
    'src/features/ai/productivityDashboard.mjs',
    'src/features/ai/productivity-dashboard.css',
    'checks/ai.productivity-dashboard.spec.mjs',
)

def patch(src):
    crlf = '\r\n' in src
    s = src.replace('\r\n', '\n')
    if MARKER in s or '<ProductivityDashboard ' in s:
        if s.count(ADD_IMPORT) == 1 and s.count(ADD_MOUNT) == 1:
            return s.replace('\n','\r\n') if crlf else s
        raise ValueError('Phase 5.4.8 partial installation detected; refusing to duplicate or overwrite.')
    required = ['export default function TaskInsightsPanel', 'buildInsightsPrompt',
                'summarizeTasks(', 'Task Progress Insights', 'onUsePrompt(prompt)',
                'ready?summarizeTasks(tasks', '<div className="ccfs-insights-metrics">']
    missing = [v for v in required if v not in s]
    if missing:
        raise ValueError('Task Insights 5.4.7 is absent or different: '+', '.join(missing))
    if s.count(IMPORT_ANCHOR) != 1 or s.count(INSERT_ANCHOR) != 1:
        raise ValueError('Phase 5.4.7 extension points not unique. Refusing to guess JSX locations.')
    s = s.replace(IMPORT_ANCHOR, IMPORT_ANCHOR+'\n'+ADD_IMPORT, 1)
    s = s.replace(INSERT_ANCHOR, ADD_MOUNT+'\n'+INSERT_ANCHOR, 1)
    return s.replace('\n','\r\n') if crlf else s

def plan(project):
    if not (project/'package.json').is_file() or not (project/TARGET).is_file():
        raise ValueError('Select the CCFS root directory with installed Phase 5.4.7 Task Insights.')
    required = [project/'src/features/ai/taskInsights.mjs',project/'src/app/AppShell.jsx',project/'src/features/ai/AIAssistantUnifiedPage.jsx']
    if not all(p.is_file() for p in required):
        raise ValueError('Required existing CCFS/Task Insights files are missing.')
    if any(p.is_symlink() for p in [project/TARGET,*required]):
        raise ValueError('Refusing to modify symlinked project files.')
    if not all((PAYLOAD/p).is_file() for p in EXPECTED_FILES):
        raise ValueError('Installer payload incomplete. Extract the entire ZIP first.')
    raw=(project/TARGET).read_bytes()
    # Decode without fallback; refusing unknown encodings avoids corrupting source.
    old=raw.decode('utf-8')
    new=patch(old)
    desired={TARGET:new.encode('utf-8')}
    for name in EXPECTED_FILES:
        rel=Path(name); file=project/rel; data=(PAYLOAD/rel).read_bytes()
        if file.is_symlink(): raise ValueError('Refusing symlink: '+name)
        if file.exists() and file.read_bytes()!=data:
            raise ValueError('Existing file differs; refusing overwrite: '+name)
        desired[rel]=data
    return desired

def main():
    parser=argparse.ArgumentParser(description='Phase 5.4.8 — safe dashboard extension for Task Insights')
    parser.add_argument('project',type=Path)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    project=args.project.expanduser().resolve()
    desired=plan(project)
    changes={p:b for p,b in desired.items() if not (project/p).is_file() or (project/p).read_bytes()!=b}
    print('PRECHECK PASS')
    for p in desired: print(('CHANGE ' if p in changes else 'UNCHANGED ')+str(p))
    if args.check:
        print('CHECK OK - no files modified');return
    if not changes:
        print('Already installed. No changes required.');return
    backup=project/'.ccfs-backups'/('phase-548-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    original={}
    written=[]
    try:
        for rel in changes:
            target=project/rel
            if target.exists():
                original[rel]=target.read_bytes()
                dst=backup/rel;dst.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(target,dst)
        for rel,data in changes.items():
            target=project/rel
            target.parent.mkdir(parents=True,exist_ok=True)
            temp=target.with_name(target.name+'.phase548-tmp')
            if temp.exists(): raise ValueError('Temporary installation file already exists: '+str(temp))
            try:
                temp.write_bytes(data)
                temp.replace(target)
            finally:
                temp.unlink(missing_ok=True)
            written.append(rel)
    except Exception:
        for rel in reversed(written):
            target=project/rel
            if rel in original: target.write_bytes(original[rel])
            else: target.unlink(missing_ok=True)
        raise
    print('INSTALL OK - modified files:',len(changes))
    print('Backup code:',backup)
    print('Test: node --test checks/ai.productivity-dashboard.spec.mjs; npm run build; npm run lint')

if __name__=='__main__':
    try: main()
    except (ValueError,OSError,UnicodeError) as exc:
        print('INSTALL BLOCKED:',exc,file=sys.stderr)
        sys.exit(1)
