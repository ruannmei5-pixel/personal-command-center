from pathlib import Path
import argparse, shutil, datetime, re, sys

ap=argparse.ArgumentParser(description='CCFS Smart Retrieval backend route repair')
ap.add_argument('project',help='CCFS root folder')
ap.add_argument('--check',action='store_true')
args=ap.parse_args()
root=Path(args.project).resolve()
server=root/'backend/src/server.js'
route=root/'backend/src/ai/retrievalRoutes.js'
logic=root/'backend/src/ai/retrieval.mjs'
for p in (server,route,logic):
    if not p.is_file():sys.exit(f'ERROR missing {p}. Install Phase 5.4.2 core package first; nothing changed.')
s=server.read_text(encoding='utf-8-sig')
imp="import { registerAiRetrievalRoutes } from './ai/retrievalRoutes.js';"
reg='registerAiRetrievalRoutes(app, auth, asyncRoute, db);'
if not re.search(r"app\.post\(['\"]\/api\/sync\/ai\/context\/search['\"]",route.read_text(encoding='utf-8-sig')):
    sys.exit('ERROR retrieval route module exists but lacks expected POST endpoint. Nothing changed.')
if 'registerAiRoutes(app, auth, asyncRoute' not in s:sys.exit('ERROR cannot locate AI route anchor in server.js. Nothing changed.')
missing=[]
if imp not in s:missing.append('import')
if reg not in s:missing.append('registration')
print('Smart Retrieval module: present')
print('server.js import:', 'missing' if 'import' in missing else 'present')
print('server.js registration:', 'missing' if 'registration' in missing else 'present')
if args.check:
    print('CHECK OK' if not missing else 'CHECK OK: missing hooks can be added safely')
    sys.exit(0)
if not missing:
    print('No code changes required. Restart the existing backend process; see README.md.')
    sys.exit(0)
if 'import' in missing:
    # register import before existing AI routes import; preserve rest of file
    s=imp+'\n'+s
if 'registration' in missing:
    # insert before existing ai route registration; requires shared auth/db variables
    pat=r'(?m)^(registerAiRoutes\(app, auth, asyncRoute(?:, db)?\);)'
    s,n=re.subn(pat,lambda m:reg+'\n'+m.group(1),s,count=1)
    if n!=1:sys.exit('ERROR AI route registration anchor not found. Nothing changed.')
backup=root/'.ccfs-backups'/('retrieval-route-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
backup.mkdir(parents=True,exist_ok=True)
shutil.copy2(server,backup/'server.js')
server.write_text(s,encoding='utf-8')
print('Updated:',server)
print('Backup:',backup/'server.js')
print('Restart backend process now.')
