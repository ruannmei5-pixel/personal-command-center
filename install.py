#!/usr/bin/env python3
"""CCFS pre-7.4 integration repair: strict preflight, backups, atomic writes and rollback."""
from pathlib import Path
import argparse, datetime as dt, hashlib, json, os, tempfile, sys

HOME = Path(__file__).resolve().parent
PAYLOAD = HOME / 'payload'
PATCHES = [
    {
      'phase':'7.2',
      'file':'src/features/automation/AutomationCenterPage.jsx',
      'mark':'CCFS_PHASE_7_2_WORKFLOW_QUEUE',
      'import_anchor':"import AutomationMonitorPanel from './AutomationMonitorPanel.jsx'; // CCFS_PHASE_5_6_5_MONITOR_RECOVERY",
      'import_add':"import WorkflowQueuePanel from './WorkflowQueuePanel.jsx'; // CCFS_PHASE_7_2_WORKFLOW_QUEUE",
      'render_anchor':'    <AutomationAuditPanel tasks={tasks} dataStatus={dataStatus} />',
      'render_add':'    <WorkflowQueuePanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />',
      'added':['src/features/automation/workflowQueue.mjs','src/features/automation/WorkflowQueuePanel.jsx','src/features/automation/workflow-queue.css','checks/phase7_2/workflowQueue.spec.mjs','docs/phase7/PHASE_7_2.md']
    },
    {
      'phase':'7.3',
      'file':'src/features/engineering/monitor/NetworkMonitorPage.jsx',
      'mark':'CCFS_PHASE_7_3_NETWORK_INSIGHTS',
      'import_anchor':"import './monitor-motion.css'; // CCFS_UX_EXPERIENCE_610",
      'import_add':"import NetworkInsightsPanel from './NetworkInsightsPanel.jsx'; // CCFS_PHASE_7_3_NETWORK_INSIGHTS",
      'render_anchor':'    {repo.saveError&&',
      'render_add':'    <NetworkInsightsPanel devices={repo.items} agent={agent} now={now}/>',
      'added':['src/features/engineering/monitor/networkInsights.mjs','src/features/engineering/monitor/NetworkInsightsPanel.jsx','src/features/engineering/monitor/network-insights.css','checks/phase7_3/networkInsights.spec.mjs','docs/phase7/PHASE_7_3_NETWORK_INSIGHTS.md']
    }
]
EXTRAS = ['checks/pre7_4/integration_audit.py','docs/phase7/PRE_7_4_REPAIR_REPORT.md']
ALLOWED = {p['file'] for p in PATCHES} | {x for p in PATCHES for x in p['added']} | set(EXTRAS)
class Blocked(Exception): pass

def digest(b): return hashlib.sha256(b).hexdigest()
def safe_path(root,rel):
    if rel not in ALLOWED: raise Blocked('Unexpected repair path: '+rel)
    target = root / rel
    if target.is_symlink(): raise Blocked('Symlink target refused: '+rel)
    return target

def get_root(p):
    root=Path(p).resolve()
    if root == HOME or HOME in root.parents or root in HOME.parents: raise Blocked('Installer directory must be separate from project')
    try:
        pkg=json.loads((root/'package.json').read_text(encoding='utf-8'))
        backend=json.loads((root/'backend/package.json').read_text(encoding='utf-8'))
    except (OSError,ValueError) as e:raise Blocked('Missing/invalid project manifest: '+str(e))
    if pkg.get('name')!='command-center' or backend.get('name')!='ccfs-sync-backend':raise Blocked('Not recognized CCFS project')
    if not (root/'src/features/ai/AIAssistantUnifiedPage.jsx').is_file():raise Blocked('Unified AI Assistant missing; project version mismatch')
    return root

def patch_text(raw,info):
    try:s=raw.decode('utf-8-sig')
    except UnicodeDecodeError:raise Blocked(info['file']+': non-UTF8 source')
    if '\x00' in s:raise Blocked(info['file']+': binary file')
    if info['mark'] in s:
        if s.count(info['import_add'])!=1 or s.count(info['render_add'])!=1: raise Blocked('Partial '+info['phase']+' patch; manual review required')
        return raw,True
    if s.count(info['import_anchor']) != 1 or s.count(info['render_anchor']) != 1:
        raise Blocked(info['file']+': unknown code version; refusing automatic patch')
    nl='\r\n' if b'\r\n' in raw else '\n'
    s=s.replace('\r\n','\n')
    s=s.replace(info['import_anchor'], info['import_anchor']+'\n'+info['import_add'],1)
    s=s.replace(info['render_anchor'], info['render_add']+'\n'+info['render_anchor'],1)
    if nl=='\r\n':s=s.replace('\n','\r\n')
    return s.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8'),False

