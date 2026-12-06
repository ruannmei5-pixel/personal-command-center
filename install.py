#!/usr/bin/env python3
"""Move an already-installed CCFS KnowledgeAccessPanel to a visible full-width region.
Safe to rerun. Does not edit backend or persistence.
"""
import argparse
from pathlib import Path
from datetime import datetime
import shutil
import re

p=argparse.ArgumentParser()
p.add_argument('project')
p.add_argument('--check',action='store_true')
a=p.parse_args()
root=Path(a.project).resolve()
jsx=root/'src/features/ai/AIAssistantPage.jsx'
css=root/'src/features/ai/knowledge-access.css'
comp=root/'src/features/ai/KnowledgeAccessPanel.jsx'
if not (jsx.is_file() and css.is_file() and comp.is_file()):
    raise SystemExit('ERROR: Phase 5.4.1 files missing. Install Phase 5.4.1 first.')
source=jsx.read_text(encoding='utf-8-sig')
if 'className="panel ccfs-knowledge-visible"' in source:
    print('CHECK OK: Knowledge Access is already in the visible full-width panel.' if a.check else 'Already installed; no changes.')
    raise SystemExit(0)
if "import KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';" not in source:
    raise SystemExit('ERROR: KnowledgeAccessPanel import not found; cannot safely patch.')
if source.count('<KnowledgeAccessPanel />') != 1:
    raise SystemExit('ERROR: expected exactly one KnowledgeAccessPanel usage; found '+str(source.count('<KnowledgeAccessPanel />')))
marker='      <div className="ccfs-ai-layout">'
# Phase 5.3 can have a distinct layout; match JSX markup with any indentation.
match=re.search(r'(?m)^(\s*)<div className="(ccfs-ai-history-layout|ccfs-ai-layout)"\s*>',source)
if not match:
    raise SystemExit('ERROR: AI chat layout not found; no changes made.')
# make the panel the first visible section after the page header
updated=source.replace('<KnowledgeAccessPanel />','',1)
match=re.search(r'(?m)^(\s*)<div className="(ccfs-ai-history-layout|ccfs-ai-layout)"\s*>',updated)
updated=updated[:match.start()] + match.group(1) + '<section className="panel ccfs-knowledge-visible" aria-label="AI Knowledge Access">\n' + match.group(1) + '  <KnowledgeAccessPanel />\n' + match.group(1) + '</section>\n' + updated[match.start():]
# React root is existing main page; insertion before layout is safe
css_append='''\n/* Phase 5.4.1 visibility fix: always show knowledge permissions above chat. */\n.ccfs-ai-page .ccfs-knowledge-visible {\n  width:100%;box-sizing:border-box;margin:0 0 18px;padding:18px 22px;\n  min-width:0;overflow:visible;\n}\n.ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-panel {\n  border-top:0;margin-top:0;padding-top:0;\n}\n.ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-choice {\n  min-height:54px;\n}\n@media (min-width:1000px) {\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-panel {\n    grid-template-columns:repeat(2,minmax(0,1fr));\n  }\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-heading,\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-desc,\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-actions,\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-status,\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-error,\n  .ccfs-ai-page .ccfs-knowledge-visible .ccfs-knowledge-success {grid-column:1/-1;}\n}\n@media (max-width:650px){\n  .ccfs-ai-page .ccfs-knowledge-visible{padding:14px;}\n}\n'''
csstext=css.read_text(encoding='utf-8-sig')
if '/* Phase 5.4.1 visibility fix:' not in csstext:
    csstext+=css_append
if a.check:
    print('CHECK OK: Phase 5.4.1 exists, exactly one component, layout anchor found; no files modified.')
else:
    backup=root/'.ccfs-backups'/('knowledge-visibility-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
    changed=False
    for file,text in [(jsx,updated),(css,csstext)]:
        if file.read_text(encoding='utf-8-sig') != text:
            dest=backup/file.relative_to(root);dest.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(file,dest)
            file.write_text(text,encoding='utf-8')
            print('UPDATED:',file.relative_to(root));changed=True
    print('Installation complete.' if changed else 'Already installed; no changes.')
    if changed:print('Backup:',backup)
