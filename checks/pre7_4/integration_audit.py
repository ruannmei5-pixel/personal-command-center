#!/usr/bin/env python3
"""Read-only CCFS integration audit; no secrets, database access, or network use."""
import argparse,json,sys
from pathlib import Path
CHECKS=[
('Phase 7.2 renderer','src/features/automation/AutomationCenterPage.jsx', ['WorkflowQueuePanel','<WorkflowQueuePanel']),
('Phase 7.2 panel','src/features/automation/WorkflowQueuePanel.jsx',['export default function WorkflowQueuePanel']),
('Phase 7.2 pure model','src/features/automation/workflowQueue.mjs',['commitReview','validateReview']),
('Phase 7.3 renderer','src/features/engineering/monitor/NetworkMonitorPage.jsx',['NetworkInsightsPanel','<NetworkInsightsPanel']),
('Phase 7.3 panel','src/features/engineering/monitor/NetworkInsightsPanel.jsx',['Historical Network Insights']),
('Phase 7.3 pure model','src/features/engineering/monitor/networkInsights.mjs',['summarizeDevice','generateReviewPrompt']),
('AI active route','src/app/AppShell.jsx',['AIAssistantUnifiedPage.jsx']),
('AI context review','src/features/ai/AIAssistantUnifiedPage.jsx',['ContextPicker','contextApproval']),
('AI backend consent','backend/src/ai/routes.js',['approveContext','validated.data.context']),
('Monitor live agent','src/features/engineering/monitor/NetworkMonitorPage.jsx',["'/api/monitor'",'addObservation']),
('Frontend manifest','package.json',['"command-center"']),
('Backend manifest','backend/package.json',['"ccfs-sync-backend"']),
]

def audit(root):
    results=[]
    for label,path,tokens in CHECKS:
        f=root/path
        if not f.is_file():results.append({'check':label,'status':'FAIL','detail':'file missing: '+path});continue
        try:content=f.read_text(encoding='utf-8-sig')
        except UnicodeError:results.append({'check':label,'status':'FAIL','detail':'non-utf8 file: '+path});continue
        missing=[t for t in tokens if t not in content]
        results.append({'check':label,'status':'PASS' if not missing else 'FAIL','detail':path if not missing else 'missing expected integration markers: '+', '.join(missing)})
    old=root/'src/features/ai/AIAssistantPage.jsx'
    if old.is_file() and 'CCFS_PHASE_7_1_CONTEXT' in old.read_text(encoding='utf-8-sig'):
        results.append({'check':'Phase 7.1 legacy patch','status':'INFO','detail':'Patch exists in legacy AI component; active AI is AIAssistantUnifiedPage.jsx, which already has ContextPicker.'})
    results.append({'check':'Runtime verification','status':'NOT_RUN','detail':'Run npm run build, npm run lint, npm test and backend tests in local environment.'})
    return results
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--project',default='.')
    args=p.parse_args();results=audit(Path(args.project).resolve())
    for r in results:print(f"{r['status']:8} {r['check']}: {r['detail']}")
    print('SUMMARY:',json.dumps({s:sum(r['status']==s for r in results) for s in ('PASS','FAIL','INFO','NOT_RUN')}))
    sys.exit(1 if any(r['status']=='FAIL' for r in results) else 0)
