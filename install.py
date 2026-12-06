#!/usr/bin/env python3
"""CCFS regression hotfix. Source-only, preflighted, reversible, non-destructive."""
import sys, shutil, re, datetime
from pathlib import Path

if len(sys.argv)!=2:
    sys.exit('Usage: py install.py "D:\\Projects\\Command Center\\command-center"')
root=Path(sys.argv[1]).expanduser().resolve()
if not (root/'package.json').is_file() or not (root/'src/app/routes.js').is_file():
    sys.exit('ERROR: Path bukan root project CCFS; tidak ada perubahan.')

changes={}
errors=[]
def load(rel):
    path=root/rel
    if not path.is_file():
        errors.append(f'File tidak ada: {rel}')
        return ''
    return changes.get(rel,path.read_text(encoding='utf-8-sig'))
def store(rel, value):
    changes[rel]=value

def require(condition, message):
    if not condition: errors.append(message)

# Restore Node.js ESM compatibility, without changing browser logic.
p='src/services/backup.js'
s=load(p)
if s:
    s=s.replace('from "./preferences";', 'from "./preferences.js";')
    require('from "./preferences.js";' in s, 'backup.js: tidak menemukan import preferences yang dikenali')
    store(p,s)

# Keep old Alt+1..7 shortcuts independent of the 17 sidebar routes.
p='src/app/routes.js';s=load(p)
if s:
    marker='export const DEFAULT_ROUTE_ID = "Overview";'
    if 'import { SHORTCUT_PAGES } from "../settingsConfig.js";' not in s:
        require(marker in s,'routes.js: penanda tabel route berubah')
        s='import { SHORTCUT_PAGES } from "../settingsConfig.js";\n'+s
    old='export const routeForShortcut = (digit) => ROUTES[digit - 1] ?? null;'
    new='export const routeForShortcut = (digit) => getRoute(SHORTCUT_PAGES[digit - 1]) ?? null;'
    if old in s:s=s.replace(old,new)
    require(new in s,'routes.js: implementasi shortcut tidak cocok dengan patch')
    store(p,s)

p='src/app/routes.test.js';s=load(p)
if s:
    old='assert.deepEqual(ROUTES.map((r) => r.id), SHORTCUT_PAGES, "Alt+N order must match the saved shortcut list");'
    new='assert.ok(SHORTCUT_PAGES.every((id) => ROUTES.some((r) => r.id === id)), "Each saved shortcut must refer to an existing page");'
    if old in s:s=s.replace(old,new)
    require(new in s,'routes.test.js: asumsi lama SHORTCUT_PAGES tidak ditemukan')
    store(p,s)

# Node's native test runner cannot import the React/JSX Quick Tools registry.
# Use a metadata-only list for the command palette. No JSX or duplicate business state.
p='src/features/command-palette/commandRegistry.js';s=load(p)
if s:
    old="import { TOOLS } from '../quick-tools/toolRegistry.js';"
    metadata="""// Metadata-only Quick Tools index: native Node tests must not import React/JSX.
// Keep these labels and IDs synchronized with quick-tools/toolRegistry.js.
const TOOLS = [
  {id:'calculator',name:'Calculator',category:'Productivity',ready:true,keywords:['math','scientific','calculate']},
  {id:'focus-timer',name:'Focus Timer',category:'Productivity',ready:true,keywords:['pomodoro','stopwatch','countdown','timer','focus']},
  {id:'quick-notes',name:'Quick Notes',category:'Productivity',ready:false,keywords:['notes','scratch']},
  {id:'network-toolkit',name:'Network Toolkit',category:'Network',ready:false,keywords:['ip','subnet','cidr','mac']},
  {id:'developer-tools',name:'Developer Tools',category:'Developer',ready:false,keywords:['json','base64','url','encode']},
  {id:'color-picker',name:'Color Picker',category:'Developer',ready:false,keywords:['hex','rgb','hsl','palette']},
  {id:'unit-converter',name:'Unit Converter',category:'Converter',ready:false,keywords:['convert','units']},
  {id:'password-generator',name:'Password Generator',category:'Security Utilities',ready:false,keywords:['password','random','security']},
];"""
    if old in s:s=s.replace(old,metadata)
    require(metadata in s,'commandRegistry.js: import registry tidak ditemukan; perlu review manual')
    store(p,s)

# Move engineering regression test into the module test folder and fix its imports.
p='engineeringAccuracy.test.js'
if (root/p).is_file():
    s=load(p)
    replacements={
        "from '../calculators/ipv4.js'":"from '../calculators/ipv4.js'",
        "from '../topology/topologyModel.js'":"from '../topology/topologyModel.js'",
        "from '../topology/simulation.js'":"from '../topology/simulation.js'",
    }
    # Contents already use correct paths *relative to the new location*.
    require("../calculators/ipv4.js" in s and "../topology/topologyModel.js" in s,
            'engineeringAccuracy.test.js: import tidak dikenali')
    changes['src/features/engineering/__tests__/engineeringAccuracy.test.js']=s
    changes[p]=None  # delete the misplaced *test file* only, after backup
else:
    q='src/features/engineering/__tests__/engineeringAccuracy.test.js'
    if not (root/q).is_file():errors.append('Tidak menemukan tes Engineering pada root atau folder yang benar')

# Avoid calling failed / timed-out ping a genuine no-reply observation.
p='agent/agentUtils.mjs';s=load(p)
if s:
    old="if(timedOut && !stdout.trim())return {error:'Local ping process timed out.'};"
    new="if(timedOut)return {error:'Local ping process timed out.'};"
    if old in s:s=s.replace(old,new)
    require(new in s,'agentUtils: timeout guard tidak cocok')
    needle="if(exitCode===0 && replies===0)return {error:'Ping output could not be parsed; no status inferred.'};"
    inject="""// Only recognized no-reply ICMP outcomes count as a down observation.
  if(!replies && !/(request timed out|destination (host|net|network) unreachable|general failure|100% (packet )?loss|100% loss|received = 0|0 received|0 packets received)/i.test(stdout))
    return {error:'Ping output could not be parsed; no status inferred.'};
  """
    if inject.strip() not in s:
        require(needle in s,'agentUtils: parser marker tidak ditemukan')
        s=s.replace(needle,needle+'\n  '+inject)
    store(p,s)

# Show every planned mutation and validate before touching the project.
if errors:
    print('PREFLIGHT FAILED. Tidak ada file diubah:')
    for e in errors:print(' -',e)
    sys.exit(1)

stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
backup=root/f'.ccfs-regression-hotfix-backup-{stamp}'
backup.mkdir(exist_ok=False)
for rel,new in changes.items():
    oldpath=root/rel
    if oldpath.exists():
        backupfile=backup/rel
        backupfile.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(oldpath,backupfile)

for rel,new in changes.items():
    path=root/rel
    if new is None:
        if path.exists():path.unlink()
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        if not path.exists() or path.read_text(encoding='utf-8-sig')!=new:
            path.write_text(new,encoding='utf-8')

print('Patch terpasang. Backup source code:',backup)
print('Perubahan:',', '.join(changes))
print('Selanjutnya: npm test && npm run lint && npm run build')
