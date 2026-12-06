#!/usr/bin/env python3
"""CCFS grouped navigation + missing Phase 3.1/3.2 integration.
Safe/idempotent installer; never rewrites user feature modules.
"""
from pathlib import Path
import sys, shutil, re, zipfile, tempfile, subprocess

ROOT=Path(__file__).resolve().parents[1]
GROUPS=("workspace", "engineering", "intelligence", "system")
ROUTES=[
 ("Overview","/overview","workspace",True,"Overview"),
 ("Tasks","/tasks","workspace",True,"Tasks & Projects"),
 ("Notes","/notes","workspace",True,"Knowledge Base"),
 ("Calendar","/calendar","workspace",True,"Calendar"),
 ("Analytics","/analytics","workspace",False,"Analytics"),
 ("Network Toolkit","/network-toolkit","engineering",False,"Network Toolkit"),
 ("Network Topology","/network-topology","engineering",True,"Topology Designer"),
 ("Configuration Library","/configuration-library","engineering",False,"Configuration Library"),
 ("Developer Tools","/developer-tools","engineering",False,"Developer Tools"),
 ("Network Monitor","/network-monitor","engineering",False,"Network Monitor"),
 ("AI Assistant","/ai-assistant","intelligence",False,"AI Assistant"),
 ("Automation Center","/automation-center","intelligence",False,"Automation Center"),
 ("Command Palette","/command-palette","intelligence",False,"Command Palette"),
 ("Quick Tools","/quick-tools","system",False,"Quick Tools"),
 ("Activity","/activity","system",True,"Activity Center"),
 ("Integrations","/integrations","system",False,"Integrations"),
 ("Settings","/settings","system",True,"Settings"),
]

SIDEBAR='''import { Command, X } from "lucide-react";

const GROUPS = [
  { id: "workspace", label: "WORKSPACE" },
  { id: "engineering", label: "ENGINEERING" },
  { id: "intelligence", label: "INTELLIGENCE" },
  { id: "system", label: "SYSTEM" },
];

function NavButton({ item, active, onNavigate, onDone }) {
  const Icon = item.icon;
  return (
    <button type="button" className={`nav-item ${active ? "active" : ""}`}
      aria-current={active ? "page" : undefined}
      title={item.label || item.id}
      onClick={() => {
        if (item.id === "Command Palette") {
          window.dispatchEvent(new Event("ccfs:open-command-palette"));
        } else {
          onNavigate(item.id);
        }
        onDone();
      }}>
      <Icon size={19} aria-hidden="true" />
      <span>{item.label || item.id}</span>
      {item.badge && <span className="new-tag">{item.badge}</span>}
    </button>
  );
}

export default function Sidebar({ items, activeId, onNavigate, open, setOpen, profileName }) {
  const close = () => setOpen(false);
  return (
    <aside className={`sidebar ccfs-grouped-sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon"><Command size={22} /></div>
        <div><h2>CCFS</h2><span>COMMAND CENTER FOR YOURS SELF</span></div>
        <button type="button" className="mobile-close" aria-label="Close navigation" onClick={close}><X size={20}/></button>
      </div>
      <nav className="navigation ccfs-grouped-nav" aria-label="Main navigation">
        {GROUPS.map(group => (
          <div className="ccfs-nav-group" key={group.id}>
            <div className="nav-label">{group.label}</div>
            {items.filter(item => item.group === group.id).map(item => (
              <NavButton key={item.id} item={item} active={activeId === item.id}
                onNavigate={onNavigate} onDone={close}/>
            ))}
          </div>
        ))}
      </nav>
      <div className="profile">
        <div className="avatar">{(profileName || "Y").charAt(0).toUpperCase()}</div>
        <div><strong>{profileName || "Your Workspace"}</strong><span>Personal Account</span></div>
      </div>
    </aside>
  );
}
'''
NAV='''import {
  LayoutDashboard, ListTodo, BookOpenText, CalendarDays, ChartNoAxesCombined,
  Network, Workflow, FileCode2, Braces, Activity, Bot, Zap, Command,
  Wrench, History, PlugZap, Settings,
} from "lucide-react";
import { ROUTES } from "./routes.js";

const ICONS = {
  "Overview": LayoutDashboard,
  "Tasks": ListTodo,
  "Notes": BookOpenText,
  "Calendar": CalendarDays,
  "Analytics": ChartNoAxesCombined,
  "Network Toolkit": Network,
  "Network Topology": Workflow,
  "Configuration Library": FileCode2,
  "Developer Tools": Braces,
  "Network Monitor": Activity,
  "AI Assistant": Bot,
  "Automation Center": Zap,
  "Command Palette": Command,
  "Quick Tools": Wrench,
  "Activity": History,
  "Integrations": PlugZap,
  "Settings": Settings,
};
export const NAV_ITEMS = ROUTES.map(route => ({ ...route, icon: ICONS[route.id] || Workflow }));
'''
CSS='''/* Phase 3 sidebar groups; uses CCFS theme variables */
.ccfs-grouped-sidebar { height: 100vh; min-height: 0; overflow-y: auto; }
.ccfs-grouped-nav { display: block; flex: 1; min-height: 0; }
.ccfs-nav-group { margin-bottom: 21px; }
.ccfs-nav-group .nav-label { margin: 11px 0 9px; }
.ccfs-nav-group .nav-item { margin-bottom: 3px; }
.ccfs-grouped-sidebar .brand { margin-bottom: 22px; }
.ccfs-grouped-sidebar .brand span { font-size: 8px; letter-spacing: .6px; }
.ccfs-grouped-sidebar .profile { margin-top: 10px; }
@media (max-width:650px){ .ccfs-grouped-sidebar{ overflow-y:auto; } }
'''

