#!/usr/bin/env python3
"""CCFS Phase 5.6.4: fail-closed, transactional-ish local-only installer."""
import argparse
import datetime
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent
FILES = [
    'src/features/automation/ScheduleReviewPanel.jsx',
    'src/features/automation/scheduleRules.mjs',
    'src/features/automation/schedule-review.css',
    'checks/automation.schedule-review.spec.mjs',
]
PAGE = 'src/features/automation/AutomationCenterPage.jsx'
IMPORT = "import ScheduleReviewPanel from './ScheduleReviewPanel.jsx'; // CCFS_PHASE_5_6_4_SCHEDULE_REVIEW"
MOUNT = '    <ScheduleReviewPanel dataStatus={dataStatus} />'
ANCHOR = '    <AutomationAuditPanel tasks={tasks} dataStatus={dataStatus} />'

class Block(Exception): pass

def run(destination, check):
    base = Path(destination).expanduser().resolve()
    if not base.is_dir(): raise Block('Folder proyek CCFS tidak ditemukan.')
    pagepath = base / PAGE
    if not pagepath.is_file(): raise Block('AutomationCenterPage.jsx tidak ditemukan.')
    raw = pagepath.read_bytes()
    newline = b'\r\n' if b'\r\n' in raw else b'\n'
    try: content = raw.decode('utf-8')
    except UnicodeError: raise Block('File halaman bukan UTF-8.')
    text = content.replace('\r\n','\n')
    requirements = [
      "import RuleBuilderPanel from './RuleBuilderPanel.jsx';",
      "import AutomationAuditPanel from './AutomationAuditPanel.jsx';",
      '<RuleBuilderPanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />',
      ANCHOR,
      '</main>;',
    ]
    for item in requirements:
        if text.count(item) != 1: raise Block(f'Anchor tidak cocok ({item[:65]}): ditemukan {text.count(item)}, perlu 1. Proyek lokal mungkin berbeda.')
    already = IMPORT in text or MOUNT in text
    if already and not (IMPORT in text and MOUNT in text and text.count(IMPORT)==1 and text.count(MOUNT)==1):
        raise Block('Pemasangan sebagian terdeteksi; berhenti agar tidak merusak proyek.')
    if not already:
        # Only add import next to the verified audit import; insert schedule after audit panel.
        existing = "import AutomationAuditPanel from './AutomationAuditPanel.jsx'; // CCFS_PHASE_5_6_3_AUDIT_TRAIL"
        if text.count(existing) != 1: raise Block('Anchor import Phase 5.6.3 berbeda.')
        next_text = text.replace(existing,existing+'\n'+IMPORT,1).replace(ANCHOR, ANCHOR+'\n'+MOUNT,1)
    else: next_text = text
    changes = {}
    expected = next_text.replace('\n','\r\n').encode('utf-8') if newline==b'\r\n' else next_text.encode('utf-8')
    if expected != raw: changes[PAGE] = expected
    for item in FILES:
        src = ROOT / 'payload' / item
        target = base / item
        if not src.is_file(): raise Block(f'Payload hilang: {item}. Ekstrak ZIP lengkap.')
        data = src.read_bytes()
        if target.exists():
            if target.read_bytes() != data: raise Block(f'File {item} sudah ada dengan isi berbeda. Tidak ditimpa.')
        else: changes[item] = data
    if check:
        print(f'CHECK OK - no files modified ({len(changes)} file perlu dipasang).')
        return
    if not changes:
        print('INSTALL OK - already installed, no changes.')
        return
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup = base / '.ccfs-backups' / ('phase5-6-4-' + stamp)
    backup.mkdir(parents=True,exist_ok=False)
    done = []
    try:
        for item,data in changes.items():
            target = base / item
            previous = target.read_bytes() if target.exists() else None
            if previous is not None:
                original = backup / item
                original.parent.mkdir(parents=True,exist_ok=True)
                original.write_bytes(previous)
            target.parent.mkdir(parents=True,exist_ok=True)
            staging = target.with_name(target.name+'.ccfs-564-tmp')
            staging.write_bytes(data)
            staging.replace(target)
            done.append((target,previous))
    except Exception as e:
        for target,previous in reversed(done):
            if previous is None: target.unlink(missing_ok=True)
            else: target.write_bytes(previous)
        raise Block(f'Pemasangan gagal dan perubahan yang tercatat sudah di-rollback: {e}')
    print('INSTALL OK - Phase 5.6.4 terpasang.')
    print('Backup kode:', backup)
    print('Lanjutkan: node --test checks/automation.schedule-review.spec.mjs; npm run build; npm run lint')

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description='CCFS Phase 5.6.4 safe installer')
    parser.add_argument('project',help='Folder utama CCFS')
    parser.add_argument('--check',action='store_true',help='Hanya periksa, tanpa menulis file')
    args=parser.parse_args()
    try:run(args.project,args.check)
    except Block as e: print('INSTALL BLOCKED:',e);sys.exit(2)
