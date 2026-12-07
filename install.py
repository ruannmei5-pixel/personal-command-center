#!/usr/bin/env python3
"""CCFS Phase 5.6.2 — fail-closed, atomic installer with backup."""
import argparse
from datetime import datetime
from pathlib import Path
import os
import shutil
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
FILES = ROOT/'files'
APP = Path('src/app/AppShell.jsx')
PAGE = Path('src/features/automation/AutomationCenterPage.jsx')
NEW = [Path('src/features/automation/RuleBuilderPanel.jsx'), Path('src/features/automation/ruleBuilder.mjs'), Path('src/features/automation/rule-builder.css'), Path('checks/automation.rule-builder.spec.mjs')]
MARK = 'CCFS_PHASE_5_6_2_RULE_BUILDER'
ORIGINAL_CALL = '<AutomationCenterPage tasks={tasks} dataStatus={data.status} />'
NEW_CALL = '<AutomationCenterPage tasks={tasks} setTasks={setTasks} dataStatus={data.status} />'
PAGE_FUNCTION = "export default function AutomationCenterPage({ tasks = [], dataStatus = 'loading' })"
NEW_FUNCTION = "export default function AutomationCenterPage({ tasks = [], setTasks, dataStatus = 'loading' })"
IMPORT = "import './automation-center.css';"
NEW_IMPORT = "import RuleBuilderPanel from './RuleBuilderPanel.jsx'; // "+MARK
PANEL = '    <RuleBuilderPanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />'

class Block(Exception): pass

def single(text, anchor, name):
    n=text.count(anchor)
    if n!=1: raise Block(f'{name}: expected 1 matching anchor; found {n}. Refusing to alter local changes.')

def read(root,rel):
    p=root/rel
    if not p.is_file() or p.is_symlink(): raise Block(f'Required file missing or symlink: {rel}')
    raw=p.read_bytes()
    try: return raw.decode('utf-8').replace('\r\n','\n'), ('\r\n' if b'\r\n' in raw else '\n')
    except UnicodeDecodeError: raise Block(f'Not UTF-8: {rel}')

def plan(root):
    if not root.is_dir() or not (root/'package.json').is_file(): raise Block('CCFS project root not found.')
    app,an=read(root,APP)
    page,pn=read(root,PAGE)
    if MARK in page or NEW_IMPORT in page or NEW_CALL in app or 'RuleBuilderPanel' in page:
        if page.count(MARK)!=1 or page.count(NEW_IMPORT)!=1 or page.count(PANEL)!=1 or app.count(NEW_CALL)!=1 or NEW_FUNCTION not in page or ORIGINAL_CALL in app:
            raise Block('Phase 5.6.2 found partially installed or edited; refusing.')
        for f in NEW:
            if not (root/f).is_file(): raise Block(f'Phase 5.6.2 component missing: {f}')
        return {},True
    for rel in [Path('src/features/tasks/workflowRules.mjs'),Path('src/features/tasks/smartNotificationRules.mjs')]: read(root,rel)
    single(app,ORIGINAL_CALL,'Automation Center route')
    single(page,PAGE_FUNCTION,'Automation Center function')
    single(page,IMPORT,'Automation Center CSS import')
    single(page,'  </main>;','Automation Center closing')
    if '<SmartNotifications' not in (root/'src/features/tasks/TasksPage.jsx').read_text(encoding='utf-8') or '<WorkflowAutomation' not in (root/'src/features/tasks/TasksPage.jsx').read_text(encoding='utf-8'):
        raise Block('Phase 5.5.4/5.5.5 UI integration is missing.')
    if 'const setTasks = data.tasks.setItems;' not in app: raise Block('Live setTasks setter missing.')
    for rel in NEW:
        if (root/rel).exists() or (root/rel).is_symlink(): raise Block(f'File would be overwritten: {rel}')
        if not (FILES/rel).is_file(): raise Block(f'Installer payload incomplete: {rel}. Re-extract the ZIP.')
    patched_app=app.replace(ORIGINAL_CALL,NEW_CALL,1)
    patched_page=page.replace(IMPORT,IMPORT+'\n'+NEW_IMPORT,1).replace(PAGE_FUNCTION,NEW_FUNCTION,1).replace('  </main>;',PANEL+'\n  </main>;',1)
    changes={APP:patched_app.replace('\n',an).encode('utf-8'),PAGE:patched_page.replace('\n',pn).encode('utf-8')}
    for rel in NEW: changes[rel]=(FILES/rel).read_bytes()
    return changes,False

def atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,p=tempfile.mkstemp(prefix='.ccfs-562-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(data)
        os.replace(p,path)
    finally:
        if os.path.exists(p): os.unlink(p)

def main():
    cli=argparse.ArgumentParser(description='CCFS Phase 5.6.2 Workflow Rule Builder')
    cli.add_argument('project');cli.add_argument('--check',action='store_true')
    a=cli.parse_args();root=Path(a.project).expanduser().resolve()
    try:
        changes,already=plan(root)
        if already: print('ALREADY INSTALLED - no files modified');return 0
        if a.check:
            print('CHECK OK - no files modified')
            print('Will update AppShell.jsx + AutomationCenterPage.jsx and add 4 files. No database migration.')
            return 0
        backup=root/'.ccfs-backups'/('phase-5-6-2-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
        backup.mkdir(parents=True,exist_ok=False)
        for rel in [APP,PAGE]:
            dest=backup/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/rel,dest)
        added=[]
        try:
            for rel,data in changes.items():
                atomic(root/rel,data)
                if rel in NEW:added.append(root/rel)
        except Exception:
            for rel in [APP,PAGE]:atomic(root/rel,(backup/rel).read_bytes())
            for f in added:
                if f.is_file():f.unlink()
            raise
        print('INSTALL OK - Phase 5.6.2 Workflow Templates & Rule Builder installed.')
        print('Backup: '+str(backup))
        print('Verify: node --test checks/automation.rule-builder.spec.mjs && npm run build && npm run lint')
        return 0
    except (OSError,Block) as e:
        print('INSTALL BLOCKED: '+str(e));return 2

if __name__=='__main__':sys.exit(main())