def write_changed(p, new):
    old=p.read_text(encoding="utf-8") if p.exists() else None
    if old==new: return False
    p.parent.mkdir(parents=True,exist_ok=True)
    if old is not None:
        backup=p.with_name(p.name+'.pre-nav-restructure.bak')
        if not backup.exists():shutil.copy2(p,backup)
    p.write_text(new,encoding="utf-8")
    print('Updated:',p)
    return True

def ensure_phases(root):
    # Copy ONLY missing feature files. Never overwrite modified local modules.
    for bundle, sub in [('phase3-1.zip', 'src/features/engineering'),
                        ('phase3-2.zip', 'src/features/engineering/topology')]:
        with tempfile.TemporaryDirectory() as tmp:
            with zipfile.ZipFile(ROOT/'bundles'/bundle) as z:z.extractall(tmp)
            candidate=next((x for x in Path(tmp).rglob(sub) if x.is_dir()), None)
            if candidate is None:raise RuntimeError(f'Missing feature source in {bundle}')
            for src in candidate.rglob('*'):
                if not src.is_file() or '__pycache__' in src.parts:continue
                rel=src.relative_to(candidate)
                dest=root/sub/rel
                if not dest.exists():
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copy2(src,dest)
                    print('Added feature file:',dest.relative_to(root))
    # Topology requires its repository and a new object store in IndexedDB.
    schema=root/'src/services/storage/schemas.js'
    t=schema.read_text(encoding='utf-8')
    if 'normTopology' not in t:
        needle='export const isObj ='
        if needle not in t:raise RuntimeError('Unsupported schemas.js')
        write_changed(schema,t.replace(needle,'import { normalizeTopology } from "../../features/engineering/topology/topologyModel.js";\nexport const normTopology = normalizeTopology;\n\n'+needle,1))
    collections=root/'src/services/storage/collections.js'
    t=collections.read_text(encoding='utf-8')
    if 'normTopology' not in t:
        t=re.sub(r'(import\s*\{[^}]+)(\} from [\"\']\./schemas\.js[\"\'];)',r'\1, normTopology \2',t,count=1)
        if 'normTopology' not in t:raise RuntimeError('Cannot integrate normTopology into collections')
        write_changed(collections,t)
    t=collections.read_text(encoding='utf-8')
    if 'topologies:' not in t:
        needle='export const COLLECTIONS = {'
        if needle not in t:raise RuntimeError('Unsupported collections.js')
        write_changed(collections,t.replace(needle,needle+'\n  topologies: { name: "topologies", legacyKey: "cc-topologies", normalize: normTopology },',1))
    adapter=root/'src/services/storage/indexedDbAdapter.js'
    t=adapter.read_text(encoding='utf-8')
    m=re.search(r'version = (\d+)',t)
    if not m:raise RuntimeError('IndexedDB version not found')
    if int(m.group(1)) < 3:
        write_changed(adapter,t[:m.start(1)]+'3'+t[m.end(1):])
    backup=root/'src/services/backup.js'
    if backup.exists():
        t=backup.read_text(encoding='utf-8')
        if 'normTopology' not in t:
            t=re.sub(r'(import\s*\{[^}]+)(\} from [\"\']\./storage/schemas\.js[\"\'];)',r'\1, normTopology \2',t,count=1)
            if 'normTopology' not in t:raise RuntimeError('Cannot integrate backup normalizer')
            write_changed(backup,t)
        t=backup.read_text(encoding='utf-8')
        if 'key: "cc-topologies"' not in t:
            needle='export const BACKUP_ITEMS = ['
            if needle not in t:raise RuntimeError('Unsupported backup.js')
            write_changed(backup,t.replace(needle,needle+'\n  { key: "cc-topologies", label: "Network topologies", kind: "list", clean: (r) => cleanList(r, normTopology) },',1))
    shell=root/'src/app/AppShell.jsx'
    t=shell.read_text(encoding='utf-8')
    imports=[('NetworkToolkitPage','../features/engineering/NetworkToolkitPage.jsx'),
             ('TopologyPage','../features/engineering/topology/TopologyPage.jsx')]
    for name,path in imports:
        if f'{name} = lazy(' not in t and f'import {name} from' not in t:
            t=f'import {name} from "{path}";\n'+t
    if t!=shell.read_text(encoding='utf-8'):write_changed(shell,t)
    t=shell.read_text(encoding='utf-8')
    for id,component in [('Network Toolkit','NetworkToolkitPage'),('Network Topology','TopologyPage')]:
        if f'case "{id}":' not in t:
            anchor='      case "Quick Tools":'
            if anchor not in t:raise RuntimeError('Cannot find Quick Tools switch case in AppShell')
            t=t.replace(anchor,f'      case "{id}":\n        return <{component} />;\n'+anchor,1)
    if t!=shell.read_text(encoding='utf-8'):write_changed(shell,t)

