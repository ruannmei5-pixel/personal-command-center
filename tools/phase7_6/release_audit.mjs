#!/usr/bin/env node
// CCFS Phase 7.6 — non-destructive local release audit. NEVER reads secret values.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join, relative, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = resolve(process.argv[2] ?? '.');
const checks = [];
const check = (id, ok, severity, detail) => checks.push({ id, status: ok ? 'PASS' : severity, detail });
const file = p => join(root, ...p.split('/'));
const exists = p => existsSync(file(p));
const read = p => exists(p) ? readFileSync(file(p),'utf8') : '';
const includes = (p, token) => read(p).includes(token);
const isProject = exists('package.json') && exists('backend/package.json');
check('project_layout', isProject, 'FAIL', 'Both root and backend package.json are required');
if (!isProject) { console.error('BLOCKED: not a CCFS project'); process.exit(2); }
check('api_csrf', includes('backend/src/server.js', "app.use('/api/sync',csrfGuard)"), 'FAIL', 'Check origin and X-CCFS-Client protection');
check('session_cookie', includes('backend/src/server.js', 'httpOnly:true') && includes('backend/src/server.js', "sameSite:'strict'"), 'FAIL', 'Secure authentication cookie attributes');
check('api_security_headers', includes('backend/src/server.js','applyApiSecurityHeaders(res)') && exists('backend/src/securityHeaders.mjs'), 'FAIL', 'Security header middleware');
check('db_user_scope', includes('backend/src/server.js','user_id=$1') && exists('backend/src/db.js'), 'FAIL', 'User-scoped records and database helper (static check only)');
check('retrieval_approval', includes('backend/src/ai/routes.js', 'approveContext') && exists('backend/src/ai/retrieval.mjs'), 'FAIL', 'Explicit AI context approval');
check('ai_unified_route', includes('src/app/AppShell.jsx','AIAssistantUnifiedPage.jsx'), 'FAIL', 'AI Assistant route must point at unified component');
check('monitor_agent', exists('agent/monitor-agent.mjs') && exists('src/features/engineering/monitor/NetworkMonitorPage.jsx'), 'FAIL', 'Local monitor agent & UI');
check('phase7_2', includes('src/features/automation/AutomationCenterPage.jsx','WorkflowQueuePanel') && exists('src/features/automation/workflowQueue.mjs'), 'WARN', 'Workflow Queue integration');
check('phase7_3', includes('src/features/engineering/monitor/NetworkMonitorPage.jsx','NetworkInsightsPanel') && exists('src/features/engineering/monitor/NetworkInsightsPanel.jsx'), 'WARN', 'Historical Network Insights integration');
check('phase7_3_1', exists('checks/phase7_3_1/cyberNetwork.spec.mjs'), 'WARN', 'Network Operations Console tests');
check('phase7_4', includes('src/features/analytics/AnalyticsPage.jsx','IntelligentInsightsPanel') && exists('src/features/analytics/intelligentInsights.mjs'), 'WARN', 'Intelligent Analytics integration');
check('phase7_5', exists('src/features/ai/knowledgeQuery.mjs') && exists('checks/phase7_5/knowledgeSearch.spec.mjs'), 'WARN', 'Knowledge Search integration');
check('backup_ignore', includes('.gitignore', '.ccfs-backups/') && includes('.gitignore','.ccfs-audit/'), 'FAIL', 'Ignore internal backup and audit folders');
check('env_ignore', includes('.gitignore', '.env'), 'FAIL', 'Ignore local environment files');
const suspicious = /(^|\/)(?:\.env(?:\.|$)|[^/]*\.env\.bak(?:$|\.)|[^/]*\.pem$|[^/]*\.key$|id_rsa$|id_ed25519$)/i;
let gitStatus = 'not_git';
try {
  const raw = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding:'utf8',timeout:5000,stdio:['ignore','pipe','ignore'] });
  const tracked = raw.split('\0').filter(Boolean).map(x=>x.split(sep).join('/'));
  const found = tracked.filter(x=>suspicious.test(x) && !/\.env\.example$/.test(x));
  check('tracked_secrets', found.length===0, 'FAIL', found.length ? `Sensitive filenames tracked by git: ${found.join(', ')}` : 'No obvious secret filenames tracked by Git');
  gitStatus='checked';
} catch { check('tracked_secrets', false, 'WARN', 'Git tracked-file scan unavailable. Run git ls-files manually.'); }
const summary = {PASS:0,WARN:0,FAIL:0};
for(const c of checks) summary[c.status]++;
const report = {name:'CCFS Phase 7.6 release audit', version:1, checkedAt:new Date().toISOString(), root, gitStatus, summary, checks, limits:[
  'Static checks are not proof of authorization, request safety or production readiness.',
  'Run npm test, npm run lint, npm run build, backend tests and manual browser tests separately.',
  'DB integration tests require configured, isolated PostgreSQL and must be run deliberately.',
  'This tool does not read, upload, or print secret file contents.'
]};
for(const c of checks) console.log(`${c.status.padEnd(4)} ${c.id}: ${c.detail}`);
console.log(`SUMMARY PASS ${summary.PASS} / WARN ${summary.WARN} / FAIL ${summary.FAIL}`);
const dir=file('.ccfs-audit'); mkdirSync(dir,{recursive:true});
writeFileSync(join(dir,'phase7_6_report.json'),JSON.stringify(report,null,2)+'\n');
console.log('Report: '+relative(process.cwd(),join(dir,'phase7_6_report.json')));
process.exitCode=summary.FAIL ? 2 : summary.WARN ? 1 : 0;
