#!/usr/bin/env python3
"""Safe, idempotent CCFS Phase 5.5.4 installer. Standard library only."""
import argparse
import datetime
import os
from pathlib import Path
import shutil
import sys
import tempfile

HERE = Path(__file__).resolve().parent
MARK = 'CCFS_PHASE_5_5_4_SMART_NOTIFICATIONS'
TARGET = 'src/features/tasks/TasksPage.jsx'
NEW = ['src/features/tasks/SmartNotifications.jsx', 'src/features/tasks/smartNotificationRules.mjs', 'src/features/tasks/smart-notifications.css', 'checks/ai.smart-notifications.spec.mjs']


def fail(message):
    raise ValueError(message)


def patch(source):
    # Detect local newline format and preserve untouched content.
    sep = '\r\n' if '\r\n' in source else '\n'
    if MARK in source:
        if source.count(MARK) != 1 or source.count('<SmartNotifications tasks={tasks} />') != 1:
            fail('Existing Phase 5.5.4 markers inconsistent; refusing to modify.')
        return source, False
    if 'SmartNotifications' in source:
        fail('An unrecognized SmartNotifications integration exists; refusing to overwrite.')
    anchors = [
        'import "./tasks-phase2.css";',
        'export default function TasksPage({ tasks, setTasks, defaultPriority = "Medium" }) {',
        '<div className="task-summary">',
        '{feedback && <p className="phase2-feedback" role="status">{feedback}</p>}',
    ]
    for anchor in anchors:
        if source.count(anchor) != 1:
            fail(f'Cannot find exactly one compatible TasksPage anchor: {anchor[:70]}')
    if source.index(anchors[2]) > source.index(anchors[3]):
        fail('Unexpected TasksPage structure.')
    source=source.replace(anchors[0], anchors[0]+sep+f'// {MARK}'+sep+"import SmartNotifications from './SmartNotifications.jsx';",1)
    source=source.replace(anchors[3], '<SmartNotifications tasks={tasks} />'+sep+'    '+anchors[3],1)
    return source, True


def atomic_write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd,name=tempfile.mkstemp(dir=str(path.parent),prefix='.ccfs-554-',suffix='.tmp')
    try:
        with os.fdopen(fd,'wb') as stream:
            stream.write(content)
        os.replace(name,path)
    finally:
        if os.path.exists(name): os.unlink(name)


def main():
    ap=argparse.ArgumentParser(description='Safe Phase 5.5.4 CCFS Smart Notifications installer')
    ap.add_argument('project',type=Path)
    ap.add_argument('--check',action='store_true')
    args=ap.parse_args()
    root=args.project.resolve()
    try:
        manifest=root/'package.json'
        if not manifest.is_file() or '"command-center"' not in manifest.read_text(encoding='utf-8'):
            fail('Not a recognized CCFS project (package.json).')
        task=root/TARGET
        if not task.is_file(): fail('TasksPage.jsx missing.')
        raw=task.read_bytes()
        source=raw.decode('utf-8')
        new_source, changed=patch(source)
        # Do not overwrite partial preexisting files or unknown modifications.
        for rel in NEW:
            src=HERE/'payload'/rel
            dst=root/rel
            if not src.is_file(): fail('Installer payload missing: '+rel)
            if dst.exists() and dst.read_bytes()!=src.read_bytes():
                fail('Existing file differs, refusing overwrite: '+rel)
        if not changed:
            for rel in NEW:
                if not (root/rel).exists(): fail('Phase marker exists but payload file missing: '+rel)
        if args.check:
            print('CHECK OK - no files modified' + (' (already installed)' if not changed else ''))
            return 0
        if not changed:
            print('INSTALL OK - already installed, no changes')
            return 0
        backup=root/'.ccfs-backups'/('smart-notifications-554-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
        backup.mkdir(parents=True,exist_ok=False)
        shutil.copy2(task, backup/'TasksPage.jsx')
        created=[]
        try:
            for rel in NEW:
                dst=root/rel
                if not dst.exists():
                    atomic_write(dst,(HERE/'payload'/rel).read_bytes())
                    created.append(dst)
            atomic_write(task,new_source.encode('utf-8'))
        except Exception:
            atomic_write(task,raw)
            for dst in created:
                dst.unlink(missing_ok=True)
            raise
        print('INSTALL OK - Phase 5.5.4 Smart Notifications installed')
        print('Backup:',backup)
        return 0
    except (ValueError,OSError,UnicodeError) as err:
        print('INSTALL BLOCKED:',err,file=sys.stderr)
        return 2

if __name__ == '__main__':
    sys.exit(main())
