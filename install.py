#!/usr/bin/env python3
"""CCFS Phase 6 additive hardening installer. --check writes nothing; default backs up edits."""
from __future__ import annotations
import argparse
import datetime as dt
import json
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAYLOAD = HERE / 'payload'
EXTRA = [
 'src/pwa/sw.template.js','src/pwa/swBuild.mjs','src/pwa/registerPwa.js','src/pwa/skipLink.js','src/pwa/pwa.css',
 'public/manifest.webmanifest','public/icons/icon-192.png','public/icons/icon-512.png',
 'checks/release.pwa.spec.mjs',
 'scripts/release_gate.py','docs/phase6/RELEASE_GUIDE.md','docs/phase6/ARCHITECTURE.md','docs/phase6/FEATURES.md','docs/phase6/BACKUP_RESTORE.md',
 'docs/phase6/DEPLOYMENT.md','docs/phase6/RELEASE_REPORT.md','docs/phase6/RESPONSIVE_QA.md',
]
MODIFY = ['index.html','src/main.jsx','vite.config.js','src/app/AppShell.jsx','src/components/feedback/LoadingState.jsx','src/components/feedback/ErrorBoundary.jsx','backend/.env.example','README.md','.gitignore']

class Blocked(Exception): pass

def add_once(text, old, replacement, marker):
 if marker in text: return text
 if text.count(old) != 1: raise Blocked('Cannot locate unique insertion anchor: ' + marker)
 return text.replace(old,replacement,1)

def transform(path, text):
 if path == 'index.html':
  text=add_once(text,'<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
   '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />\n    <link rel="manifest" href="/manifest.webmanifest" />\n    <meta name="apple-mobile-web-app-capable" content="yes" />', 'rel="manifest"')
  text=add_once(text,'<div id="root"></div>', '<a href="#ccfs-main" class="ccfs-skip-link">Lewati ke konten utama</a>\n    <div id="root"></div>', 'ccfs-skip-link')
 elif path == 'src/main.jsx':
  text=add_once(text,'import "./styles/feedback.css";', 'import "./styles/feedback.css";\nimport "./pwa/pwa.css";\nimport { registerPwa } from "./pwa/registerPwa.js";\nimport { registerSkipLink } from "./pwa/skipLink.js";', 'registerPwa.js')
  text=add_once(text,'const migration = runMigrations();', 'const migration = runMigrations();\nregisterPwa();\nregisterSkipLink();', 'registerPwa();')
 elif path == 'vite.config.js':
  if 'ccfsPwaPlugin()' not in text:
   text=add_once(text,'import react from "@vitejs/plugin-react";',
     'import react from "@vitejs/plugin-react";\nimport { readFileSync } from "node:fs";\nimport { buildServiceWorker } from "./src/pwa/swBuild.mjs";\n\nfunction ccfsPwaPlugin() {\n  return {\n    name: "ccfs-static-shell-pwa",\n    apply: "build",\n    generateBundle(_options, bundle) {\n      const template = readFileSync(new URL("./src/pwa/sw.template.js", import.meta.url), "utf8");\n      this.emitFile({type:"asset", fileName:"sw.js", source: buildServiceWorker(template, Object.keys(bundle))});\n    },\n  };\n}', 'ccfs-static-shell-pwa')
   text=add_once(text,'plugins: [react()],','plugins: [react(), ccfsPwaPlugin()],','plugins: [react(), ccfsPwaPlugin()]')
 elif path == 'src/app/AppShell.jsx':
  text=add_once(text,'<div className="main-area">','<div id="ccfs-main" tabIndex={-1} className="main-area">','id="ccfs-main"')
  if 'ccfs-lazy-automation-v6' not in text:
   # Automation Center is a heavier page and can be code-split without changing its route or props.
   text=add_once(text,'import AutomationCenterPage from "../features/automation/AutomationCenterPage.jsx"; // CCFS_PHASE_5_6_1_AUTOMATION_OVERVIEW\n','', 'ccfs-lazy-automation-v6-import-removed')
   text=add_once(text,'const QuickToolsPage = lazy(() => import("../QuickTools.jsx"));', 'const QuickToolsPage = lazy(() => import("../QuickTools.jsx"));\nconst AutomationCenterPage = lazy(() => import("../features/automation/AutomationCenterPage.jsx")); // ccfs-lazy-automation-v6', 'ccfs-lazy-automation-v6')
 elif path == 'src/components/feedback/LoadingState.jsx':
  if 'ccfs-skeleton-lines' not in text:
   text=add_once(text,'<span className="spinner" aria-hidden="true" />', '<span className="spinner" aria-hidden="true" />\n      <span className="ccfs-skeleton-lines" aria-hidden="true"><i/><i/><i/></span>', 'ccfs-skeleton-lines')
 elif path == 'src/components/feedback/ErrorBoundary.jsx':
  if 'static getDerivedStateFromProps' not in text:
   text=add_once(text, 'state = { error: null };', 'state = { error: null, activeKey: this.props.resetKey };', 'activeKey: this.props.resetKey')
   text=add_once(text, 'static getDerivedStateFromError(error) {', 'static getDerivedStateFromProps(props, state) {\n    if (props.resetKey !== state.activeKey) return { error: null, activeKey: props.resetKey };\n    return null;\n  }\n\n  static getDerivedStateFromError(error) {', 'static getDerivedStateFromProps')
   old='  componentDidUpdate(previous) {\n    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });\n  }\n\n'
   if text.count(old)!=1: raise Blocked('ErrorBoundary lifecycle differed; refuse to replace')
   text=text.replace(old,'',1)
 elif path == 'backend/.env.example':
  lines=text.splitlines(keepends=True)
  found=0
  for i,line in enumerate(lines):
   if line.startswith('DATABASE_URL='):
    newline='\r\n' if line.endswith('\r\n') else '\n'
    lines[i]='DATABASE_URL=postgresql://ccfs_runtime:REPLACE_WITH_RUNTIME_PASSWORD@127.0.0.1:5432/ccfs'+newline
    found+=1
  if found != 1: raise Blocked('Cannot sanitize .env.example: DATABASE_URL count != 1')
  text=''.join(lines)
 elif path == 'README.md':
  if '## Phase 6 — Release hardening' not in text:
   text+='\n\n## Phase 6 — Release hardening\n\nThis project includes a production-only PWA static shell. **Not full offline functionality.** See [Phase 6 release guide](docs/phase6/RELEASE_GUIDE.md), [architecture](docs/phase6/ARCHITECTURE.md), [backup/restore](docs/phase6/BACKUP_RESTORE.md), [deployment](docs/phase6/DEPLOYMENT.md), and [release report](docs/phase6/RELEASE_REPORT.md).\n'
 elif path == '.gitignore':
  if '# CCFS Phase 6 local installer artifacts' not in text:
   text+='\n# CCFS Phase 6 local installer artifacts\n.ccfs-backups/\nccfs-*-backup-*/\n*-backup-*/\npayload/\nfiles/\n*.audit-report.json\n'
 return text

