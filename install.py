#!/usr/bin/env python3
"""Conservative, transactional installer for CCFS Phase 5.6.3."""
from pathlib import Path
import argparse
import datetime as dt
import shutil
import sys

TAG = 'CCFS_PHASE_5_6_3_AUDIT_TRAIL'
REL = Path('src/features/automation/AutomationCenterPage.jsx')
FILES = [
    Path('src/features/automation/automationAudit.mjs'),
    Path('src/features/automation/AutomationAuditPanel.jsx'),
    Path('src/features/automation/automation-audit.css'),
    Path('checks/automation.audit.spec.mjs'),
]
IMP_ANCHOR = "import RuleBuilderPanel from './RuleBuilderPanel.jsx'; // CCFS_PHASE_5_6_2_RULE_BUILDER"
PANEL_ANCHOR = '    <RuleBuilderPanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />'
IMP = "import AutomationAuditPanel from './AutomationAuditPanel.jsx'; // " + TAG
PANEL = '    <AutomationAuditPanel tasks={tasks} dataStatus={dataStatus} />'

class Blocked(Exception):
    pass

def nl_of(data):
    return '\r\n' if b'\r\n' in data else '\n'

def check(project, payload):
    if not (project / 'package.json').is_file():
        raise Blocked('package.json tidak ditemukan. Periksa lokasi root proyek.')
    file = project / REL
    if not file.is_file():
        raise Blocked(f'{REL} tidak ditemukan. Phase 5.6.1 diperlukan.')
    raw = file.read_bytes()
    try: s = raw.decode('utf-8')
    except UnicodeDecodeError: raise Blocked('AutomationCenterPage.jsx bukan UTF-8.')
    normalized = s.replace('\r\n','\n')
    anchors = [IMP_ANCHOR, PANEL_ANCHOR]
    for anchor in anchors:
        if normalized.count(anchor) != 1:
            raise Blocked('Struktur Phase 5.6.2 tidak cocok: '+anchor[:60])
    if 'export default function AutomationCenterPage' not in normalized or 'dataStatus' not in normalized:
        raise Blocked('Komponen Automation Center tidak sesuai.')
    installed = IMP in normalized and PANEL in normalized
    partial = (IMP in normalized) != (PANEL in normalized)
    if partial: raise Blocked('Integrasi audit tampak terpasang sebagian. Hentikan agar tidak menimpa edit lokal.')
    if TAG in normalized and not installed:
        raise Blocked('Penanda Phase 5.6.3 ada tetapi integrasi tidak lengkap.')
    expected_new = {p:(payload/p).read_bytes() for p in FILES}
    existing = []
    for p,data in expected_new.items():
        dest = project/p
        if dest.exists():
            if not dest.is_file() or dest.read_bytes() != data:
                raise Blocked(f'File {p} sudah ada dengan isi berbeda. Tidak akan ditimpa.')
            existing.append(p)
    if installed:
        if len(existing) != len(FILES):
            raise Blocked('Panel sudah terpasang tetapi file pendukung belum lengkap. Instalasi ditolak.')
        return {}, True
    if existing:
        raise Blocked('Sebagian file pendukung sudah ada tanpa integrasi. Instalasi ditolak.')
    # Preserve original newline convention and all existing contents.
    next_jsx = normalized.replace(IMP_ANCHOR, IMP_ANCHOR+'\n'+IMP, 1).replace(PANEL_ANCHOR, PANEL_ANCHOR+'\n'+PANEL, 1)
    eol = nl_of(raw)
    if eol == '\r\n': next_jsx = next_jsx.replace('\n','\r\n')
    changes = {REL:next_jsx.encode('utf-8')}
    changes.update(expected_new)
    return changes, False

def install(root, payload, changes):
    stamp=dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup=root/'.ccfs-backups'/f'phase-5-6-3-{stamp}'
    backup.mkdir(parents=True, exist_ok=False)
    modified = []
    try:
        for p,data in changes.items():
            dest=root/p
            if dest.exists():
                copy=backup/p
                copy.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(dest,copy)
            modified.append((dest,p,dest.exists()))
            dest.parent.mkdir(parents=True,exist_ok=True)
            temp=dest.with_name(dest.name+'.ccfs-563.tmp')
            try:
                temp.write_bytes(data)
                temp.replace(dest)
            finally:
                if temp.exists(): temp.unlink()
    except Exception:
        for dest,p,had in reversed(modified):
            if had and (backup/p).exists(): shutil.copy2(backup/p,dest)
            elif not had and dest.exists(): dest.unlink()
        raise
    return backup

def main():
    parser=argparse.ArgumentParser(description='Install CCFS Phase 5.6.3 (safe audit trail)')
    parser.add_argument('project', type=Path)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    root=args.project.expanduser().resolve()
    payload=Path(__file__).resolve().parent/'payload'
    try:
        changes,installed=check(root,payload)
        if args.check:
            print('CHECK OK - no files modified'+(' (already installed)' if installed else ''))
            return 0
        if installed:
            print('INSTALL OK - already installed; no files modified')
            return 0
        backup=install(root,payload,changes)
        print('INSTALL OK - Phase 5.6.3 Audit Trail installed')
        print('Backup:',backup)
        return 0
    except (Blocked,FileNotFoundError,OSError) as e:
        print('INSTALL BLOCKED:',e)
        return 1

if __name__=='__main__':sys.exit(main())
