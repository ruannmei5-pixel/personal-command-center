import pathlib, tempfile, subprocess, sys, shutil
BUNDLE=pathlib.Path(__file__).resolve().parent
AI='''// CCFS_PHASE_5_4_6
import TaskPlanningPanel from './components/TaskPlanningPanel.jsx';
import TaskImportReviewPanel from './components/TaskImportReviewPanel.jsx';
import KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';
import ContextPicker from './ContextPicker.jsx';
import { ContextReviewPanel, ContextSourceReceipt } from './components/ContextReviewPanel.jsx';
import AiMessageRenderer from './components/AiMessageRenderer.jsx';
import { ShieldCheck, History, Server } from 'lucide-react';
export default function AIAssistantUnifiedPage({ tasks = [], setTasks, dataReady = false }) {
  const [loading, setLoading] = useState(true);
  const selected = providers.find(p => p.id === provider);
  return <main className="page-content ccfs-ai-page ccfs-ai-history-page">
    <section className="panel ccfs-knowledge-unified" aria-label="AI Knowledge Access settings">
      <KnowledgeAccessPanel />
    </section>
    <div className="ccfs-ai-history-layout">
      <aside className="panel ccfs-ai-sessions" aria-label="Saved conversations">
      </aside>
      <section className="panel ccfs-ai-main" aria-label="AI conversation">
        <AiMessageRenderer content={message.content}/><ContextSourceReceipt sources={contextReceipts[i]}/>
        <ContextPicker query={input} disabled={busy || loading} approval={contextApproval} onApprove={setContextApproval} />
        <ContextReviewPanel approval={contextApproval} query={input} onChange={setContextApproval} provider={provider} />
        <TaskPlanningPanel disabled={busy || loading} currentPrompt={input} hasApprovedContext={Boolean(contextApproval?.items?.length)} onUsePrompt={prompt => { setInput(prompt); setContextApproval(null); }} />
        <TaskImportReviewPanel />
      </section>
      <aside className="panel ccfs-ai-side">
      </aside>
    </div>
  </main>;
}
'''
with tempfile.TemporaryDirectory() as tmp:
 root=pathlib.Path(tmp)
 p=root/'src/features/ai/AIAssistantUnifiedPage.jsx';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(AI)
 a=root/'src/app/AppShell.jsx';a.parent.mkdir(parents=True,exist_ok=True);a.write_text('return <AIAssistantPage tasks={tasks} setTasks={setTasks} dataReady={data.status === "ready"} />; // CCFS_PHASE_5_4_6')
 (root/'package.json').write_text('{}')
 def run(*opts):return subprocess.run([sys.executable,str(BUNDLE/'install.py'),str(root),*opts],capture_output=True,text=True)
 original=p.read_bytes()
 dry=run('--check');assert dry.returncode==0,dry.stderr
 assert p.read_bytes()==original,'Dry run changed project'
 first=run();assert first.returncode==0,first.stderr
 modified=p.read_text();assert 'ccfs-ai-focus-toolbar' in modified and 'TaskInsightsPanel' in modified
 assert 'TaskImportReviewPanel' in modified and 'ContextSourceReceipt' in modified
 assert (root/'src/features/ai/taskInsights.mjs').exists()
 again=run();assert again.returncode==0,again.stderr
 assert 'Already installed' in again.stdout,again.stdout
 assert p.read_text()==modified
 # Fail closed: changed existing source component
 (root/'src/features/ai/taskInsights.mjs').write_text('// custom')
 blocked=run('--check');assert blocked.returncode!=0,blocked.stdout
 assert p.read_text()==modified
 print('PASS: dry run, first install, idempotence, old features retained, conflict refused')
with tempfile.TemporaryDirectory() as tmp:
 root=pathlib.Path(tmp);p=root/'src/features/ai/AIAssistantUnifiedPage.jsx';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(AI.replace('CCFS_PHASE_5_4_6','NO_PHASE_5_4_6'))
 a=root/'src/app/AppShell.jsx';a.parent.mkdir(parents=True,exist_ok=True);a.write_text('return <AIAssistantPage tasks={tasks} setTasks={setTasks} dataReady={data.status === "ready"} />;')
 (root/'package.json').write_text('{}')
 r=subprocess.run([sys.executable,str(BUNDLE/'install.py'),str(root),'--check'],capture_output=True,text=True)
 assert r.returncode!=0
 assert p.read_text().startswith('// NO_PHASE_5_4_6')
 print('PASS: missing dependency refused without edits')
