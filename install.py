#!/usr/bin/env python3
"""Install/rollback Phase 6.4.1 CSS hotfix, with fail-closed preflight."""
from pathlib import Path
import argparse, datetime, hashlib, json, sys
HERE=Path(__file__).resolve().parent
REL='src/styles/phase6-4-mobile-hotfix.css'
MAIN='src/main.jsx'
ANCHOR='import "./pwa/pwa.css";'
INSERT='import "./styles/phase6-4-mobile-hotfix.css"; // CCFS_PHASE_6_4_1_HOTFIX'

def sha(data):return hashlib.sha256(data).hexdigest()
def block(msg):raise ValueError(msg)
def safe(root,rel):
 p=root/rel
 if not p.resolve().is_relative_to(root):block('Unsafe path: '+rel)
 return p

def prepare(root):
 if not safe(root,'package.json').is_file() or not safe(root,'src/app/AppShell.jsx').is_file():block('Not the CCFS project root')
 src=safe(root,MAIN)
 if not src.is_file():block('Missing '+MAIN)
 raw=src.read_bytes()
 try:s=raw.decode('utf-8-sig')
 except UnicodeDecodeError:block('main.jsx is not UTF-8')
 marker='CCFS_PHASE_6_4_1_HOTFIX'
 if marker in s:
  if s.count(marker)!=1 or INSERT not in s:block('Conflicting installation marker')
  updated=raw
 else:
  if s.count(ANCHOR)!=1:block('Unexpected main.jsx structure; no changes made')
  # Import placed after all ordinary feature styles, directly before the pwa stylesheet.
  # CSS can be imported before runtime module imports; Vite bundles stylesheet imports in source order.
  # The existing PWA CSS is intentionally retained in its current position.
  s=s.replace(ANCHOR,ANCHOR+'\n'+INSERT,1)
  if b'\r\n' in raw:s=s.replace('\n','\r\n')
  updated=s.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8')
 payload=(HERE/'payload'/REL).read_bytes()
 dest=safe(root,REL)
 if dest.exists() and (not dest.is_file() or dest.read_bytes()!=payload):block('Local hotfix CSS differs; refusing to overwrite')
 return raw,updated,payload,not dest.exists()

def run(root,check,rollback):
 if rollback:
  folder=Path(rollback).resolve(); base=(root/'.ccfs-backups').resolve()
  if not folder.is_relative_to(base):block('Backup path must be in project .ccfs-backups')
  manifest=json.loads((folder/'manifest.json').read_text(encoding='utf-8'))
  if manifest.get('version')!='6.4.1':block('Wrong backup version')
  previous=(folder/MAIN).read_bytes()
  if sha(previous)!=manifest['previous']:block('Corrupt original')
  if sha(safe(root,MAIN).read_bytes())!=manifest['installed']:block('Main file has changed; refuse rollback')
  if sha(safe(root,REL).read_bytes())!=manifest['payload']:block('CSS changed; refuse rollback')
  safe(root,MAIN).write_bytes(previous)
  if manifest['created_css']:safe(root,REL).unlink()
  print('ROLLBACK OK');return
 previous,updated,payload,create=prepare(root)
 print('Main JSX will change:',updated!=previous,'CSS to add:',create)
 if check:print('CHECK OK (no files changed)');return
 if updated==previous and not create:print('INSTALL OK (already installed)');return
 backup=root/'.ccfs-backups'/('phase6-4-1-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
 backup.mkdir(parents=True,exist_ok=False)
 (backup/MAIN).parent.mkdir(parents=True,exist_ok=True)
 (backup/MAIN).write_bytes(previous)
 (backup/'manifest.json').write_text(json.dumps({'version':'6.4.1','previous':sha(previous),'installed':sha(updated),'payload':sha(payload),'created_css':create},indent=2),encoding='utf-8')
 try:
  safe(root,MAIN).write_bytes(updated)
  if create:
   safe(root,REL).parent.mkdir(parents=True,exist_ok=True)
   safe(root,REL).write_bytes(payload)
 except Exception:
  safe(root,MAIN).write_bytes(previous)
  if create:safe(root,REL).unlink(missing_ok=True)
  raise
 print('INSTALL OK\nBackup:',backup)

def main():
 a=argparse.ArgumentParser(description=__doc__)
 a.add_argument('project'); g=a.add_mutually_exclusive_group();g.add_argument('--check',action='store_true');g.add_argument('--rollback',metavar='BACKUP_DIR')
 x=a.parse_args()
 try:run(Path(x.project).resolve(),x.check,x.rollback)
 except (OSError,ValueError,KeyError) as e:print('INSTALL BLOCKED:',e,file=sys.stderr);return 2
 return 0
if __name__=='__main__':sys.exit(main())
