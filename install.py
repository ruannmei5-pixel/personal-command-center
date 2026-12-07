#!/usr/bin/env python3
"""CCFS Phase 6.4 incremental installer: strict preflight, backup, rollback."""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import shutil
import sys

HERE = Path(__file__).resolve().parent
PAYLOAD = HERE / 'payload'
MARK = 'CCFS_PHASE_6_4_RESPONSIVE'
ADDED = ['src/styles/phase6-4-responsive.css', 'docs/phase6/RESPONSIVE_POLISH.md']
EDITED = ['src/main.jsx', 'src/components/layout/Sidebar.jsx']
MAIN_ANCHOR = 'import "./styles/base.css";'
MAIN_INSERT = MAIN_ANCHOR + '\nimport "./styles/phase6-4-responsive.css"; // ' + MARK
SIDEBAR_ANCHOR = "import { useState } from 'react';"
SIDEBAR_INSERT = "import { useState, useEffect } from 'react'; // " + MARK
SIDEBAR_OPEN = "  const close=()=>setOpen(false);"
SIDEBAR_ENHANCED = '''  const close=()=>setOpen(false);
  useEffect(()=>{
    function onKeyDown(event){
      if(event.key==='Escape' && open){
        event.preventDefault();setOpen(false);
        window.requestAnimationFrame(()=>document.querySelector('.mobile-menu')?.focus());
      }
    }
    document.addEventListener('keydown',onKeyDown);
    return ()=>document.removeEventListener('keydown',onKeyDown);
  },[open,setOpen]); // CCFS_PHASE_6_4_RESPONSIVE
'''
# Keep changes small and avoid affecting unrelated behavior.
class Blocked(Exception): pass

def digest(content): return hashlib.sha256(content).hexdigest()
def edit_main(source):
    if MARK in source: return source
    if source.count(MAIN_ANCHOR)!=1:raise Blocked('src/main.jsx: unexpected import anchor')
    return source.replace(MAIN_ANCHOR, MAIN_INSERT, 1)
def edit_sidebar(source):
    if MARK in source:return source
    if source.count(SIDEBAR_ANCHOR)!=1 or source.count(SIDEBAR_OPEN)!=1:
        raise Blocked('Sidebar.jsx: unexpected Phase 6.3 anchors')
    return source.replace(SIDEBAR_ANCHOR,SIDEBAR_INSERT,1).replace(SIDEBAR_OPEN,SIDEBAR_ENHANCED,1)
EDITORS={'src/main.jsx':edit_main,'src/components/layout/Sidebar.jsx':edit_sidebar}

def validate_path(root, rel):
    target=root/rel
    if not target.resolve().is_relative_to(root):raise Blocked('Invalid path '+rel)
    return target

def prepare(root):
    if not (root/'package.json').is_file() or not (root/'src/app/AppShell.jsx').is_file():
        raise Blocked('Not a recognized CCFS project root')
    updates={};originals={}; added={}
    for rel, fn in EDITORS.items():
        path=validate_path(root,rel)
        if not path.is_file():raise Blocked('Missing '+rel)
        raw=path.read_bytes()
        try: source=raw.decode('utf-8-sig')
        except UnicodeDecodeError: raise Blocked('Non UTF-8 '+rel)
        newline='\r\n' if b'\r\n' in raw else '\n'
        output=fn(source.replace('\r\n','\n'))
        if newline=='\r\n':output=output.replace('\n','\r\n')
        next_raw=output.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8')
        if raw!=next_raw:originals[rel]=raw;updates[rel]=next_raw
    for rel in ADDED:
        dest=validate_path(root,rel)
        src=PAYLOAD/rel
        if not src.is_file():raise Blocked('Missing installer payload '+rel)
        data=src.read_bytes()
        if dest.exists():
            if not dest.is_file() or dest.read_bytes()!=data:raise Blocked('Existing file differs: '+rel)
        else:added[rel]=data
    return originals, updates, added

def install(root, check):
    originals,updates,added=prepare(root)
    print('Source updates:',len(updates),'New files:',len(added))
    if check:print('CHECK OK — no changes made');return
    if not updates and not added:print('INSTALL OK — already installed');return
    stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup=root/'.ccfs-backups'/('phase6-4-responsive-'+stamp)
    backup.mkdir(parents=True,exist_ok=False)
    manifest={'marker':MARK,'originals':{},'added':{}}
    touched=[]
    try:
        for rel,raw in originals.items():
            saved=backup/'originals'/rel
            saved.parent.mkdir(parents=True,exist_ok=True)
            saved.write_bytes(raw)
            manifest['originals'][rel]={'before_sha256':digest(raw),'after_sha256':digest(updates[rel])}
        for rel,data in added.items():manifest['added'][rel]=digest(data)
        (backup/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
        for rel,data in updates.items():
            (root/rel).write_bytes(data);touched.append(rel)
        for rel,data in added.items():
            destination=root/rel;destination.parent.mkdir(parents=True,exist_ok=True)
            destination.write_bytes(data);touched.append(rel)
    except Exception:
        for rel in reversed(touched):
            if rel in originals:(root/rel).write_bytes(originals[rel])
            else:(root/rel).unlink(missing_ok=True)
        raise
    print('INSTALL OK');print('Backup:',backup)
    print('Validation: npm run build; npm run lint; npm test')

def rollback(root, backup):
    backup=backup.resolve()
    if not backup.is_dir() or not backup.is_relative_to((root/'.ccfs-backups').resolve()):raise Blocked('Backup must be inside target .ccfs-backups')
    manifest_path=backup/'manifest.json'
    if not manifest_path.is_file():raise Blocked('Backup manifest missing')
    manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
    if manifest.get('marker')!=MARK:raise Blocked('Wrong phase backup')
    before={}
    for rel, info in manifest['originals'].items():
        dest=validate_path(root,rel)
        raw=(backup/'originals'/rel).read_bytes()
        if digest(raw)!=info['before_sha256']:raise Blocked('Backup integrity failed '+rel)
        if not dest.is_file() or digest(dest.read_bytes())!=info['after_sha256']:raise Blocked('Local edits detected: '+rel)
        before[rel]=raw
    for rel, sha in manifest['added'].items():
        dest=validate_path(root,rel)
        if not dest.is_file() or digest(dest.read_bytes())!=sha:raise Blocked('Local edits detected: '+rel)
    for rel, data in before.items():(root/rel).write_bytes(data)
    for rel in manifest['added']:(root/rel).unlink()
    print('ROLLBACK OK (backup retained):',backup)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project',help='Path to CCFS project directory')
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--check',action='store_true')
    group.add_argument('--rollback',metavar='BACKUP_PATH')
    args=parser.parse_args()
    root=Path(args.project).resolve()
    try:
        if args.rollback:rollback(root,Path(args.rollback))
        else:install(root,args.check)
    except (Blocked,OSError,ValueError,KeyError) as e:
        print('INSTALL BLOCKED:',e,file=sys.stderr);return 2
    return 0
if __name__=='__main__':sys.exit(main())
