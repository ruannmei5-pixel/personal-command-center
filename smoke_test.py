"""Phase 5.4.7C installer tests using synthetic, minimal valid component shells."""
import ast
import subprocess
import sys
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
old=(HERE.parent/'ccfs-ai-focus-repair-547'/'smoke_test.py').read_text(encoding='utf-8')
for statement in ast.parse(old).body:
    if isinstance(statement, ast.Assign) and any(isinstance(t,ast.Name) and t.id=='AI' for t in statement.targets):
        AI=ast.literal_eval(statement.value);break

base_app='''const data = useWorkspaceData();
const tasks = data.tasks.items;
const setTasks = data.tasks.setItems;
switch (route.id) {case "AI Assistant":return <AIAssistantPage />;}'''

def run(root,flag='--check'):
    return subprocess.run([sys.executable,str(HERE/'install.py'),str(root),flag] if flag else [sys.executable,str(HERE/'install.py'),str(root)],capture_output=True,text=True)

def setup(root,ai,app=base_app):
    p=root/'src/features/ai/AIAssistantUnifiedPage.jsx';p.parent.mkdir(parents=True)
    p.write_text(ai,encoding='utf-8')
    q=root/'src/app/AppShell.jsx';q.parent.mkdir(parents=True);q.write_text(app,encoding='utf-8')
    (root/'package.json').write_text('{}')
    return p,q

for label,variant in [('marker present',AI),('marker missing but import functional',AI.replace('CCFS_PHASE_5_4_6','marker not present')),('older unified page',AI.replace('CCFS_PHASE_5_4_6','').replace("import TaskImportReviewPanel from './components/TaskImportReviewPanel.jsx';",'').replace('        <TaskImportReviewPanel />\n','').replace('({ tasks = [], setTasks, dataReady = false })','()'))]:
    if 'TaskImportReviewPanel' in variant:
        variant=variant.replace('<TaskImportReviewPanel />','<TaskImportReviewPanel /><button>Tinjau sebagai tugas</button>')
    with tempfile.TemporaryDirectory() as td:
        root=Path(td);ai,app=setup(root,variant)
        original=(ai.read_bytes(),app.read_bytes())
        ck=run(root);assert ck.returncode==0,(label,ck.stderr)
        assert (ai.read_bytes(),app.read_bytes())==original,'dry-run modified files'
        ok=run(root,'');assert ok.returncode==0,(label,ok.stderr)
        assert 'ccfs-ai-focus-toolbar' in ai.read_text(),label
        assert '<TaskInsightsPanel tasks={tasks}' in ai.read_text(),label
        assert 'tasks={tasks}' in app.read_text(),label
        again=run(root,'');assert again.returncode==0 and 'Already installed' in again.stdout,(label,again.stderr)
        print('PASS',label)

with tempfile.TemporaryDirectory() as td:
    root=Path(td)
    ai,app=setup(root,AI.replace('<TaskImportReviewPanel />','<TaskImportReviewPanel />'))
    bad=run(root)
    assert bad.returncode!=0 and 'Partial Task Import' in bad.stderr
    print('PASS partial task import safely blocked')
with tempfile.TemporaryDirectory() as td:
    root=Path(td);ai,app=setup(root,AI,base_app.replace('<AIAssistantPage />','<AIAssistantPage tasks={foreign} />'))
    before=ai.read_bytes(),app.read_bytes()
    bad=run(root);assert bad.returncode!=0 and (ai.read_bytes(),app.read_bytes())==before
    print('PASS unknown data source safely blocked')
print('ALL PASS')
