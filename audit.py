#!/usr/bin/env python3
"""CCFS Phase 5.6.6: non-invasive preflight and optional automated regression runner.

--check: read-only checks. --run: runs tests/build/lint; build may write dist/.
No database migrations, no network requests by the audit script, no reading secrets.
"""
import argparse
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

REQUIRED = {
    'app-shell': 'src/app/AppShell.jsx',
    'ai-unified': 'src/features/ai/AIAssistantUnifiedPage.jsx',
    'ai-renderer': 'src/features/ai/components/AiMessageRenderer.jsx',
    'tasks': 'src/features/tasks/TasksPage.jsx',
    'workflow-555': 'src/features/tasks/WorkflowAutomation.jsx',
    'automation-center': 'src/features/automation/AutomationCenterPage.jsx',
    'rule-builder': 'src/features/automation/RuleBuilderPanel.jsx',
    'audit-trail': 'src/features/automation/AutomationAuditPanel.jsx',
    'schedule': 'src/features/automation/ScheduleReviewPanel.jsx',
    'rules': 'src/features/automation/ruleBuilder.mjs',
    'backend-provider': 'backend/src/ai/providers.mjs',
    'backend-ai-routes': 'backend/src/ai/routes.js',
    'frontend-pkg': 'package.json',
    'backend-pkg': 'backend/package.json',
}
OPTIONAL = {
    'monitor-565': [
        'src/features/automation/AutomationMonitorPanel.jsx',
        'src/features/automation/AutomationMonitoringPanel.jsx',
        'src/features/automation/AutomationMonitor.jsx',
        'src/features/automation/AutomationHealthPanel.jsx',
    ],
}

def result(name, status, detail):
    return {'name': name, 'status': status, 'detail': detail}

def read_source(root, path):
    try:
        return (root / path).read_text(encoding='utf-8')
    except (OSError, UnicodeError):
        return ''

def marker_checks(root):
    checks = []
    for key, path in REQUIRED.items():
        checks.append(result(f'file:{key}', 'PASS' if (root / path).is_file() else 'FAIL', path))
    for key, alternatives in OPTIONAL.items():
        found = [p for p in alternatives if (root / p).is_file()]
        checks.append(result(f'file:{key}', 'PASS' if found else 'INFO', ', '.join(found) if found else 'Nama komponen monitor bisa berbeda; periksa integrasi halaman'))
    app = read_source(root, REQUIRED['app-shell'])
    ai = read_source(root, REQUIRED['ai-unified'])
    auto = read_source(root, REQUIRED['automation-center'])
    tasks = read_source(root, REQUIRED['tasks'])
    workflow = read_source(root, REQUIRED['workflow-555'])
    rules = read_source(root, REQUIRED['rule-builder'])
    backend = read_source(root, REQUIRED['backend-ai-routes'])
    indicators = [
        ('route:automation', 'AutomationCenterPage' in app and 'case "Automation Center"' in app),
        ('route:ai', 'AIAssistantPage' in app and 'case "AI Assistant"' in app),
        ('ai:health', 'AiHealthMonitor' in ai),
        ('ai:usage', 'AiUsageAnalytics' in ai),
        ('ai:recovery', 'AiRecoveryNotice' in ai),
        ('ai:knowledge', 'KnowledgeAccessPanel' in ai),
        ('ai:context', 'ContextReviewPanel' in ai),
        ('ai:task-insights', 'TaskInsightsPanel' in ai),
        ('automation:rules', 'RuleBuilderPanel' in auto),
        ('automation:audit', 'AutomationAuditPanel' in auto),
        ('automation:schedule', 'ScheduleReviewPanel' in auto),
        ('automation:manual-approval', 'window.confirm' in rules and 'applyApprovedRule' in rules),
        ('automation:task-history', 'WorkflowAutomation' in tasks and 'applyWorkflowApproved' in workflow),
        ('backend:auth-provider-route', "app.get('/api/sync/ai/providers', auth" in backend),
        ('backend:auth-chat-route', "app.post('/api/sync/ai/chat', auth" in backend),
    ]
    for name, present in indicators:
        checks.append(result(name, 'PASS' if present else 'WARN', 'Terlihat pada kode' if present else 'Periksa manual; pola integrasi mungkin berbeda'))
    monitor_hint = any(x in auto for x in ('Monitoring & Recovery', 'AutomationMonitor', 'MonitoringPanel', 'MonitorRecovery', 'MonitorPanel'))
    checks.append(result('automation:monitor-565', 'PASS' if monitor_hint else 'WARN', 'Integrasi monitor ditemukan' if monitor_hint else 'Tidak ditemukan pada marker umum; periksa Phase 5.6.5 di browser'))
    if 'dangerouslySetInnerHTML' in ai:
        checks.append(result('security:raw-html', 'WARN', 'Periksa penggunaan dangerouslySetInnerHTML di halaman AI'))
    else:
        checks.append(result('security:raw-html', 'PASS', 'Tidak ada dangerouslySetInnerHTML pada halaman AI utama'))
    # Check .gitignore names only; do not read env or credential files.
    ignore = read_source(root, '.gitignore')
    checks.append(result('security:env-ignore', 'PASS' if re.search(r'(?m)^\.env\s*$', ignore) else 'WARN', 'Pastikan .env dan backup rahasia tidak di-commit'))
    return checks

