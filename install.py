#!/usr/bin/env python3
"""CCFS Phase 7.3 fail-closed incremental installer with rollback."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys

HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/'payload'
MOD='src/features/engineering/monitor/NetworkMonitorPage.jsx'
ADDS=[
 'src/features/engineering/monitor/networkInsights.mjs',
 'src/features/engineering/monitor/NetworkInsightsPanel.jsx',
 'src/features/engineering/monitor/network-insights.css',
 'checks/phase7_3/networkInsights.spec.mjs',
 'docs/phase7/PHASE_7_3_NETWORK_INSIGHTS.md',
]
MARK='CCFS_PHASE_7_3_NETWORK_INSIGHTS'
ANCHOR="import './monitor-motion.css'; // CCFS_UX_EXPERIENCE_610"
INSERT="import NetworkInsightsPanel from './NetworkInsightsPanel.jsx'; // "+MARK
PLACEMENT='    {repo.saveError&&'
NEW_PANEL='    <NetworkInsightsPanel devices={repo.items} agent={agent} now={now}/>\n'

class Blocked(Exception):pass

def sha(data):return hashlib.sha256(data).hexdigest()
def project_root(project):
 root=Path(project).resolve()
 if root==HERE or root in HERE.parents or HERE in root.parents:raise Blocked('Installer and CCFS project must be separate directories')
 if not (root/'package.json').is_file() or not (root/'backend/package.json').is_file():raise Blocked('Expected CCFS frontend/backend package.json missing')
 try:
  pkg=json.loads((root/'package.json').read_text(encoding='utf-8'))
  if pkg.get('name')!='command-center':raise ValueError()
 except (ValueError,UnicodeError):raise Blocked('Target is not recognized CCFS project')
 return root

def planned(root):
 target=root/MOD
 if not target.is_file():raise Blocked('Network Monitor file missing')
 original=target.read_bytes()
 try:s=original.decode('utf-8-sig')
 except UnicodeError:raise Blocked('Network Monitor is not UTF-8')
 if '\x00' in s:raise Blocked('Invalid binary source')
 if MARK in s:
  if s.count(MARK)!=1 or s.count('<NetworkInsightsPanel devices={repo.items} agent={agent} now={now}/>')!=1:raise Blocked('Partial/conflicting prior installation')
  updated=original
 else:
  if s.count(ANCHOR)!=1 or s.count(PLACEMENT)!=1:raise Blocked('Unexpected Network Monitor source anchors; project version not supported')
  n=s.replace(ANCHOR,ANCHOR+'\n'+INSERT,1).replace(PLACEMENT,NEW_PANEL+PLACEMENT,1)
  updated=n.encode('utf-8-sig' if original.startswith(b'\xef\xbb\xbf') else 'utf-8')
 changes={MOD:updated} if updated!=original else {}
 additions={}
 for rel in ADDS:
  src=PAYLOAD/rel;dst=root/rel
  if not src.is_file():raise Blocked('Payload missing: '+rel)
  data=src.read_bytes()
  if dst.exists():
   if not dst.is_file() or dst.read_bytes()!=data:raise Blocked('Existing file differs: '+rel)
  else:additions[rel]=data
 return changes,additions

def install(root,check):
 changes,adds=planned(root)
 print(f'Preflight: {len(changes)} modification(s), {len(adds)} addition(s)')
 if check:print('CHECK OK — no files changed');return
 if not changes and not adds:print('INSTALL OK — already installed');return
 backup=root/'.ccfs-backups'/('phase7-3-network-insights-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
 backup.mkdir(parents=True,exist_ok=False)
 originals={rel:(root/rel).read_bytes() for rel in changes}
 record={'phase':'7.3','original':{rel:sha(data) for rel,data in originals.items()},'installed':{},'added':list(adds)}
 written=[]
 try:
  for rel,data in originals.items():
   dst=backup/'originals'/rel;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(data)
  for rel,data in {**changes,**adds}.items():
   dst=root/rel;dst.parent.mkdir(parents=True,exist_ok=True)
   temp=dst.with_name(dst.name+'.ccfs73-tmp')
   try:temp.write_bytes(data);os.replace(temp,dst)
   finally:temp.unlink(missing_ok=True)
   written.append(rel);record['installed'][rel]=sha(data)
  (backup/'record.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
 except Exception:
  for rel in reversed(written):
   dst=root/rel
   if rel in originals:dst.write_bytes(originals[rel])
   else:dst.unlink(missing_ok=True)
  shutil.rmtree(backup,ignore_errors=True)
  raise
 print('INSTALL OK\nBackup:',backup)
 print('Test: node --test checks/phase7_3/networkInsights.spec.mjs; npm run build; npm run lint')

def rollback(root,backup):
 backup=Path(backup).resolve()
 try:backup.relative_to(root/'.ccfs-backups')
 except ValueError:raise Blocked('Backup must be inside project .ccfs-backups')
 try:rec=json.loads((backup/'record.json').read_text(encoding='utf-8'))
 except (OSError,ValueError):raise Blocked('Backup record missing/invalid')
 if rec.get('phase')!='7.3':raise Blocked('Not a Phase 7.3 backup')
 for rel,digest in rec['installed'].items():
  dst=root/rel
  if not dst.is_file() or sha(dst.read_bytes())!=digest:raise Blocked('File changed since installation: '+rel)
 for rel in rec['original']:
  source=backup/'originals'/rel
  if not source.is_file() or sha(source.read_bytes())!=rec['original'][rel]:raise Blocked('Original backup corrupt: '+rel)
 for rel in rec['added']:(root/rel).unlink()
 for rel in rec['original']:
  dst=root/rel;temp=dst.with_name(dst.name+'.ccfs73-restore');temp.write_bytes((backup/'originals'/rel).read_bytes());os.replace(temp,dst)
 print('ROLLBACK OK — restored original code; backup retained')

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('project');p.add_argument('--check',action='store_true');p.add_argument('--rollback',metavar='BACKUP_DIRECTORY')
 a=p.parse_args()
 try:
  root=project_root(a.project)
  if a.rollback:rollback(root,a.rollback)
  else:install(root,a.check)
 except (Blocked,OSError) as e:print('INSTALL BLOCKED:',e);sys.exit(2)
