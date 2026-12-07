#!/usr/bin/env python3
"""Phase 6 UX safe installer: fail closed, source backups, no database/storage writes."""
from __future__ import annotations
import argparse
import datetime as dt
import shutil
import re
from pathlib import Path

HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/'payload'
ADD=[
 'src/styles/motion-experience.css',
 'src/features/analytics/AnalyticsPage.jsx',
 'src/features/analytics/analyticsModel.mjs',
 'src/features/analytics/analytics.css',
 'src/features/notes/knowledge-polish.css',
 'src/features/ai/ai-focus-overrides.css',
 'src/features/engineering/monitor/monitor-motion.css',
 'checks/ux.analytics.spec.mjs',
 'docs/phase6/UX_EXPERIENCE_UPGRADE.md',
]
CHANGE=[
 'src/settingsConfig.js','src/Settings.jsx','src/app/AppShell.jsx',
 'src/features/ai/AIAssistantUnifiedPage.jsx','src/features/ai/components/AiHealthMonitor.jsx',
 'src/features/notes/NotesPage.jsx','src/features/engineering/monitor/NetworkMonitorPage.jsx',
 'src/features/dashboard/DashboardPage.jsx',
]
class Blocked(Exception):pass

def replace_one(s,old,new,descr):
    if s.count(old)!=1:raise Blocked('Anchor changed or not unique: '+descr)
    return s.replace(old,new,1)

