#!/usr/bin/env python3
"""CCFS Phase 7.2 incremental installer. --check before apply; --rollback BACKUP_DIR."""
import argparse, datetime, hashlib, json, os, shutil, sys, tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/'payload'
TARGET='src/features/automation/AutomationCenterPage.jsx'
MARK='CCFS_PHASE_7_2_WORKFLOW_QUEUE'
ADDS=['src/features/automation/workflowQueue.mjs','src/features/automation/WorkflowQueuePanel.jsx','src/features/automation/workflow-queue.css','checks/phase7_2/workflowQueue.spec.mjs','docs/phase7/PHASE_7_2.md']
IMPORT="import WorkflowQueuePanel from './WorkflowQueuePanel.jsx'; // "+MARK
ANCHOR_IMPORT="import AutomationMonitorPanel from './AutomationMonitorPanel.jsx'; // CCFS_PHASE_5_6_5_MONITOR_RECOVERY"
ANCHOR_RENDER="    <AutomationAuditPanel tasks={tasks} dataStatus={dataStatus} />"
INSERT_RENDER="    <WorkflowQueuePanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />\n"
class Blocked(Exception):pass
def digest(v):return hashlib.sha256(v).hexdigest()
def atomic(path,content):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix='.ccfs-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(content);f.flush();os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
def prepare(root):
    if root == HERE or HERE in root.parents or root in HERE.parents:raise Blocked('Installer and project must be in separate folders')
    if not (root/'package.json').is_file() or not (root/'backend/package.json').is_file():raise Blocked('Not a CCFS frontend/backend project')
    try:pkg=json.loads((root/'package.json').read_text(encoding='utf-8'))
    except Exception as e:raise Blocked('Invalid package.json: '+str(e))
    if pkg.get('name')!='command-center':raise Blocked('Unexpected package name')
    p=root/TARGET
    if not p.is_file():raise Blocked('Missing '+TARGET)
    orig=p.read_bytes();s=orig.decode('utf-8-sig');nl='\r\n' if b'\r\n' in orig else '\n';s=s.replace('\r\n','\n')
    if MARK in s:
        if s.count(MARK)!=1 or INSERT_RENDER.strip() not in s:raise Blocked('Partial 7.2 installation')
        edited=orig
    else:
        if s.count(ANCHOR_IMPORT)!=1 or s.count(ANCHOR_RENDER)!=1:raise Blocked('Source anchors differ; inspect upstream changes manually')
        s=s.replace(ANCHOR_IMPORT,ANCHOR_IMPORT+'\n'+IMPORT,1).replace(ANCHOR_RENDER,INSERT_RENDER+ANCHOR_RENDER,1)
        if nl=='\r\n':s=s.replace('\n','\r\n')
        edited=s.encode('utf-8-sig' if orig.startswith(b'\xef\xbb\xbf') else 'utf-8')
    changes={TARGET:edited} if edited!=orig else {}
    for rel in ADDS:
        psource=PAYLOAD/rel;dest=root/rel
        if not psource.is_file():raise Blocked('Missing package payload '+rel)
        content=psource.read_bytes()
        if dest.exists():
            if not dest.is_file() or dest.read_bytes()!=content:raise Blocked('Existing file differs: '+rel)
        else:changes[rel]=content
    return changes
def install(root,check):
    changes=prepare(root)
    print('Files to change:', ', '.join(changes) if changes else 'none (already installed)')
    if check:print('CHECK OK — no changes made');return
    if not changes:print('INSTALL OK — already installed');return
    backup=root/'.ccfs-backups'/('phase7-2-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True,exist_ok=False)
    records=[];written=[]
    try:
        for rel,data in changes.items():
            target=root/rel;existed=target.exists();old=target.read_bytes() if existed else None
            if existed:
                b=backup/rel;b.parent.mkdir(parents=True,exist_ok=True);b.write_bytes(old)
            records.append({'path':rel,'existed':existed,'before':digest(old) if existed else None,'after':digest(data)})
        (backup/'manifest.json').write_text(json.dumps({'phase':'7.2','records':records},indent=2),encoding='utf-8')
        for rel,data in changes.items():atomic(root/rel,data);written.append(rel)
    except Exception:
        for record in reversed(records):
            if record['path'] not in written:continue
            target=root/record['path']
            if record['existed']:atomic(target,(backup/record['path']).read_bytes())
            else:target.unlink(missing_ok=True)
        raise
    print('INSTALL OK\nBackup:',backup)
def rollback(root,folder):
    backup=Path(folder).resolve()
    if backup.parent != (root/'.ccfs-backups').resolve():raise Blocked('Backup must be an immediate child of project .ccfs-backups')
    data=json.loads((backup/'manifest.json').read_text(encoding='utf-8'))
    if data.get('phase')!='7.2':raise Blocked('Not a Phase 7.2 backup')
    records=data['records']
    for rec in records:
        rel=rec['path'];target=root/rel
        if rel not in [TARGET,*ADDS] or not target.is_file() or digest(target.read_bytes())!=rec['after']:raise Blocked('Rollback blocked: file changed after installation: '+rel)
        if rec['existed'] and digest((backup/rel).read_bytes())!=rec['before']:raise Blocked('Backup checksum mismatch: '+rel)
    for rec in reversed(records):
        dest=root/rec['path']
        if rec['existed']:atomic(dest,(backup/rec['path']).read_bytes())
        else:dest.unlink()
    print('ROLLBACK OK')
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('project');ap.add_argument('--check',action='store_true');ap.add_argument('--rollback',metavar='BACKUP_DIR')
    args=ap.parse_args();root=Path(args.project).resolve()
    try:
        if args.rollback:rollback(root,args.rollback)
        else:install(root,args.check)
    except (Blocked,OSError,ValueError,UnicodeError) as e:print('INSTALL BLOCKED:',e);sys.exit(2)
