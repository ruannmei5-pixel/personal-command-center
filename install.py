#!/usr/bin/env python3
"""Phase 5.6.5 — conservative installer; no backend/DB modifications."""
import argparse
from datetime import datetime
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parent
PAGE='src/features/automation/AutomationCenterPage.jsx'
FILES=['src/features/automation/automationMonitor.mjs','src/features/automation/AutomationMonitorPanel.jsx','src/features/automation/automation-monitor.css','checks/automation.monitor.spec.mjs']
OLD_IMPORT="import ScheduleReviewPanel from './ScheduleReviewPanel.jsx'; // CCFS_PHASE_5_6_4_SCHEDULE_REVIEW"
OLD_MOUNT='    <ScheduleReviewPanel dataStatus={dataStatus} />'
NEW_IMPORT="import AutomationMonitorPanel from './AutomationMonitorPanel.jsx'; // CCFS_PHASE_5_6_5_MONITOR_RECOVERY"
NEW_MOUNT='    <AutomationMonitorPanel tasks={tasks} dataStatus={dataStatus} />'
class Block(Exception): pass

def install(project, check):
    base=Path(project).expanduser().resolve()
    page=base/PAGE
    if not page.is_file(): raise Block('AutomationCenterPage.jsx tidak ditemukan.')
    raw=page.read_bytes()
    try: content=raw.decode('utf-8')
    except UnicodeError: raise Block('Kode bukan UTF-8.')
    crlf=b'\r\n' in raw
    s=content.replace('\r\n','\n')
    for token in [OLD_IMPORT, OLD_MOUNT, "import AutomationAuditPanel from './AutomationAuditPanel.jsx';", '<RuleBuilderPanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />', '</main>;']:
        if s.count(token)!=1: raise Block(f'Anchor Phase 5.6.4 tidak cocok: {token[:64]} ({s.count(token)}). Jangan memaksa pemasangan.')
    already=(NEW_IMPORT in s or NEW_MOUNT in s)
    if already and not (s.count(NEW_IMPORT)==1 and s.count(NEW_MOUNT)==1):raise Block('Integrasi Phase 5.6.5 terpasang sebagian. Tidak diubah.')
    if not already:s=s.replace(OLD_IMPORT,OLD_IMPORT+'\n'+NEW_IMPORT,1).replace(OLD_MOUNT,OLD_MOUNT+'\n'+NEW_MOUNT,1)
    changes={}
    newbytes=(s.replace('\n','\r\n') if crlf else s).encode('utf-8')
    if raw!=newbytes:changes[PAGE]=newbytes
    for path in FILES:
        src=ROOT/'payload'/path
        dest=base/path
        if not src.is_file():raise Block(f'Payload hilang: {path}. Ekstrak ZIP lengkap.')
        expected=src.read_bytes()
        if dest.exists():
            if dest.read_bytes()!=expected:raise Block(f'File {path} sudah ada dengan isi berbeda; tidak ditimpa.')
        else:changes[path]=expected
    # Check must NEVER modify project (not even backup dir).
    if check:
        print(f'CHECK OK - no files modified ({len(changes)} file perlu dipasang).');return
    if not changes:
        print('INSTALL OK - already installed');return
    backup=base/'.ccfs-backups'/('phase5-6-5-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True,exist_ok=False)
    touched=[]
    try:
        for path,data in changes.items():
            dest=base/path
            prior=dest.read_bytes() if dest.exists() else None
            if prior is not None:
                bak=backup/path;bak.parent.mkdir(parents=True,exist_ok=True);bak.write_bytes(prior)
            dest.parent.mkdir(parents=True,exist_ok=True)
            temp=dest.with_name(dest.name+'.ccfs-565-tmp')
            temp.write_bytes(data);temp.replace(dest)
            touched.append((dest,prior))
    except Exception as error:
        for dest,prior in reversed(touched):
            if prior is None:dest.unlink(missing_ok=True)
            else:dest.write_bytes(prior)
        raise Block(f'Gagal dan rollback file yang terpasang telah dicoba: {error}')
    print('INSTALL OK - Phase 5.6.5 Automation Monitoring & Recovery terpasang.')
    print('Backup:',backup)
    print('Verifikasi: node --test checks/automation.monitor.spec.mjs; npm run build; npm run lint')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('project');parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    try:install(args.project,args.check)
    except Block as e:print('INSTALL BLOCKED:',e);sys.exit(2)