def install_change(name,s):
    # Full-phase marker, not arbitrary substring from normal UI. Avoid accidental double-install.
    mark='CCFS_UX_EXPERIENCE_610'
    if mark in s:return s
    if name=='src/settingsConfig.js':
        s=replace_one(s,'  reduceMotion: false,', '  reduceMotion: false,\n  motionPreset: "smooth", // CCFS_UX_EXPERIENCE_610', 'settings motion default')
    elif name=='src/Settings.jsx':
        before='        <Row title="Reduce motion" description="Matikan animasi dan transisi.">'
        block='''        {/* CCFS_UX_EXPERIENCE_610 — animation settings, always respect OS reduced-motion. */}
        <Row title="Animation style" description="Pilih efek perpindahan halaman. Reduce motion tetap lebih diutamakan.">
          <Segmented
            value={prefs.motionPreset || "smooth"}
            onChange={(value) => updateSetting("motionPreset", value)}
            options={[
              { value: "off", label: "Off" },
              { value: "normal", label: "Normal" },
              { value: "smooth", label: "Smooth" },
              { value: "modern", label: "Modern" },
            ]}
          />
        </Row>
'''
        s=replace_one(s,before,block+before,'Settings Appearance section')
    elif name=='src/app/AppShell.jsx':
        s=replace_one(s,'import "../styles/maintenance-364.css";', 'import "../styles/maintenance-364.css";\nimport "../styles/motion-experience.css"; // CCFS_UX_EXPERIENCE_610', 'motion stylesheet')
        before='  // Keyboard shortcuts: Alt + 1..7'
        effect='''  useEffect(() => {
    const mode = ["off", "normal", "smooth", "modern"].includes(prefs.motionPreset) ? prefs.motionPreset : "smooth";
    document.documentElement.dataset.ccfsMotion = prefs.reduceMotion ? "off" : mode;
  }, [prefs.motionPreset, prefs.reduceMotion]);

'''
        s=replace_one(s,before,effect+before,'data-ccfs-motion hook')
        before='const SettingsPage = lazy(() => import("../Settings.jsx"));'
        s=replace_one(s,before,'const AnalyticsPage = lazy(() => import("../features/analytics/AnalyticsPage.jsx"));\n'+before,'analytics lazy import')
        before='      case "Notes":'
        s=replace_one(s,before,'      case "Analytics":\n        return <AnalyticsPage tasks={tasks} events={events} dataStatus={data.status} />;\n'+before,'Analytics route')
        s=replace_one(s,'<ErrorBoundary resetKey={route.id}>{content}</ErrorBoundary>',
          '<ErrorBoundary resetKey={route.id}><div className="ccfs-page-transition" key={route.id}>{content}</div></ErrorBoundary>', 'route transition container')
    elif name=='src/features/ai/AIAssistantUnifiedPage.jsx':
        s=replace_one(s,"import './ai-history.css';", "import './ai-history.css';\nimport './ai-focus-overrides.css'; // CCFS_UX_EXPERIENCE_610",'AI style overrides')
        before='<div className="ccfs-ai-session-top"><strong><History size={17}/> Chat history</strong><button type="button"'
        after='<div className="ccfs-ai-session-top"><strong><History size={17}/> Chat history</strong><button type="button" className="ccfs-ai-history-close" aria-label="Tutup Chat History" onClick={() => setShowHistory(false)}>×</button><button type="button"'
        s=replace_one(s,before,after,'chat history close control')
        s=replace_one(s,'onClick={() => openSession(s.id)}','onClick={() => { openSession(s.id); setShowHistory(false); }}','close list when selecting chat')
    elif name=='src/features/ai/components/AiHealthMonitor.jsx':
        s=replace_one(s,'return <section className="ccfs-ai-health" aria-label="AI Health Monitor">',
           'return <details className="ccfs-ai-health" aria-label="AI Health Monitor">', 'AI health container')
        s=replace_one(s,'<div className="ccfs-ai-health-title"><Activity size={16}/><strong>AI Health Monitor</strong><span>5.5.1</span></div>',
          '<summary className="ccfs-ai-health-title"><Activity size={16}/><strong>AI Health Monitor</strong><span>5.5.1 · buka detail</span></summary>','AI health summary')
        s=replace_one(s,'  </section>;','  </details>; // CCFS_UX_EXPERIENCE_610','AI health closing tag')
    elif name=='src/features/notes/NotesPage.jsx':
        s=replace_one(s,'import "./knowledge-base.css";', 'import "./knowledge-base.css";\nimport "./knowledge-polish.css"; // CCFS_UX_EXPERIENCE_610','Notes CSS import')
        s=replace_one(s,'PinOff, Trash2, Code2, FolderOpen, Link2','PinOff, Trash2, Code2, FolderOpen, FolderPlus, Link2','Notes icon')
        s=replace_one(s,'const [mode, setMode] = useState("split");','const [mode, setMode] = useState("edit");','default Notes mode')
        s=replace_one(s,'const folders = useMemo(() => [...new Set(notes.map((n) => n.folder).filter(Boolean))].sort(), [notes]);',
          'const folders = useMemo(() => [...new Set(notes.map((n) => n.folder || "Catatan"))].sort(), [notes]);','virtual folders')
        s=replace_one(s,'const visible = useMemo(() => filterNotes(notes, { search, folder: folderFilter, tag: tagFilter, project: projectFilter }), [notes, search, folderFilter, tagFilter, projectFilter]);',
          'const visible = useMemo(() => filterNotes(notes, { search, folder: "", tag: tagFilter, project: projectFilter }).filter(n => !folderFilter || (n.folder || "Catatan") === folderFilter), [notes, search, folderFilter, tagFilter, projectFilter]);','folder filter without migration')
        old='''  function addNote() {
    const note = createNote(template);
    setNotes((items) => [note, ...items]);
    setSelectedId(note.id);
  }
'''
        new='''  function addNote() {
    const note = {...createNote(template), folder: folderFilter || "Catatan"};
    setNotes((items) => [note, ...items]);
    setFolderFilter(note.folder);
    setSelectedId(note.id);
  }
  function createFolder() {
    const name = window.prompt("Nama folder baru (maks. 60 karakter):")?.trim();
    if (!name) return;
    if (name.length > 60 || /[\\\\/]/.test(name)) { window.alert("Nama folder tidak valid. Maksimal 60 karakter tanpa slash."); return; }
    if (folders.includes(name)) { setFolderFilter(name); setSelectedId(null); return; }
    // No empty folder schema; create its first blank note in the existing Notes repository.
    const note = {...createNote("blank"), folder:name};
    setNotes(items => [note, ...items]);
    setFolderFilter(name);
    setSelectedId(note.id);
  }
'''
        s=replace_one(s,old,new,'Notes creation behavior')
        before='        <div className="kb-filter-row">'
        block='''        <div className="kb-folder-strip" role="group" aria-label="Pilih folder catatan">
          <button type="button" className={!folderFilter ? "active" : ""} onClick={() => { setFolderFilter(""); setSelectedId(null); }}>Semua <span>{notes.length}</span></button>
          {folders.map(f => <button type="button" key={f} className={folderFilter === f ? "active" : ""} onClick={() => { setFolderFilter(f); setSelectedId(null); }}><FolderOpen size={15}/>{f}<span>{notes.filter(n => (n.folder || "Catatan") === f).length}</span></button>)}
          <button type="button" className="kb-new-folder" onClick={createFolder}><FolderPlus size={15}/> Folder baru</button>
        </div>
'''
        s=replace_one(s,before,block+before,'Notes folder strip')
        s=replace_one(s,'<div className="kb-metadata">','<details className="kb-note-details"><summary>Detail catatan · folder, project, tag</summary><div className="kb-metadata">','Notes collapse metadata start')
        s=replace_one(s,'          </div>\n          <div className="kb-toolbar">','          </div></details>\n          <div className="kb-toolbar">','Notes collapse metadata end')
        s=replace_one(s,'["edit", "split", "preview"]','["edit", "preview"]','Remove split option')
        s=replace_one(s,'Choose a note from the left, or create one using a template.','Buka folder di atas, pilih catatan, atau buat catatan baru.','Notes empty text')
    elif name=='src/features/engineering/monitor/NetworkMonitorPage.jsx':
        s=replace_one(s,"import './network-monitor.css';", "import './network-monitor.css';\nimport './monitor-motion.css'; // CCFS_UX_EXPERIENCE_610",'monitor style')
        s=replace_one(s,'  return <main className="page-content nm-page">','  return <main className={`page-content nm-page ${checking !== null ? "nm-testing" : ""}`}>','monitor testing class')
        before='    <HealthBanner agent={agent} refresh={refreshAgent} loading={healthLoading}/>'
        new=before+'''
    {checking !== null && <div className="nm-test-indicator" role="status" aria-live="polite">
      <strong><Activity size={16}/> Mengukur ICMP melalui agent lokal…</strong>
      <div className="nm-test-track" aria-hidden="true"/>
      <small>Animasi menandai proses berlangsung, bukan estimasi paket atau latency.</small>
    </div>}'''
        s=replace_one(s,before,new,'monitor indeterminate status')
    elif name=='src/features/dashboard/DashboardPage.jsx':
        s=replace_one(s,"Wrench, LayoutDashboard } from 'lucide-react';", "Wrench, LayoutDashboard, BarChart3 } from 'lucide-react'; // CCFS_UX_EXPERIENCE_610",'analytics quick icon')
        s=replace_one(s,"{id:'Calendar',icon:CalendarDays},{id:'Quick Tools',icon:Wrench}","{id:'Calendar',icon:CalendarDays},{id:'Analytics',icon:BarChart3},{id:'Quick Tools',icon:Wrench}",'analytics quick access')
    else: raise Blocked('Unknown target: '+name)
    if mark not in s:raise Blocked('Missing installation marker after patch: '+name)
    return s