def tracked_secret_names(root):
    if not shutil.which('git') or not (root / '.git').exists():
        return result('security:tracked-env', 'INFO', 'Git tidak tersedia atau direktori ini bukan checkout')
    try:
        run = subprocess.run(['git', '-C', str(root), 'ls-files', '-z'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=12, check=False)
        if run.returncode:
            return result('security:tracked-env', 'WARN', 'git ls-files gagal; periksa manual')
        names = [n.decode('utf-8', errors='replace').replace('\\', '/') for n in run.stdout.split(b'\0') if n]
        bad = []
        for n in names:
            base = n.split('/')[-1].lower()
            if (base == '.env' or base.startswith('.env.') or base.endswith(('.env.bak', '.env.backup', '.env.old', '.env.save'))) and not (base.endswith('.example') or base == '.env.example'):
                bad.append(n)
        return result('security:tracked-env', 'FAIL' if bad else 'PASS', f'{len(bad)} file env non-example terlacak Git' if bad else 'Tidak ada nama file .env rahasia terlacak Git')
    except (OSError, subprocess.TimeoutExpired):
        return result('security:tracked-env', 'WARN', 'Pemeriksaan git gagal')

def commands(root):
    actions = []
    node = shutil.which('node')
    npm = shutil.which('npm.cmd') if sys.platform == 'win32' else shutil.which('npm')
    if not npm:
        npm = shutil.which('npm')
    if not node or not npm:
        return [result('tooling:node-npm', 'FAIL', 'Node.js/npm tidak ditemukan di PATH')]
    checks = sorted((root / 'checks').glob('*.spec.mjs')) if (root / 'checks').is_dir() else []
    auto_checks = [p for p in checks if any(w in p.name.lower() for w in ('automation', 'workflow', 'smart-notification', 'task-insights', 'usage-analytics', 'health-monitor', 'error-recovery'))]
    if auto_checks:
        actions.append(('frontend:targeted-tests', [node, '--test', *map(str, auto_checks)], root, 180))
    else:
        actions.append(('frontend:targeted-tests', None, root, 0))
    actions.extend([
        ('frontend:lint', [npm, 'run', 'lint'], root, 180),
        ('frontend:build', [npm, 'run', 'build'], root, 180),
        ('backend:logic-tests', [npm, 'test'], root / 'backend', 180),
        ('backend:ai-tests', [npm, 'run', 'test:ai'], root / 'backend', 180),
    ])
    for name, argv, cwd, timeout in actions:
        if argv is None:
            actions_result = result(name, 'WARN', 'Tidak ditemukan tes sasaran di checks/')
        elif not cwd.is_dir():
            actions_result = result(name, 'FAIL', 'Direktori backend tidak ditemukan')
        elif not (cwd / 'node_modules').is_dir():
            actions_result = result(name, 'WARN', 'node_modules tidak tersedia; jalankan npm ci secara manual setelah meninjau package-lock')
        else:
            start = time.monotonic()
            try:
                p = subprocess.run(argv, cwd=str(cwd), capture_output=True, text=True, timeout=timeout, check=False, errors='replace')
                seconds = round(time.monotonic()-start, 1)
                actions_result = result(name, 'PASS' if p.returncode == 0 else 'FAIL', f'Exit code {p.returncode}, {seconds}s. Jika gagal, jalankan perintah dari README untuk melihat log secara lokal.')
            except subprocess.TimeoutExpired:
                actions_result = result(name, 'FAIL', f'Proses melebihi batas {timeout}s')
            except OSError:
                actions_result = result(name, 'FAIL', 'Gagal menjalankan proses')
        yield actions_result

def main():
    parser = argparse.ArgumentParser(description='CCFS Phase 5.6.6 audit. --check read-only; --run runs tests/build/lint.')
    parser.add_argument('project', type=Path, help='Lokasi root CCFS')
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--check', action='store_true', help='Read-only audit; no file modifications')
    group.add_argument('--run', action='store_true', help='Audit + unit tests, lint, build (dist may change)')
    parser.add_argument('--out', type=Path, default=None, help='Optional JSON report destination, only with --run; must be outside project')
    args = parser.parse_args()
    root = args.project.expanduser().resolve()
    if not root.is_dir():
        parser.error('Direktori proyek tidak ditemukan')
    if args.check and args.out:
        parser.error('--check tidak menulis report; gunakan --run --out')
    report = {'phase':'5.6.6', 'mode':'run' if args.run else 'check', 'project_root':str(root), 'generated_at':dt.datetime.now(dt.timezone.utc).isoformat(), 'checks':marker_checks(root)}
    report['checks'].append(tracked_secret_names(root))
    if args.run:
        print('Menjalankan tes, lint, dan build. Build dapat menulis dist/. Tidak ada migrasi database.', flush=True)
        for item in commands(root):
            report['checks'].append(item)
            print(f'[{item["status"]}] {item["name"]}: {item["detail"]}', flush=True)
    else:
        print('Read-only preflight; tidak ada file yang diubah.')
    for item in report['checks']:
        if not args.run or not item['name'].startswith(('frontend:', 'backend:')):
            print(f'[{item["status"]}] {item["name"]}: {item["detail"]}')
    stats = {key:sum(x['status']==key for x in report['checks']) for key in ('PASS','WARN','FAIL','INFO')}
    report['summary']=stats
    print('SUMMARY', json.dumps(stats, ensure_ascii=False))
    if args.run:
        out = args.out if args.out else Path(__file__).resolve().parent / 'audit-report.json'
        out = out.expanduser().resolve()
        if out == root or root in out.parents:
            parser.error('Lokasi report harus di luar direktori proyek')
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        print('Report:', out)
    return 1 if stats['FAIL'] else 0

if __name__ == '__main__':
    sys.exit(main())
