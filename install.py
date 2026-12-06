#!/usr/bin/env python3
"""CCFS AI Focus + Task Insights repair. Guarded additive patch, no backend or data changes."""
from pathlib import Path
from datetime import datetime
import argparse
import shutil
import sys

ROOT = Path(__file__).resolve().parent
PAYLOAD = ROOT / 'payload'
AI = Path('src/features/ai/AIAssistantUnifiedPage.jsx')
TAG = 'CCFS_AI_FOCUS_LAYOUT_V1'


def replace_one(source, old, new, label):
    count = source.count(old)
    if count != 1:
        raise ValueError(f'{label}: expected one matching anchor; found {count}. Local code differs; installation blocked.')
    return source.replace(old, new, 1)


def patch_ai(source):
    if TAG in source:
        # All the visible markers must exist before claiming idempotence.
        anchors = ['ccfs-ai-focus-toolbar', 'ccfs-ai-context-fold', 'ccfs-ai-knowledge-fold',
                   'ccfs-ai-focus-grid', '<TaskInsightsPanel tasks={tasks}', 'showHistory', 'showProvider', 'showInsights']
        if not all(x in source for x in anchors):
            raise ValueError('Partial focus layout detected; refusing to modify incomplete installation.')
        return source
    if 'CCFS_PHASE_5_4_6' not in source:
        raise ValueError('Phase 5.4.6 Task Import marker missing. Do not risk losing the previous phase.')
    if '<TaskInsightsPanel ' in source or "import TaskInsightsPanel from" in source:
        raise ValueError('An earlier Task Insights integration is already present. Do not duplicate it; inspect the local AI page first.')
    required = ['TaskImportReviewPanel', 'TaskPlanningPanel', 'ContextPicker', 'ContextReviewPanel',
                'KnowledgeAccessPanel', 'ContextSourceReceipt', '<AiMessageRenderer',
                'export default function AIAssistantUnifiedPage({ tasks = [], setTasks, dataReady = false }) {']
    missing = [x for x in required if x not in source]
    if missing:
        raise ValueError('Required active-page structure differs: ' + ', '.join(missing))

    source = replace_one(source,
        "import TaskPlanningPanel from './components/TaskPlanningPanel.jsx';",
        "import TaskPlanningPanel from './components/TaskPlanningPanel.jsx';\nimport TaskInsightsPanel from './components/TaskInsightsPanel.jsx';\nimport { Activity } from 'lucide-react';\nimport './ai-focus-layout.css';",
        'AI import')
    source = replace_one(source,
        '  const [loading, setLoading] = useState(true);',
        '  const [loading, setLoading] = useState(true);\n  // '+TAG+' — optional panels remain mounted unless the sidebar is hidden.\n  const [showHistory, setShowHistory] = useState(false);\n  const [showProvider, setShowProvider] = useState(false);\n  const [showInsights, setShowInsights] = useState(false);',
        'AI states')
    source = replace_one(source,
        '<main className="page-content ccfs-ai-page ccfs-ai-history-page">',
        '<main className="page-content ccfs-ai-page ccfs-ai-history-page ccfs-ai-focus-page">',
        'AI main container')
    original_knowledge = '''    <section className="panel ccfs-knowledge-unified" aria-label="AI Knowledge Access settings">
      <KnowledgeAccessPanel />
    </section>'''
    knowledge = '''    <details className="ccfs-ai-knowledge-fold">
      <summary><ShieldCheck size={16}/> Knowledge Access <span className="ccfs-ai-fold-hint">Izin sumber data · klik untuk membuka pengaturan</span></summary>
      <section className="panel ccfs-knowledge-unified" aria-label="AI Knowledge Access settings">
        <KnowledgeAccessPanel />
      </section>
    </details>'''
    source = replace_one(source, original_knowledge, knowledge, 'Knowledge Access wrapper')

    toolbar = '''    <div className="ccfs-ai-focus-toolbar" role="group" aria-label="Tampilkan atau sembunyikan panel">
      <button type="button" aria-pressed={showHistory} onClick={() => setShowHistory(v => !v)}><History size={16}/><span className="ccfs-ai-focus-label">Chat History</span></button>
      <button type="button" aria-pressed={showProvider} onClick={() => setShowProvider(v => !v)}><Server size={16}/><span className="ccfs-ai-focus-label">AI Provider</span></button>
      <button type="button" aria-pressed={showInsights} onClick={() => setShowInsights(v => !v)}><Activity size={16}/><span className="ccfs-ai-focus-label">Task Insights</span></button>
    </div>
    <div className={`ccfs-ai-history-layout ccfs-ai-focus-grid ${showHistory ? 'show-history' : ''} ${showProvider ? 'show-provider' : ''}`}>
'''
    source = replace_one(source,
        '    <div className="ccfs-ai-history-layout">\n', toolbar, 'AI grid layout')
    source = replace_one(source,
        '      <aside className="panel ccfs-ai-sessions" aria-label="Saved conversations">',
        '      {showHistory && <aside className="panel ccfs-ai-sessions" aria-label="Saved conversations">', 'History opening')
    source = replace_one(source,
        '      </aside>\n      <section className="panel ccfs-ai-main" aria-label="AI conversation">',
        '      </aside>}\n      <section className="panel ccfs-ai-main" aria-label="AI conversation">', 'History closing')
    source = replace_one(source,
        '      <aside className="panel ccfs-ai-side">',
        '      {showProvider && <aside className="panel ccfs-ai-side">', 'Provider opening')
    source = replace_one(source,
        '      </aside>\n    </div>\n  </main>;',
        '      </aside>}\n    </div>\n  </main>;', 'Provider closing')
    picker = '''        <ContextPicker query={input} disabled={busy || loading} approval={contextApproval} onApprove={setContextApproval} />'''
    newpicker = '''        <details className="ccfs-ai-context-fold">
          <summary><ShieldCheck size={16}/> Smart Context <span className="ccfs-ai-fold-hint">Cari sumber relevan (opsional) · klik untuk membuka</span></summary>
          <ContextPicker query={input} disabled={busy || loading} approval={contextApproval} onApprove={setContextApproval} />
        </details>'''
    source = replace_one(source, picker, newpicker, 'Smart Context folding')
    # The review stays outside the closed picker so approved source previews are not hidden.
    review_line = '''        <ContextReviewPanel approval={contextApproval} query={input} onChange={setContextApproval} provider={provider} />'''
    insert = '''        {showInsights && <div className="ccfs-ai-insights-wrap">
          <TaskInsightsPanel tasks={tasks} ready={dataReady} disabled={busy || loading} currentPrompt={input} hasApprovedContext={Boolean(contextApproval?.items?.length)} onUsePrompt={prompt => { setInput(prompt); setContextApproval(null); }} />
        </div>}
'''
    source = replace_one(source, review_line, insert+review_line, 'Task Insights mounting')
    return source


