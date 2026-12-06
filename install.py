#!/usr/bin/env python3
"""CCFS Phase 5.4.1 installer: additive permission settings, opt-in default-off."""
import argparse
from pathlib import Path
import shutil
from datetime import datetime

parser=argparse.ArgumentParser()
parser.add_argument('project',help='Root of CCFS project')
parser.add_argument('--check',action='store_true',help='Only validate installation targets')
a=parser.parse_args()
root=Path(a.project).expanduser().resolve()
payload=Path(__file__).parent/'payload'

changes={
 'backend/src/server.js':[
  ("import { registerAiRoutes } from './ai/routes.js';", "import { registerAiRoutes } from './ai/routes.js';\nimport { registerAiPermissionRoutes } from './ai/permissionRoutes.js';"),
  ('registerAiRoutes(app, auth, asyncRoute);', 'registerAiRoutes(app, auth, asyncRoute);\nregisterAiPermissionRoutes(app, auth, asyncRoute, db);')
 ],
 'src/features/ai/AIAssistantPage.jsx':[
  ("import './ai-assistant.css';", "import './ai-assistant.css';\nimport KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';"),
  ('<aside className="panel ccfs-ai-side">','<aside className="panel ccfs-ai-side">\n        <KnowledgeAccessPanel />')
 ]
}
# We only insert when safe. If installed earlier, treat as no-op.
issues=[];planned={}
for name, edits in changes.items():
 p=root/name
 if not p.is_file(): issues.append(f'Missing required file: {name}');continue
 content=p.read_text(encoding='utf-8-sig')
 for anchor,replacement in edits:
  if replacement in content:continue
  if content.count(anchor)!=1:
   issues.append(f'Expected exactly one anchor {anchor!r} in {name}');continue
  content=content.replace(anchor,replacement,1)
 planned[name]=content
for rel in ['backend/src/ai/permissionPolicy.mjs','backend/src/ai/permissionRoutes.js','backend/migrations/003_ai_knowledge_permissions.sql','backend/checks/ai.permissions.spec.mjs','src/features/ai/KnowledgeAccessPanel.jsx','src/features/ai/knowledge-access.css']:
 p=root/rel
 if p.exists() and p.read_bytes() != (payload/rel).read_bytes():
  issues.append(f'File exists with different content: {rel} (review manually; will not overwrite)')
if issues:
 for msg in issues:print('ERROR:',msg)
 raise SystemExit(1)
print('CHECK OK: required anchors found; new files will not overwrite existing different files.')
if a.check:raise SystemExit(0)
backup=root/'.ccfs-backups'/('phase5-4-1-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
for name,content in planned.items():
 dest=root/name
 if dest.read_text(encoding='utf-8-sig')!=content:
  target=backup/name;target.parent.mkdir(parents=True,exist_ok=True)
  shutil.copy2(dest,target)
  dest.write_text(content,encoding='utf-8')
  print('UPDATED:',name)
for source in payload.rglob('*'):
 if not source.is_file():continue
 rel=source.relative_to(payload);dest=root/rel
 if not dest.exists():
  dest.parent.mkdir(parents=True,exist_ok=True)
  shutil.copy2(source,dest)
  print('CREATED:',rel)
print('Installation complete. Backup:',backup)
