#!/usr/bin/env python3
"""CCFS 6.5 additive-only fail-closed installer. No database or app source writes."""
import argparse, datetime as dt, hashlib, json, os, shutil, sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/'payload'
MANIFEST=json.loads((HERE/'manifest.json').read_text(encoding='utf-8'))
class Blocked(Exception): pass

def digest(raw):return hashlib.sha256(raw).hexdigest()
def repository_ok(root):
    required=MANIFEST['required']
    for p, token in required.items():
        f=root/p
        if not f.is_file():raise Blocked(f'Missing required file: {p}')
        try:s=f.read_text(encoding='utf-8-sig')
        except UnicodeError:raise Blocked(f'Invalid text encoding: {p}')
        if token not in s:raise Blocked(f'Unexpected source signature: {p}')
    try:
        pkg=json.loads((root/'package.json').read_text(encoding='utf-8'))
        backend=json.loads((root/'backend/package.json').read_text(encoding='utf-8'))
    except (ValueError, OSError) as e:raise Blocked(f'Cannot read package metadata: {e}')
    if pkg.get('name')!='command-center' or backend.get('name')!='ccfs-sync-backend':
        raise Blocked('Repository package names do not match CCFS')
    if not (root/'src/styles/phase6-4-responsive.css').exists():
        raise Blocked('Phase 6.4 core stylesheet missing; install Phase 6.4 first')

def app_patch(root):
    """Wire the already-existing Phase 6.4 stylesheet after other global CSS imports."""
    path=root/'src/main.jsx'
    raw=path.read_bytes()
    try:s=raw.decode('utf-8-sig')
    except UnicodeError:raise Blocked('main.jsx is not UTF-8')
    if 'phase6-4-responsive.css' in s:return None
    anchor='import "./pwa/pwa.css";'
    if s.count(anchor)!=1:raise Blocked('Unexpected main.jsx CSS anchor; manual review needed')
    nl='\r\n' if b'\r\n' in raw else '\n'
    new=s.replace(anchor,anchor+'\nimport "./styles/phase6-4-responsive.css"; // CCFS_PHASE_6_5_WIRE_RESPONSIVE',1)
    if nl=='\r\n':new=new.replace('\n','\r\n')
    return raw,new.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8')

def files():
    items=[]
    for rel,sha in MANIFEST['payload_sha256'].items():
        f=PAYLOAD/rel
        if not f.is_file() or digest(f.read_bytes())!=sha:raise Blocked(f'Package checksum mismatch: {rel}')
        items.append(rel)
    return items

def install(root, check=False):
    if not root.is_dir():raise Blocked(f'Project directory not found: {root}')
    if root==HERE or HERE in root.parents:raise Blocked('Choose actual CCFS project, not installer directory')
    repository_ok(root)
    paths=files()
    patch=app_patch(root)
    create=[];same=[];conflict=[]
    for rel in paths:
        dest=root/rel
        if dest.is_symlink():raise Blocked(f'Symlink destination refused: {rel}')
        if dest.exists():
            if not dest.is_file() or dest.read_bytes()!=(PAYLOAD/rel).read_bytes():conflict.append(rel)
            else:same.append(rel)
        else:create.append(rel)
    if conflict:raise Blocked('Existing files differ (no overwrite): '+', '.join(conflict))
    print(f'CCFS Phase 6.5 — {len(create)} new files, {len(same)} matching; main.jsx responsive CSS patch: {bool(patch)}; no database changes')
    print('Phase 6.4.1 presence: NOT ASSUMED. Verify locally with browser QA.')
    if check:print('CHECK OK — no changes made');return
    if not create and not patch:print('INSTALL OK — already installed');return
    backup=root/'.ccfs-backups'/('phase6-5-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True,exist_ok=False)
    created=[]
    original_main=patch[0] if patch else None
    try:
        if patch:
            backup_main=backup/'original-src-main.jsx'
            backup_main.write_bytes(patch[0])
            target=root/'src/main.jsx'
            staged=target.parent/(f'.main.jsx.ccfs-stage-{os.getpid()}')
            try:
                with staged.open('xb') as f:
                    f.write(patch[1]);f.flush();os.fsync(f.fileno())
                os.replace(staged,target)
            finally:staged.unlink(missing_ok=True)
        for rel in create:
            dest=root/rel
            dest.parent.mkdir(parents=True,exist_ok=True)
            tmp=dest.parent/(f'.{dest.name}.ccfs-stage-{os.getpid()}')
            if tmp.exists():raise Blocked(f'Temporary path exists: {tmp}')
            try:
                with tmp.open('xb') as f:
                    f.write((PAYLOAD/rel).read_bytes());f.flush();os.fsync(f.fileno())
                os.replace(tmp,dest)
            finally:tmp.unlink(missing_ok=True)
            created.append(rel)
        record={'phase':'6.5','created':created,'sha256':{rel:digest((root/rel).read_bytes()) for rel in created},'patched_main_sha256':digest((root/'src/main.jsx').read_bytes()) if patch else None,'original_main_sha256':digest(original_main) if patch else None}
        (backup/'install-record.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
    except Exception:
        for rel in reversed(created):(root/rel).unlink(missing_ok=True)
        if original_main is not None:(root/'src/main.jsx').write_bytes(original_main)
        raise
    print('INSTALL OK')
    print('Install record / rollback directory:',backup)
    print('Run: py checks/phase6_5/audit.py --project .')
    print('Run: node --test checks/phase6_5/regression.spec.mjs')

def rollback(root, record_path):
    record_path=record_path.resolve()
    expected=root/'.ccfs-backups'
    if expected not in record_path.parents or record_path.name!='install-record.json':
        raise Blocked('Rollback record must belong to .ccfs-backups in target project')
    record=json.loads(record_path.read_text(encoding='utf-8'))
    if record.get('phase')!='6.5':raise Blocked('Not a phase 6.5 record')
    paths=record.get('created',[])
    if not isinstance(paths,list):raise Blocked('Invalid rollback manifest')
    for rel in paths:
        if rel not in MANIFEST['payload_sha256']:raise Blocked('Unknown path in rollback record')
        p=root/rel
        if not p.is_file() or digest(p.read_bytes())!=record['sha256'][rel]:
            raise Blocked(f'Rollback refused, file modified or missing: {rel}')
    if record.get('patched_main_sha256'):
        target=root/'src/main.jsx'
        original=record_path.parent/'original-src-main.jsx'
        if not original.is_file() or digest(original.read_bytes())!=record.get('original_main_sha256') or not target.is_file() or digest(target.read_bytes())!=record['patched_main_sha256']:
            raise Blocked('main.jsx changed after install: cannot rollback safely')
    for rel in reversed(paths):(root/rel).unlink()
    if record.get('patched_main_sha256'):(root/'src/main.jsx').write_bytes((record_path.parent/'original-src-main.jsx').read_bytes())
    print('ROLLBACK OK — restored original main.jsx and removed unchanged files created by installer')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project',help='Path to existing CCFS root')
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--check',action='store_true',help='Dry-run compatibility and payload checks')
    group.add_argument('--rollback',metavar='INSTALL_RECORD',help='Path to generated install-record.json')
    args=parser.parse_args()
    root=Path(args.project).expanduser().resolve()
    try:
        if args.rollback:rollback(root,Path(args.rollback))
        else:install(root,args.check)
    except (Blocked, OSError, ValueError, KeyError) as e:
        print('INSTALL BLOCKED:',e,file=sys.stderr)
        return 2
    return 0
if __name__=='__main__':sys.exit(main())