def build_plan(project):
    if not (project / 'package.json').is_file() or not (project / AI).is_file() or not (project / 'src/app/AppShell.jsx').is_file():
        raise ValueError('Select the CCFS project root (folder containing package.json and src/app/AppShell.jsx).')
    app = (project / 'src/app/AppShell.jsx').read_text(encoding='utf-8')
    if 'tasks={tasks} setTasks={setTasks} dataReady={data.status === "ready"}' not in app:
        raise ValueError('Phase 5.4.6 AppShell task props not found; refusing to mount Task Insights without a live Tasks collection.')
    current = (project / AI).read_text(encoding='utf-8')
    patched = patch_ai(current)
    results = {AI: patched.encode('utf-8')}
    for path in PAYLOAD.rglob('*'):
        if not path.is_file():
            continue
        rel = path.relative_to(PAYLOAD)
        data = path.read_bytes()
        target = project / rel
        if target.is_symlink():
            raise ValueError(f'Refusing symlink: {rel}')
        if target.exists() and target.read_bytes() != data:
            raise ValueError(f'Existing source differs, refusing to overwrite: {rel}')
        results[rel] = data
    return results


def main():
    parser = argparse.ArgumentParser(description='CCFS UI cleanup + Task Insights compatibility repair')
    parser.add_argument('project', type=Path)
    parser.add_argument('--check', action='store_true', help='Inspect only; never modify files')
    args = parser.parse_args()
    project = args.project.expanduser().resolve()
    desired = build_plan(project)
    changes = {rel:data for rel,data in desired.items() if not (project/rel).exists() or (project/rel).read_bytes()!=data}
    print('PRECHECK PASS')
    for rel in desired:
        print(f'{"CHANGE" if rel in changes else "UNCHANGED"} {rel}')
    if args.check:
        print('CHECK OK - no files modified')
        return
    if not changes:
        print('Already installed, nothing to change.')
        return
    backup = project / '.ccfs-backups' / ('ai-focus-547-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    originals = {}
    written = []
    try:
        for rel in changes:
            target = project / rel
            if target.exists():
                originals[rel] = target.read_bytes()
                destination = backup / rel
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(target, destination)
        for rel, data in changes.items():
            target = project/rel
            target.parent.mkdir(parents=True, exist_ok=True)
            temp = target.with_name(target.name + '.ccfs-focus-tmp')
            if temp.exists():
                raise ValueError('Temp file already exists: '+str(temp))
            try:
                temp.write_bytes(data)
                temp.replace(target)
            finally:
                temp.unlink(missing_ok=True)
            written.append(rel)
    except Exception:
        for rel in reversed(written):
            target = project / rel
            if rel in originals:
                target.write_bytes(originals[rel])
            else:
                target.unlink(missing_ok=True)
        raise
    print('INSTALL OK. Modified files:',len(changes))
    print('Backup (code only):',backup)
    print('Next: node --test checks/ai.task-insights.spec.mjs; npm run build; npm run lint')

if __name__ == '__main__':
    try: main()
    except (OSError, ValueError, UnicodeError) as exc:
        print('INSTALL BLOCKED:', exc, file=sys.stderr)
        sys.exit(1)