def plan(root):
    updates={}
    summary=[]
    for info in PATCHES:
        target=safe_path(root,info['file'])
        if not target.is_file():raise Blocked('Required file missing: '+info['file'])
        old=target.read_bytes()
        new,installed=patch_text(old,info)
        existing=[];missing=[]
        for rel in info['added']:
            src=PAYLOAD/rel;dst=safe_path(root,rel)
            if not src.is_file():raise Blocked('Installer payload missing: '+rel)
            content=src.read_bytes()
            if dst.exists():
                if not dst.is_file() or dst.read_bytes()!=content:raise Blocked('Existing file conflicts with repair: '+rel)
                existing.append(rel)
            else:missing.append(rel)
        if installed and missing:raise Blocked('Phase '+info['phase']+' is partially installed: '+', '.join(missing))
        if not installed and existing:raise Blocked('Phase '+info['phase']+' has orphaned feature files. Review manually: '+', '.join(existing))
        if old!=new:updates[info['file']]=new
        for rel in missing:updates[rel]=(PAYLOAD/rel).read_bytes()
        summary.append({'phase':info['phase'],'status':'already installed' if installed else 'patch ready','add_files':len(missing)})
    for rel in EXTRAS:
        src=PAYLOAD/rel;dst=safe_path(root,rel)
        if not src.is_file():raise Blocked('Payload missing: '+rel)
        if dst.exists():
            if not dst.is_file() or dst.read_bytes()!=src.read_bytes():raise Blocked('Existing audit file differs: '+rel)
        else:updates[rel]=src.read_bytes()
    return updates,summary

def atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tn=tempfile.mkstemp(prefix='.ccfs-repair-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
        os.replace(tn,path)
    finally:
        if os.path.exists(tn):os.unlink(tn)

def install(root,check):
    updates,summary=plan(root)
    print('Compatibility:',json.dumps(summary,ensure_ascii=False))
    print('Files planned:',len(updates))
    if check:
        for k in updates:print('  +/modify',k)
        print('CHECK OK — no files modified')
        return
    if not updates:
        print('INSTALL OK — already applied')
        return
    backup=root/'.ccfs-backups'/('pre7-4-repair-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True,exist_ok=False)
    records=[];completed=[]
    try:
        for rel,data in updates.items():
            target=safe_path(root,rel)
            old=target.read_bytes() if target.exists() else None
            if old is not None:
                original=backup/'originals'/rel
                original.parent.mkdir(parents=True,exist_ok=True)
                original.write_bytes(old)
            records.append({'path':rel,'existed':old is not None,'before':digest(old) if old is not None else None,'after':digest(data)})
        (backup/'manifest.json').write_text(json.dumps({'phase':'pre7-4-repair','records':records},indent=2),encoding='utf-8')
        for rel,data in updates.items():
            atomic(safe_path(root,rel),data);completed.append(rel)
    except Exception:
        for rel in reversed(completed):
            rec=next(r for r in records if r['path']==rel)
            if rec['existed']:atomic(root/rel,(backup/'originals'/rel).read_bytes())
            else:(root/rel).unlink(missing_ok=True)
        raise
    print('INSTALL OK — Backup:',backup)
    print('Next: py checks/pre7_4/integration_audit.py --project .')

def rollback(root,backup_dir):
    base=(root/'.ccfs-backups').resolve()
    backup=Path(backup_dir).resolve()
    if backup.parent!=base:raise Blocked('Backup must be immediate child of project .ccfs-backups')
    try:report=json.loads((backup/'manifest.json').read_text(encoding='utf-8'))
    except (OSError,ValueError):raise Blocked('Invalid backup manifest')
    if report.get('phase')!='pre7-4-repair' or not isinstance(report.get('records'),list):raise Blocked('Wrong repair backup')
    records=report['records']
    if len({r.get('path') for r in records})!=len(records):raise Blocked('Duplicate entries')
    for rec in records:
        rel=rec['path'];target=safe_path(root,rel)
        if not target.is_file() or digest(target.read_bytes())!=rec['after']:
            raise Blocked('Rollback blocked: file edited after repair: '+rel)
        if rec['existed']:
            orig=backup/'originals'/rel
            if not orig.is_file() or digest(orig.read_bytes())!=rec['before']:raise Blocked('Backup corrupted: '+rel)
    for rec in reversed(records):
        rel=rec['path'];target=root/rel
        if rec['existed']:atomic(target,(backup/'originals'/rel).read_bytes())
        else:target.unlink()
    print('ROLLBACK OK — originals restored, backup retained')

if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('project');a.add_argument('--check',action='store_true');a.add_argument('--rollback',metavar='BACKUP_DIR')
    args=a.parse_args()
    try:
        root=get_root(args.project)
        if args.rollback:rollback(root,args.rollback)
        else:install(root,args.check)
    except (Blocked,OSError,KeyError,UnicodeError,ValueError) as e:
        print('INSTALL BLOCKED:',e);sys.exit(2)
