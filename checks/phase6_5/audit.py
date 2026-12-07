#!/usr/bin/env python3
"""Non-destructive CCFS baseline and source audit; creates report outside source by default."""
import argparse, datetime as dt, json, os, re, subprocess, sys
from pathlib import Path

SKIP_DIRS={'node_modules','.git','dist','.ccfs-backups','.venv','coverage'}
REQUIRED=['src/app/AppShell.jsx','src/app/routes.js','src/components/layout/Sidebar.jsx',
          'src/features/dashboard/DashboardPage.jsx','src/features/notes/NotesPage.jsx',
          'src/features/engineering/monitor/NetworkMonitorPage.jsx',
          'src/features/ai/AIAssistantPage.jsx','src/features/sync/syncEngine.js',
          'src/styles/phase6-4-responsive.css','backend/package.json']
IMPORT_RE=re.compile(r'''(?:^|\s)(?:import|export)\s+(?:[^'";]+?\s+from\s+)?['"](\.[^'"]+)['"]''',re.M)
EXTS=['','.js','.jsx','.mjs','.json','.css','/index.js','/index.jsx','/index.mjs']

def capture(cmd,cwd,timeout=180):
    try:
        proc=subprocess.run(cmd,cwd=cwd,capture_output=True,text=True,timeout=timeout,encoding='utf-8',errors='replace')
        output=(proc.stdout+'\n'+proc.stderr)[-16000:]
        return {'status':'PASS' if proc.returncode==0 else 'FAIL','exit_code':proc.returncode,'command':' '.join(cmd),'tail':output}
    except FileNotFoundError:
        return {'status':'BLOCKED','command':' '.join(cmd),'reason':'Executable missing'}
    except subprocess.TimeoutExpired:
        return {'status':'BLOCKED','command':' '.join(cmd),'reason':'Timeout'}

def scan(root):
    findings=[]
    for rel in REQUIRED:
        if not (root/rel).is_file():findings.append({'severity':'critical','kind':'missing','path':rel})
    scanned=0
    for base in [root/'src',root/'backend/src']:
        if not base.exists():continue
        for f in base.rglob('*'):
            if any(a in SKIP_DIRS for a in f.parts) or not f.is_file() or f.suffix not in {'.jsx','.js','.mjs'}:continue
            try:content=f.read_text(encoding='utf-8-sig')
            except UnicodeError:continue
            scanned+=1
            for rel in IMPORT_RE.findall(content):
                target=f.parent/rel
                if not any(Path(str(target)+ext).is_file() for ext in EXTS):
                    findings.append({'severity':'high','kind':'unresolved_relative_import','path':str(f.relative_to(root)), 'import':rel})
    shell=(root/'src/app/AppShell.jsx')
    if shell.is_file():
        txt=shell.read_text(encoding='utf-8-sig')
        for route in ['Overview','Tasks','Notes','Calendar','Analytics','AI Assistant','Settings','Network Monitor']:
            if route not in txt:findings.append({'severity':'medium','kind':'route_not_referenced_in_shell','route':route})
    styles=root/'src/styles/phase6-4-responsive.css'
    if styles.is_file():
        main=(root/'src/main.jsx').read_text(encoding='utf-8-sig') if (root/'src/main.jsx').is_file() else ''
        shell=(root/'src/app/AppShell.jsx').read_text(encoding='utf-8-sig') if (root/'src/app/AppShell.jsx').is_file() else ''
        if 'phase6-4-responsive.css' not in main+shell:
            findings.append({'severity':'critical','kind':'stylesheet_exists_but_not_imported','path':str(styles.relative_to(root))})
    return scanned,findings

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--project',default='.')
    parser.add_argument('--run',action='store_true',help='Run build, lint, frontend and backend unit tests (no DB/API tests)')
    parser.add_argument('--db',action='store_true',help='EXPLICIT opt-in: execute backend test:db on configured DB. Use isolated TEST DB ONLY')
    parser.add_argument('--output',default=None)
    args=parser.parse_args();root=Path(args.project).resolve()
    report={'phase':'6.5','generated_at_utc':dt.datetime.now(dt.timezone.utc).isoformat(),
            'project':str(root),'note':'Audit runs on local project; no release READY assertion', 'source_findings':[],'commands':{}}
    if not (root/'package.json').is_file():print('Not a CCFS project',file=sys.stderr);return 2
    report['commands']['git_status']=capture(['git','status','--short'],root,15)
    report['commands']['node_version']=capture(['node','--version'],root,15)
    report['commands']['npm_version']=capture(['npm','--version'],root,15)
    report['scanned_source_files'],report['source_findings']=scan(root)
    report['phase6_4_1_status']='NOT VERIFIED — inspect actual local CSS and browser state'
    report['browser_qa']='NOT RUN — run responsive.mjs with Playwright explicitly'
    report['db_rls']='NOT VERIFIED — opt-in backend test:db in isolated test environment'
    if args.run:
        tasks=[('frontend_build',['npm','run','build'],root),('frontend_lint',['npm','run','lint'],root),
               ('frontend_tests',['npm','test'],root),('backend_unit',['npm','test'],root/'backend'),
               ('backend_ai',['npm','run','test:ai'],root/'backend')]
        for name,command,cwd in tasks:
            report['commands'][name]=capture(command,cwd,180)
    else:report['baseline']='NOT EXECUTED — rerun with --run to capture actual baseline'
    if args.db:
        report['commands']['backend_db_integration']=capture(['npm','run','test:db'],root/'backend',180)
        report['db_rls']='See backend_db_integration result; still review runtime role privileges and production configuration separately'
    out=Path(args.output).resolve() if args.output else root/'.ccfs-backups'/'phase6-5-reports'/'audit.json'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
    print('Audit report:',out)
    print('Static source findings:',len(report['source_findings']))
    for k,v in report['commands'].items():print(k,':',v['status'])
    if report['source_findings'] or any(x['status']=='FAIL' for x in report['commands'].values()):
        print('RELEASE BLOCKED — findings or failing checks')
        return 1
    print('NOT RELEASE READY — browser, data, security and integration evidence still required')
    return 0
if __name__=='__main__':sys.exit(main())
