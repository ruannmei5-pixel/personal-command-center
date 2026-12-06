#!/usr/bin/env python3
"""Fail-closed Phase 5.5.5 installer. Only Task Manager integration; no data writes."""
from __future__ import annotations
import argparse
from datetime import datetime
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'payload'
TARGET = Path('src/features/tasks/TasksPage.jsx')
NEW_FILES = [
    Path('src/features/tasks/workflowRules.mjs'),
    Path('src/features/tasks/WorkflowAutomation.jsx'),
    Path('src/features/tasks/workflow-automation.css'),
    Path('checks/ai.workflow-automation.spec.mjs'),
]
IMPORT = "import WorkflowAutomation from './WorkflowAutomation.jsx';"
RENDER = '    <WorkflowAutomation tasks={tasks} setTasks={setTasks} />'
EXISTING = "    <SmartNotifications tasks={tasks} />"

class Blocked(Exception): pass

def find_unique(text, token, name):
    n = text.count(token)
    if n != 1: raise Blocked(f'{name}: expected one anchor, found {n}.')

def plan(project):
    target = project / TARGET
    if not target.is_file(): raise Blocked(f'No Task Manager: {target}')
    original = target.read_bytes()
    try: text = original.decode('utf-8-sig')
    except UnicodeError as e: raise Blocked('TasksPage.jsx is not UTF-8.') from e
    if 'export default function TasksPage({ tasks, setTasks' not in text:
        raise Blocked('TasksPage signature differs; not safe to mount workflow.')
    if 'import SmartNotifications' not in text: raise Blocked('Phase 5.5.4 notification import missing.')
    find_unique(text, EXISTING, 'Smart Notifications mount')
    if IMPORT in text or RENDER in text:
        if text.count(IMPORT)==1 and text.count(RENDER)==1 and all((project / x).is_file() and (project / x).read_bytes()==(SOURCE / x).read_bytes() for x in NEW_FILES):
            return None, 'ALREADY INSTALLED - no files modified'
        raise Blocked('Partial installation or local edits detected. No overwrite.')
    for x in NEW_FILES:
        if not (SOURCE / x).is_file(): raise Blocked(f'Package payload missing: {x}')
        if (project / x).exists(): raise Blocked(f'File already exists: {x}')
    # One known import, preserve other imports and all local user modifications.
    token = "import SmartNotifications from './SmartNotifications.jsx';"
    find_unique(text, token, 'Smart Notifications import')
    text = text.replace(token,token+'\n'+IMPORT,1)
    text = text.replace(EXISTING,EXISTING+'\n'+RENDER,1)
    # Match existing Windows newline and BOM exactly.
    if b'\r\n' in original and original.count(b'\n') == original.count(b'\r\n'):
        text = text.replace('\r\n','\n').replace('\n','\r\n')
    else: text = text.replace('\r\n','\n')
    encoded = (b'\xef\xbb\xbf' if original.startswith(b'\xef\xbb\xbf') else b'') + text.encode('utf-8')
    return {TARGET:encoded, **{x:(SOURCE / x).read_bytes() for x in NEW_FILES}}, 'CHECK OK - no files modified'

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    p.add_argument('--check',action='store_true')
    args=p.parse_args()
    project=args.project.expanduser().resolve()
    if not (project / 'package.json').is_file(): raise Blocked('Not a CCFS project: package.json missing.')
    if (project / 'package.json').read_text(encoding='utf-8').find('"name": "command-center"')<0:
        raise Blocked('package.json does not identify CCFS command-center.')
    outputs, message = plan(project)
    if outputs is None: print(message);return
    if args.check: print(message);return
    stamp=datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup=project/'.ccfs-backups'/f'phase5-5-5-{stamp}'
    backup.mkdir(parents=True,exist_ok=False)
    original=(project/TARGET).read_bytes()
    (backup / TARGET).parent.mkdir(parents=True,exist_ok=True)
    (backup/TARGET).write_bytes(original)
    created=[]
    try:
        for dest, contents in outputs.items():
            path=project/dest
            path.parent.mkdir(parents=True,exist_ok=True)
            if dest!=TARGET:
                if path.exists(): raise Blocked(f'New file created concurrently: {dest}')
                created.append(path)
            tmp=path.with_name(path.name+'.ccfs555tmp')
            if tmp.exists(): raise Blocked(f'Temporary file already exists: {tmp}')
            try:
                tmp.write_bytes(contents)
                tmp.replace(path)
            finally:
                if tmp.exists(): tmp.unlink()
        print(f'INSTALL OK - backup: {backup}')
    except BaseException:
        (project / TARGET).write_bytes(original)
        for path in created:
            if path.is_file(): path.unlink()
        raise

if __name__=='__main__':
    try: main()
    except (Blocked,OSError,UnicodeError) as e:
        print(f'INSTALL BLOCKED: {e}',file=sys.stderr)
        sys.exit(2)
