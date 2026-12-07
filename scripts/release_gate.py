#!/usr/bin/env python3
"""Phase 6: evidence-based verification. Never changes user collections or runs DB migrations."""
import argparse
import datetime
import json
import re
import subprocess
from pathlib import Path

EXPECTED=[
 'src/app/AppShell.jsx','src/features/tasks/TasksPage.jsx','src/features/ai/AIAssistantUnifiedPage.jsx',
 'src/features/automation/AutomationCenterPage.jsx','src/features/automation/RuleBuilderPanel.jsx',
 'src/features/automation/AutomationAuditPanel.jsx','src/features/automation/ScheduleReviewPanel.jsx',
 'src/features/automation/AutomationMonitorPanel.jsx','src/pwa/swBuild.mjs',
 'public/manifest.webmanifest','public/icons/icon-192.png','public/icons/icon-512.png',
 'checks/release.pwa.spec.mjs','backend/.env.example','backend/src/server.js',
 'docs/BACKUP_RESTORE.md','docs/DEPLOYMENT.md','docs/RESPONSIVE_QA.md',
]

def check(project):
 entries=[]
 def item(name,passed,note): entries.append({'name':name,'result':'PASS' if passed else 'FAIL','note':note})
 for x in EXPECTED:item('file:'+x,(project/x).is_file(),'Required release source')
 env=project/'backend/.env.example'
 if env.exists():
  data=env.read_text(encoding='utf-8-sig',errors='replace')
  line=next((l for l in data.splitlines() if l.startswith('DATABASE_URL=')),None)
  item('security:example-database-url',bool(line and 'REPLACE_WITH_RUNTIME_PASSWORD' in line),'Example must not contain password-like values')
 idx=project/'index.html'
 if idx.exists():item('pwa:manifest-referenced','rel="manifest"' in idx.read_text(encoding='utf-8-sig'),'Manifest link in HTML')
 vite=project/'vite.config.js'
 if vite.exists():item('pwa:plugin','ccfsPwaPlugin()' in vite.read_text(encoding='utf-8-sig'),'Build emits service worker')
 return entries

def run_commands(project):
 commands=[('frontend:pwa-tests',['node','--test','checks/release.pwa.spec.mjs'],project),
 ('frontend:lint',['npm','run','lint'],project),('frontend:build',['npm','run','build'],project),
 ('frontend:tests',['npm','test'],project),('backend:logic',['npm','test'],project/'backend'),
 ('backend:ai',['npm','run','test:ai'],project/'backend')]
 results=[]
 for name,argv,workdir in commands:
  if not (workdir/'node_modules').is_dir():
   results.append({'name':name,'result':'BLOCKED','note':'npm dependencies missing'});continue
  try:
   proc=subprocess.run(argv,cwd=workdir,capture_output=True,text=True,timeout=180,errors='replace')
   results.append({'name':name,'result':'PASS' if proc.returncode==0 else 'FAIL','note':f'Exit code {proc.returncode}; output deliberately not saved (may contain sensitive content)'})
  except (OSError,subprocess.TimeoutExpired) as e:
   results.append({'name':name,'result':'BLOCKED','note':type(e).__name__})
 build=project/'dist'
 for path in ['index.html','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png']:
  results.append({'name':'dist:'+path,'result':'PASS' if (build/path).is_file() else 'FAIL','note':'Built artifact expected'})
 return results

if __name__=='__main__':
 ap=argparse.ArgumentParser()
 ap.add_argument('project')
 mode=ap.add_mutually_exclusive_group(required=True)
 mode.add_argument('--check',action='store_true');mode.add_argument('--run',action='store_true')
 ap.add_argument('--out',help='Report JSON destination outside project folder')
 opt=ap.parse_args();project=Path(opt.project).resolve()
 if not project.is_dir():ap.error('Project missing')
 if opt.check and opt.out:ap.error('--check is read-only: --out not allowed')
 results=check(project)
 if opt.run:
  results+=run_commands(project)
  out=Path(opt.out).resolve() if opt.out else (Path(__file__).resolve().parent/'ccfs-release-report.json')
  if out==project or project in out.parents:ap.error('Report path must be outside the project tree')
  out.parent.mkdir(parents=True,exist_ok=True)
  report={'date_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'phase':'6','scope':'automated checks only','checks':results,
   'manual_gates':['backup/restore round trip','offline writes/reconnect/sync conflict','multi-account authorization and CSRF','responsive mobile/tablet/desktop','production HTTPS PWA update','credential rotation and secret review']}
  report['decision']='HOLD' # automated green does not cover manual gates
  out.write_text(json.dumps(report,indent=2),encoding='utf-8')
  print('REPORT:',out)
 for v in results:print(f"[{v['result']}] {v['name']}: {v['note']}")
 summary={k:sum(v['result']==k for v in results) for k in ('PASS','FAIL','BLOCKED')}
 print('SUMMARY:',json.dumps(summary))
 print('RELEASE DECISION: HOLD pending manual acceptance criteria')
 raise SystemExit(1 if summary['FAIL'] else 0)