def run(project: Path, check: bool):
 project=project.resolve()
 if not project.is_dir(): raise Blocked('Project folder missing')
 current={}
 for p in MODIFY:
  path=project/p
  if not path.is_file(): raise Blocked('Required project file missing: '+p)
  raw=path.read_bytes()
  if b'\x00' in raw: raise Blocked('Non-text project file: '+p)
  try: text=raw.decode('utf-8-sig')
  except UnicodeDecodeError: raise Blocked('Non UTF-8 file: '+p)
  newline='\r\n' if b'\r\n' in raw else '\n'
  result=transform(p,text.replace('\r\n','\n'))
  if newline=='\r\n':result=result.replace('\r\n','\n').replace('\n','\r\n')
  current[p]=(raw,result.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8'))
 new=[]
 for p in EXTRA:
  source=PAYLOAD/p;target=project/p
  if not source.is_file():raise Blocked('Package is incomplete: '+p)
  if target.exists():
   if not target.is_file() or target.read_bytes()!=source.read_bytes():raise Blocked('Local file exists with different content: '+p)
  else:new.append(p)
 updated=[p for p,(old,out) in current.items() if old!=out]
 print('Planned: '+str(len(updated))+' updates, '+str(len(new))+' additions')
 if check:
  print('CHECK OK - no files modified');return
 if not updated and not new:
  print('INSTALL OK - already installed');return
 backup=project/'.ccfs-backups'/('phase6-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
 try:
  backup.mkdir(parents=True,exist_ok=False)
  for p in updated:
   (backup/p).parent.mkdir(parents=True,exist_ok=True)
   (backup/p).write_bytes(current[p][0])
  for p in updated:(project/p).write_bytes(current[p][1])
  for p in new:
   (project/p).parent.mkdir(parents=True,exist_ok=True)
   shutil.copy2(PAYLOAD/p,project/p)
 except Exception:
  for p in updated:
   saved=backup/p
   if saved.exists(): (project/p).write_bytes(saved.read_bytes())
  for p in new:
   target=project/p
   if target.exists(): target.unlink()
  raise
 print('INSTALL OK')
 print('Code backup: '+str(backup))
 print('Next: node --test checks/release.pwa.spec.mjs; npm run build; npm run lint')

if __name__=='__main__':
 ap=argparse.ArgumentParser()
 ap.add_argument('project')
 ap.add_argument('--check',action='store_true')
 args=ap.parse_args()
 try: run(Path(args.project),args.check)
 except Blocked as e: print('INSTALL BLOCKED: '+str(e));raise SystemExit(2)
