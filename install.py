#!/usr/bin/env python3
"""CCFS Phase 5.4.2 UI-only repair. Preserves history, server, DB, .env."""
import argparse
from pathlib import Path
from datetime import datetime
import shutil
import sys

MARKER="import ContextPicker from './ContextPicker.jsx';"

def replace_once(source, old, new, title):
    if new in source:
        return source
    n=source.count(old)
    if n!=1:
        raise ValueError(f'{title}: expected one anchor, found {n}; file unchanged')
    return source.replace(old,new,1)

def main():
    p=argparse.ArgumentParser();p.add_argument('project');p.add_argument('--check',action='store_true');args=p.parse_args()
    root=Path(args.project).expanduser().resolve()
    target=root/'src/features/ai/AIAssistantUnifiedPage.jsx'
    shell=root/'src/app/AppShell.jsx'
    picker=root/'src/features/ai/ContextPicker.jsx'
    css=root/'src/features/ai/context-picker.css'
    backend=root/'backend/src/ai/retrievalRoutes.js'
    routes=root/'backend/src/ai/routes.js'
    for f in [target,shell,picker,css,backend,routes]:
        if not f.is_file(): raise ValueError(f'Required file missing: {f.relative_to(root)}. Install Phase 5.4.2 first.')
    if 'AIAssistantUnifiedPage.jsx' not in shell.read_text(encoding='utf-8-sig'):
        raise ValueError('AppShell does not reference Unified AI page; cannot safely patch')
    if "registerAiRetrievalRoutes" not in (root/'backend/src/server.js').read_text(encoding='utf-8-sig'):
        raise ValueError('Backend retrieval route not registered. Verify Phase 5.4.2 installation first.')
    source=target.read_text(encoding='utf-8-sig')
    if MARKER in source and '<ContextPicker ' in source and 'contextApproval' in source:
        print('CHECK OK: Smart Context is already connected to the Unified AI page; no changes needed.')
        return
    # Only modify known, stable anchors. Never replace the whole user-customized page.
    source=replace_once(source,"import KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';", "import KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';\nimport ContextPicker from './ContextPicker.jsx';",'import')
    source=replace_once(source,"  const [input, setInput] = useState('');", "  const [input, setInput] = useState('');\n  const [contextApproval, setContextApproval] = useState(null);",'approval state')
    source=replace_once(source,"      setInput('');\n    } catch(e)", "      setInput(''); setContextApproval(null);\n    } catch(e)",'open session reset')
    source=replace_once(source,"    setCurrent(null); setMessages([]); setInput(''); setError(''); setNotice('');", "    setCurrent(null); setMessages([]); setInput(''); setContextApproval(null); setError(''); setNotice('');",'new chat reset')
    source=replace_once(source,"      const answer = await api('/chat', { method: 'POST', body: JSON.stringify({ provider, messages: recent }) });", "      const approvedContext = contextApproval?.query === content && contextApproval.items?.length > 0\n        ? { consent: true, items: contextApproval.items } : undefined;\n      const answer = await api('/chat', { method: 'POST', body: JSON.stringify({ provider, messages: recent, ...(approvedContext ? { context: approvedContext } : {}) }) });\n      setContextApproval(null);",'approved request')
    source=replace_once(source,'        <form className="ccfs-ai-compose" onSubmit={send}>', '        <ContextPicker query={input} disabled={busy || loading} approval={contextApproval} onApprove={setContextApproval} />\n        <form className="ccfs-ai-compose" onSubmit={send}>','picker display')
    source=replace_once(source,'onChange={e => setInput(e.target.value)} disabled={busy || loading}', 'onChange={e => { setInput(e.target.value); setContextApproval(null); }} disabled={busy || loading}','approval invalidation')
    print('CHECK OK: Unified AI chat will show Smart Context controls directly above Send.')
    if args.check:return
    backup=root/'.ccfs-backups'/('phase5-4-2-ui-'+datetime.now().strftime('%Y%m%d-%H%M%S'))/target.relative_to(root)
    backup.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(target,backup)
    target.write_text(source,encoding='utf-8')
    print('INSTALLED:',target.relative_to(root));print('BACKUP:',backup)

if __name__=='__main__':
    try:main()
    except (ValueError,OSError) as e:
        print('INSTALL ERROR:',e,file=sys.stderr);sys.exit(1)