def run(project:Path,check:bool):
    project=project.resolve()
    if not project.is_dir():raise Blocked('Project directory does not exist: '+str(project))
    source={};updated=[];created=[]
    for p in CHANGE:
        f=project/p
        if not f.is_file():raise Blocked('Required file missing: '+p)
        original=f.read_bytes()
        if b'\0' in original:raise Blocked('Binary file in source: '+p)
        try: txt=original.decode('utf-8-sig')
        except UnicodeDecodeError:raise Blocked('File is not UTF-8: '+p)
        newline='\r\n' if b'\r\n' in original else '\n'
        result=install_change(p,txt.replace('\r\n','\n'))
        if newline=='\r\n':result=result.replace('\n','\r\n')
        encoded=result.encode('utf-8-sig' if original.startswith(b'\xef\xbb\xbf') else 'utf-8')
        source[p]=(original,encoded)
        if original!=encoded:updated.append(p)
    for p in ADD:
        f=project/p;original=PAYLOAD/p
        if not original.is_file():raise Blocked('Package missing file: '+p)
        if f.exists():
            if not f.is_file() or f.read_bytes()!=original.read_bytes():raise Blocked('Local file exists with different content: '+p)
        else:created.append(p)
    print('Planned '+str(len(updated))+' source updates; '+str(len(created))+' new files')
    if check:print('CHECK OK - no files modified');return
    if not updated and not created:print('INSTALL OK - already installed');return
    backup=project/'.ccfs-backups'/('ux-experience-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    try:
        backup.mkdir(parents=True,exist_ok=False)
        for p in updated:
            target=backup/p;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(source[p][0])
        for p in updated:(project/p).write_bytes(source[p][1])
        for p in created:
            target=project/p;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(PAYLOAD/p,target)
    except Exception:
        for p in updated:
            target=backup/p
            if target.is_file():(project/p).write_bytes(target.read_bytes())
        for p in created:
            target=project/p
            if target.is_file():target.unlink()
        raise
    print('INSTALL OK')
    print('Source backup:',backup)
    print('Next: node --test checks/ux.analytics.spec.mjs; npm run build; npm run lint')

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('project')
    ap.add_argument('--check',action='store_true')
    args=ap.parse_args()
    try:run(Path(args.project),args.check)
    except Blocked as e:print('INSTALL BLOCKED:',e);raise SystemExit(2)
