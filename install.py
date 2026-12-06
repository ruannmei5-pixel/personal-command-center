#!/usr/bin/env python3
"""CCFS AI Focus + Task Insights repair. Guarded additive patch, no backend or data changes."""
from pathlib import Path
from datetime import datetime
import argparse
import shutil
import sys
import re

ROOT = Path(__file__).resolve().parent
PAYLOAD = ROOT / 'payload'
AI = Path('src/features/ai/AIAssistantUnifiedPage.jsx')
TAG = 'CCFS_AI_FOCUS_LAYOUT_V1'
APP = Path('src/app/AppShell.jsx')


def replace_one(source, old, new, label):
    count = source.count(old)
    if count != 1:
        raise ValueError(f'{label}: expected one matching anchor; found {count}. Local code differs; installation blocked.')
    return source.replace(old, new, 1)


def patch_ai(source):
    windows_crlf = '\r\n' in source
    source = source.replace('\r\n', '\n')
    if TAG in source:
        # All the visible markers must exist before claiming idempotence.
        anchors = ['ccfs-ai-focus-toolbar', 'ccfs-ai-context-fold', 'ccfs-ai-knowledge-fold',
                   'ccfs-ai-focus-grid', '<TaskInsightsPanel tasks={tasks}', 'showHistory', 'showProvider', 'showInsights']
        if not all(x in source for x in anchors):
            raise ValueError('Partial focus layout detected; refusing to modify incomplete installation.')
        return source.replace('\n', '\r\n') if windows_crlf else source
    # Do not use a comment marker as proof of Task Import. It can be absent in
    # a working local copy and is unrelated to read-only Task Insights.
    if '<TaskInsightsPanel ' in source or "import TaskInsightsPanel from" in source:
        raise ValueError('An earlier Task Insights integration is already present. Do not duplicate it; inspect the local AI page first.')
    required = ['TaskPlanningPanel', 'ContextPicker', 'ContextReviewPanel',
                'KnowledgeAccessPanel', 'ContextSourceReceipt', '<AiMessageRenderer',
                'export default function AIAssistantUnifiedPage']
    missing = [x for x in required if x not in source]
    if missing:
        raise ValueError('Required active-page structure differs: ' + ', '.join(missing))

    # Accept the original Unified signature and the later 5.4.6 signature.
    # Preserve any existing task-import wiring, rather than rewriting it.
    signature = re.compile(r'export\s+default\s+function\s+AIAssistantUnifiedPage\s*\(([^)]*)\)\s*\{')
    signature_matches = list(signature.finditer(source))
    if len(signature_matches) != 1:
        raise ValueError('AI Assistant function signature not uniquely found.')
    existing_props = signature_matches[0].group(1).strip()
    compact_props = re.sub(r'\s+', '', existing_props)
    allowed_props = {
        '',
        '{tasks=[],setTasks,dataReady=false}',
        '{tasks=[],dataReady=false,setTasks}',
    }
    if compact_props not in allowed_props:
        raise ValueError('AI Assistant receives unknown props; refusing to replace its signature.')
    if not compact_props:
        source = source[:signature_matches[0].start(1)] + '{ tasks = [], setTasks, dataReady = false }' + source[signature_matches[0].end(1):]

    # If Task Import is present, verify the major anchors survive untouched.
    if 'TaskImportReviewPanel' in source:
        import_required = ["import TaskImportReviewPanel", '<TaskImportReviewPanel', 'Tinjau sebagai tugas']
        absent = [x for x in import_required if x not in source]
        if absent:
            raise ValueError('Partial Task Import detected (' + ', '.join(absent) + '). Repair 5.4.6 before applying UI layout.')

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
    return source.replace('\n', '\r\n') if windows_crlf else source



def patch_app(source):
    """Preserve existing 5.4.6 bindings; support whitespace/line breaks in JSX."""
    required_bindings = ['const tasks = data.tasks.items;',
                         'const setTasks = data.tasks.setItems;',
                         'const data = useWorkspaceData();']
    missing = [item for item in required_bindings if item not in source]
    if missing:
        raise ValueError('AppShell missing live Tasks adapter: ' + ', '.join(missing))
    pattern = re.compile(
        r"(case\s+[\"']AI Assistant[\"']\s*:\s*return\s*)<AIAssistantPage\b([^<>]*?)/>",
        flags=re.DOTALL
    )
    found = list(pattern.finditer(source))
    if len(found) != 1:
        raise ValueError('AppShell AI Assistant route is not uniquely recognized (' + str(len(found)) + '). No files modified.')
    match = found[0]
    attrs = match.group(2)
    allowed = {
        'tasks': 'tasks',
        'setTasks': 'setTasks',
        'dataReady': 'data.status === "ready"',
    }
    normalized = lambda value: re.sub(r'\s+', '', value).replace("'", '"')
    additions = []
    for name, expected in allowed.items():
        hits = re.findall(r'(?<![\w-])' + name + r'\s*=\s*\{([^{}]*)\}', attrs)
        if len(hits) > 1:
            raise ValueError(f'Duplicate AppShell {name} prop; installation blocked.')
        if len(hits) == 1:
            value = normalized(hits[0]); want = normalized(expected)
            if name == 'dataReady':
                ok = value in {want, normalized('data.tasks.status === "ready"')}
            else:
                ok = value == want
            if not ok:
                raise ValueError(f'AppShell {name} expression differs; preserving it by blocking installation.')
        else:
            additions.append(f'{name}={{{expected}}}')
    if not additions:
        return source
    newattrs = attrs.rstrip() + ' ' + ' '.join(additions) + ' '
    replacement = match.group(1) + '<AIAssistantPage' + newattrs + '/>'
    return source[:match.start()] + replacement + source[match.end():]

def build_plan(project):
    if not (project / 'package.json').is_file() or not (project / AI).is_file() or not (project / APP).is_file():
        raise ValueError('Select the CCFS project root (folder containing package.json and src/app/AppShell.jsx).')
    if (project / APP).is_symlink() or (project / AI).is_symlink():
        raise ValueError('Refusing to patch symlinked AppShell or AI page.')
    # If the user copied install.py alone into project root, do not silently
    # install half the feature and leave unresolved imports in the page.
    required_payload = [
        'src/features/ai/taskInsights.mjs',
        'src/features/ai/task-insights.css',
        'src/features/ai/ai-focus-layout.css',
        'src/features/ai/components/TaskInsightsPanel.jsx',
        'checks/ai.task-insights.spec.mjs',
    ]
    missing_files = [p for p in required_payload if not (PAYLOAD / p).is_file()]
    if missing_files:
        raise ValueError('Installer payload incomplete. Extract the entire ZIP, including payload/: ' + ', '.join(missing_files))
    app_source = (project / APP).read_bytes().decode('utf-8')
    current = (project / AI).read_bytes().decode('utf-8')
    patched = patch_ai(current)
    app_patched = patch_app(app_source)
    results = {AI: patched.encode('utf-8'), APP: app_patched.encode('utf-8')}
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
