#!/usr/bin/env python3
"""CCFS non-destructive maintenance audit for a local Windows project."""
import argparse, datetime, json, os, pathlib, re, subprocess, sys, urllib.request, urllib.error

EXPECTED = {
    'Overview': '/overview', 'Tasks': '/tasks', 'Notes': '/notes', 'Calendar': '/calendar',
    'Analytics': '/analytics', 'Network Toolkit': '/network-toolkit',
    'Network Topology': '/network-topology', 'Configuration Library': '/configuration-library',
    'Developer Tools': '/developer-tools', 'Network Monitor': '/network-monitor',
    'AI Assistant': '/ai-assistant', 'Automation Center': '/automation-center',
    'Command Palette': '/command-palette', 'Quick Tools': '/quick-tools',
    'Activity': '/activity', 'Integrations': '/integrations', 'Settings': '/settings'
}
FILES = [
 'package.json','vite.config.js','src/app/AppShell.jsx','src/app/routes.js','src/app/navigation.js',
 'src/features/engineering/NetworkToolkitPage.jsx','src/features/engineering/topology/TopologyPage.jsx',
 'src/features/engineering/config-library/ConfigurationLibraryPage.jsx',
 'src/features/engineering/devtools/DeveloperToolsPage.jsx',
 'src/features/engineering/monitor/NetworkMonitorPage.jsx',
 'src/services/storage/schemas.js','src/services/backup.js','agent/monitor-agent.mjs',
 'agent/targets.json',
]

def result(name, status, detail=''):
    return {'check':name,'status':status,'detail':str(detail)[:5000]}

def read(root, path):return (root/path).read_text(encoding='utf-8')

def cmd_run(name, cmd, root, timeout):
    try:
        v=subprocess.run(cmd,cwd=root,encoding='utf-8',errors='replace',capture_output=True,timeout=timeout,shell=False)
        return result(name,'PASS' if v.returncode==0 else 'FAIL', f'exit={v.returncode}\n'+(v.stdout+'\n'+v.stderr)[-8500:])
    except FileNotFoundError:
        return result(name,'FAIL',f'Command not installed: {cmd[0]}')
    except subprocess.TimeoutExpired:
        return result(name,'FAIL',f'Timed out after {timeout}s')

def agent_health():
    try:
        req=urllib.request.Request('http://127.0.0.1:4318/api/monitor/health',headers={'X-CCFS-Agent':'1'})
        with urllib.request.urlopen(req,timeout=4) as res:
            data=json.load(res)
        valid=data.get('connected') is True and data.get('mode')=='real' and data.get('source')=='local-agent' and isinstance(data.get('allowedIPv4'),list)
        return result('Local agent health','PASS' if valid else 'FAIL','Connected to 127.0.0.1:4318; response fields validated (target IP list not logged)' if valid else 'Unexpected health response')
    except (urllib.error.URLError,TimeoutError) as e:return result('Local agent health','SKIP',f'Not running or unavailable: {type(e).__name__}')
    except (ValueError,TypeError) as e:return result('Local agent health','FAIL',f'Malformed health response: {type(e).__name__}')

def audit(root, with_agent=False):
    out=[]
    missing=[p for p in FILES if not (root/p).is_file()]
    out.append(result('Required project files','FAIL' if missing else 'PASS', ', '.join(missing) if missing else f'All {len(FILES)} critical files present'))
    if missing:return out
    pkg=json.loads(read(root,'package.json'))
    scripts=pkg.get('scripts',{})
    for s in ['test','lint','build','monitor:agent']:
        out.append(result(f'npm script: {s}','PASS' if s in scripts else 'FAIL',scripts.get(s,'Missing')))
    routes=read(root,'src/app/routes.js')
    found=dict(re.findall(r'\{\s*id:\s*[\'\"]([^\'\"]+)[\'\"]\s*,\s*path:\s*[\'\"]([^\'\"]+)',routes))
    diff=[f'{key} expected {path}, got {found.get(key)}' for key,path in EXPECTED.items() if found.get(key)!=path]
    out.append(result('Navigation routes','PASS' if not diff else 'FAIL', '; '.join(diff) if diff else f'{len(EXPECTED)} routes match'))
    shell=read(root,'src/app/AppShell.jsx')
    active=['Network Toolkit','Network Topology','Configuration Library','Developer Tools','Network Monitor']
    absent=[x for x in active if f'case "{x}"' not in shell and f"case '{x}'" not in shell]
    out.append(result('Engineering page integration','PASS' if not absent else 'FAIL','; '.join(absent) if absent else 'All 5 Engineering cases present'))
    agent=read(root,'agent/monitor-agent.mjs')
    out.append(result('Agent loopback binding','PASS' if "HOST='127.0.0.1'" in agent or 'HOST="127.0.0.1"' in agent else 'WARN','Check agent host setting before use'))
    out.append(result('Node dependencies','PASS' if (root/'node_modules').exists() else 'FAIL','node_modules present' if (root/'node_modules').exists() else 'Run npm install or npm ci first'))
    # Use npm.cmd on Windows to avoid shell=True and keep commands transparent.
    npm='npm.cmd' if os.name=='nt' else 'npm'
    for name,args,timeout in [('Unit and integration tests',['test'],150),('Lint',['run','lint'],120),('Production build',['run','build'],150)]:
        out.append(cmd_run(name,[npm,*args],root,timeout))
    if with_agent:out.append(agent_health())
    else:out.append(result('Local agent health','SKIP','Use --agent to perform read-only health check; no ICMP probes issued'))
    return out

def main():
    p=argparse.ArgumentParser(description='Non-destructive regression audit of CCFS')
    p.add_argument('project',type=pathlib.Path,help='Path to command-center project')
    p.add_argument('--agent',action='store_true',help='Check local agent health only (no ping)')
    args=p.parse_args(); root=args.project.expanduser().resolve()
    if not (root/'package.json').is_file():sys.exit(f'Not a CCFS project folder: {root}')
    checks=audit(root,args.agent)
    now=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    report={'title':'CCFS Maintenance 3.6.5 - Regression Audit','timestamp_utc':now,'project':str(root),'checks':checks,
            'summary':{s:sum(c['status']==s for c in checks) for s in ['PASS','FAIL','WARN','SKIP']},
            'note':'Read-only source checks + npm test/lint/build. Build output dist/ is generated by Vite. Browser data and agent targets are not modified.'}
    output=root/'ccfs-regression-report.json';output.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
    for c in checks:print(f"[{c['status']:4}] {c['check']}")
    print(f"\nSaved: {output}\nSummary: {report['summary']}")
    if report['summary']['FAIL']:sys.exit(1)

if __name__=='__main__':main()