def main():
    if len(sys.argv)!=2:raise SystemExit('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"')
    root=Path(sys.argv[1]).expanduser().resolve()
    required=['package.json','src/app/routes.js','src/app/navigation.js','src/app/AppShell.jsx','src/components/layout/Sidebar.jsx','src/features/command-palette/CommandPalette.jsx']
    for rel in required:
        if not (root/rel).is_file():raise RuntimeError('Missing '+rel+' — check your CCFS project path')
    ensure_phases(root)
    # Keep route ids compatible with Settings, Activity Center, existing bookmarks and old data.
    file=root/'src/app/routes.js'
    current=file.read_text(encoding='utf-8')
    match=re.search(r'export const ROUTES = \[.*?\];',current,re.S)
    if not match:raise RuntimeError('Cannot identify ROUTES table')
    route_lines=[]
    for id,path,group,needs,label in ROUTES:
        badge=', badge: "AI"' if id=='AI Assistant' else ''
        route_lines.append(f'  {{ id: "{id}", path: "{path}", group: "{group}", needsData: {str(needs).lower()}, label: "{label}"{badge} }},')
    table='export const ROUTES = [\n'+'\n'.join(route_lines)+'\n];'
    write_changed(file,current[:match.start()]+table+current[match.end():])
    write_changed(root/'src/app/navigation.js',NAV)
    write_changed(root/'src/components/layout/Sidebar.jsx',SIDEBAR)
    # Append external stylesheet import rather than modifying large existing stylesheets.
    shell=root/'src/app/AppShell.jsx'
    current=shell.read_text(encoding='utf-8')
    marker='import "../styles/grouped-navigation.css";'
    if marker not in current:
        current=marker+'\n'+current
        write_changed(shell,current)
    write_changed(root/'src/styles/grouped-navigation.css',CSS)
    cp=root/'src/features/command-palette/CommandPalette.jsx'
    current=cp.read_text(encoding='utf-8')
    if 'ccfs:open-command-palette' not in current:
        anchor='  useEffect(() => {\n    function handleGlobalKey(event) {'
        if anchor not in current:raise RuntimeError('Command Palette keyboard effect changed; cannot add menu opener safely')
        insertion=('  useEffect(() => {\n'
                   '    const openFromSidebar = () => { setActive(0); setOpen(true); };\n'
                   '    window.addEventListener("ccfs:open-command-palette", openFromSidebar);\n'
                   '    return () => window.removeEventListener("ccfs:open-command-palette", openFromSidebar);\n'
                   '  }, []);\n')
        write_changed(cp,current.replace(anchor,insertion+anchor,1))
    print('\nNavigation installed. Open http://localhost:5173/#/network-topology')
    print('Run npm test && npm run build && npm run dev')

if __name__=='__main__':
    try:main()
    except (OSError,RuntimeError,ValueError) as e:raise SystemExit(f'INSTALL ERROR: {e}')
