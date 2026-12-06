#!/usr/bin/env python3
"""Non-destructive CCFS Phase 4 integration. Does not touch user-data or .env."""
import argparse
import shutil
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def patch_app(text):
    anchor='const SettingsPage = lazy(() => import("../Settings.jsx"));'
    addition='const SyncCenterPage = lazy(() => import("../features/sync/SyncCenterPage.jsx"));'
    if addition not in text:
        if anchor not in text: raise ValueError('AppShell Settings lazy import not found; refusing unsafe patch')
        text=text.replace(anchor,anchor+'\n'+addition,1)
    # Inserts the Sync Center below Settings; no route or shortcut changes.
    marker='          <SyncCenterPage />'
    if marker not in text:
        pos=text.find('      case "Settings":')
        if pos<0: raise ValueError('AppShell Settings case not found')
        end=text.find('      default:',pos)
        if end<0: raise ValueError('AppShell default route not found')
        seg=text[pos:end]
        seg2=seg.replace('        return (\n          <SettingsPage', '        return (\n          <>\n          <SettingsPage',1)
        if seg2==seg: raise ValueError('Unexpected Settings case layout')
        old='          />\n        );'
        if old not in seg2: raise ValueError('Settings page closing tag not found')
        seg2=seg2.replace(old,'          />\n          <SyncCenterPage />\n          </>\n        );',1)
        text=text[:pos]+seg2+text[end:]
    return text

def patch_vite(text):
    if '"/api/sync"' in text: return text
    pattern=r'(proxy:\s*\{\s*"/api/monitor":\s*\{[^}]+\})\s*\}'
    replacement=r'\1, "/api/sync": { target: "http://127.0.0.1:4320", changeOrigin: false } }'
    result,count=re.subn(pattern,replacement,text,count=1)
    if count!=1: raise ValueError('Vite monitor proxy block not found; refusing unsafe patch')
    return result

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('project',help='CCFS project directory (contains package.json and src/)')
    parser.add_argument('--check',action='store_true',help='Validate without changing files')
    args=parser.parse_args()
    project=Path(args.project).expanduser().resolve()
    shell=project/'src/app/AppShell.jsx';vite=project/'vite.config.js'
    if not (project/'package.json').is_file() or not shell.is_file() or not vite.is_file():
        parser.error('Project path is not a CCFS source directory')
    updated={shell:patch_app(shell.read_text(encoding='utf-8')),vite:patch_vite(vite.read_text(encoding='utf-8'))}
    source_backend=ROOT/'backend'
    source_frontend=ROOT/'frontend/src/features/sync'
    for path in [source_backend/'src/server.js',source_backend/'migrations/001_init.sql',source_frontend/'syncEngine.js',source_frontend/'SyncCenterPage.jsx']:
        if not path.is_file(): raise FileNotFoundError(path)
    print('CHECK OK: compatible with CCFS files')
    if args.check: return
    for target,new in updated.items():
        if target.read_text(encoding='utf-8')!=new:
            backup=target.with_name(target.name+'.pre-phase4.bak')
            if not backup.exists(): shutil.copy2(target,backup)
            target.write_text(new,encoding='utf-8')
            print('Patched:',target.relative_to(project))
    # Never overwrite existing backend deployment files: if already present, back them up first.
    for src in sorted(source_backend.rglob('*')):
        if not src.is_file() or '__pycache__' in src.parts:continue
        dst=project/'backend'/src.relative_to(source_backend)
        dst.parent.mkdir(parents=True,exist_ok=True)
        if dst.exists() and dst.read_bytes()==src.read_bytes():continue
        if dst.exists():
            backup=dst.with_name(dst.name+'.pre-phase4.bak')
            if not backup.exists():shutil.copy2(dst,backup)
        shutil.copy2(src,dst)
        print('Installed:',dst.relative_to(project))
    for src in sorted(source_frontend.iterdir()):
        if not src.is_file():continue
        dst=project/'src/features/sync'/src.name;dst.parent.mkdir(parents=True,exist_ok=True)
        if dst.exists() and dst.read_bytes()==src.read_bytes():continue
        if dst.exists():
            backup=dst.with_name(dst.name+'.pre-phase4.bak')
            if not backup.exists():shutil.copy2(dst,backup)
        shutil.copy2(src,dst);print('Installed:',dst.relative_to(project))
    print('DONE. Existing CCFS data, storage mode and backend/.env are untouched.')

if __name__=='__main__':main()
