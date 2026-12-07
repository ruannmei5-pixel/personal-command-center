#!/usr/bin/env python3
"""CCFS 6.3 fail-closed navigation installer: dry-run first, backup and rollback."""
from pathlib import Path
import argparse
import datetime as dt
import shutil

HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/'payload'
MARK='CCFS_PHASE_6_3_NAVIGATION'
CHANGES=['src/components/layout/Sidebar.jsx','src/app/AppShell.jsx','src/Settings.jsx','src/settingsConfig.js']
ADDS=['src/features/navigation/navigationPrefs.mjs','src/styles/navigation-personalization.css','checks/ux.navigation.spec.mjs','docs/phase6/NAVIGATION_PERSONALIZATION.md']
class Blocked(Exception): pass

def replace_once(s,old,new,path):
    if s.count(old)!=1:raise Blocked(f'{path}: unexpected source anchor: '+old[:75])
    return s.replace(old,new,1)

def modify_sidebar(s):
    p=CHANGES[0]
    if MARK in s:return s
    s=replace_once(s,"import { Command, X } from 'lucide-react';", "import { Command, X, Star, Search, Clock3 } from 'lucide-react';\nimport { useState } from 'react';\nimport { filterNavigation } from '../../features/navigation/navigationPrefs.mjs';\nimport '../../styles/navigation-personalization.css'; // "+MARK,p)
    start=s.index('function NavButton(')
    end=s.index('export default function Sidebar(',start)
    if "onDone();" not in s[start:end]:raise Blocked(p+': NavButton differs')
    nav='''function NavButton({item,active,onNavigate,onDone,isFavorite=false,onToggleFavorite,showPin=true}){
  const Icon=item.icon;
  return <div className="ccfs-nav-entry">
    <button type="button" className={`nav-item ${active?'active':''}`} aria-current={active?'page':undefined}
      onClick={()=>{if(item.id==='Command Palette')window.dispatchEvent(new Event('ccfs:open-command-palette'));else onNavigate(item.id);onDone();}}>
      <Icon size={19} aria-hidden="true"/><span>{item.label||item.id}</span>
      {item.badge&&<span className="new-tag">{item.badge}</span>}
    </button>
    {showPin && item.id!=='Command Palette' && <button type="button" className="ccfs-nav-pin"
       aria-label={`${isFavorite?'Lepas favorit':'Tambah favorit'}: ${item.label||item.id}`} aria-pressed={isFavorite}
       title={isFavorite?'Hapus dari favorit':'Tambah ke favorit'} onClick={()=>onToggleFavorite(item.id)}>
       <Star size={14} fill={isFavorite?'currentColor':'none'}/>
    </button>}
  </div>;
}
'''
    s=s[:start]+nav+s[end:]
    s=replace_once(s,'export default function Sidebar({items,activeId,onNavigate,open,setOpen,profileName}){',
      'export default function Sidebar({items,activeId,onNavigate,open,setOpen,profileName,favorites=[],onToggleFavorite=()=>{},recentPages=[],compact=false,showRecent=true,showFavorites=true}){',p)
    s=replace_once(s,'  const close=()=>setOpen(false);', '''  const close=()=>setOpen(false);
  const [query,setQuery]=useState('');
  const filtered=filterNavigation(items,query);
  const byId=new Map(items.map(item=>[item.id,item]));
  const pinned=favorites.map(id=>byId.get(id)).filter(Boolean);
  const recent=recentPages.map(id=>byId.get(id)).filter(Boolean);
  const renderItem=(item,pin=true)=><NavButton key={item.id} item={item} active={activeId===item.id}
    onNavigate={onNavigate} onDone={close} isFavorite={favorites.includes(item.id)} onToggleFavorite={onToggleFavoriteFavorite} showPin={pin}/>;
  function onToggleFavoriteFavorite(id){onToggleFavorite(id);}
''',p)
    s=replace_once(s,"<aside className={`sidebar ccfs-grouped-sidebar ${open?'sidebar-open':''}`}>",
      "<aside className={`sidebar ccfs-grouped-sidebar ${open?'sidebar-open':''} ${compact?'ccfs-nav-compact':''}`}>",p)
    key='    <nav className="navigation ccfs-grouped-nav" aria-label="Main navigation">'
    s=replace_once(s,key,'''    <label className="ccfs-nav-search"><Search size={15} aria-hidden="true"/>
      <input type="search" aria-label="Cari halaman" placeholder="Cari halaman…" value={query} onChange={e=>setQuery(e.target.value)}/>
      {query && <button type="button" aria-label="Hapus pencarian" onClick={()=>setQuery('')}><X size={14}/></button>}
    </label>
    <nav className="navigation ccfs-grouped-nav" aria-label="Main navigation">
      {!query && showFavorites && pinned.length>0 && <div className="ccfs-nav-shortcuts" aria-label="Halaman favorit">
        <div className="nav-label"><Star size={12}/> FAVORITES</div>{pinned.map(item=>renderItem(item,false))}
      </div>}
      {!query && showRecent && recent.length>0 && <div className="ccfs-nav-shortcuts" aria-label="Halaman terakhir">
        <div className="nav-label"><Clock3 size={12}/> RECENT</div>{recent.map(item=>renderItem(item,false))}
      </div>}
      {query && !filtered.length && <p className="ccfs-nav-empty">Tidak ada halaman yang sesuai.</p>}
''',p)
    old='''      {GROUPS.map(group=><div className="ccfs-nav-group" key={group.id}>
        <div className="nav-label">{group.label}</div>
        {items.filter(item=>item.group===group.id).map(item=><NavButton key={item.id} item={item}
          active={activeId===item.id} onNavigate={onNavigate} onDone={close}/>) }
      </div>)}'''
    new='''      {GROUPS.map(group=>{
        const entries=filtered.filter(item=>item.group===group.id);
        return entries.length ? <div className="ccfs-nav-group" key={group.id}>
          <div className="nav-label">{group.label}</div>
          {entries.map(item=>renderItem(item))}
        </div> : null;
      })}'''
    s=replace_once(s,old,new,p)
    return s

def modify_shell(s):
    p=CHANGES[1]
    if MARK in s:return s
    s=replace_once(s,'import { NAV_ITEMS } from "./navigation.js";', 'import { NAV_ITEMS } from "./navigation.js";\nimport {normalizeFavorites,toggleFavorite,recordRecent,readRecents,saveRecents} from "../features/navigation/navigationPrefs.mjs"; // '+MARK,p)
    anchor='  const [persistentStorage] = useState(() => storageService.isPersistent());'
    s=replace_once(s,anchor,anchor+'''
  const navIds=NAV_ITEMS.map(item=>item.id);
  const navStorage=()=>{try{return window.sessionStorage;}catch{return null;}};
  const [recentPages,setRecentPages]=useState(()=>readRecents(navStorage(),navIds));
  useEffect(()=>{
    const current=readRecents(navStorage(),navIds);
    const next=recordRecent(current,route.id,navIds);
    saveRecents(navStorage(),next,navIds);
    setRecentPages(next);
  },[route.id]);
''',p)
    s=replace_once(s,'        profileName={prefs.displayName}', '''        profileName={prefs.displayName}
        favorites={normalizeFavorites(prefs.sidebarFavorites,navIds)}
        onToggleFavorite={id=>updateSetting('sidebarFavorites',toggleFavorite(prefs.sidebarFavorites,id,navIds))}
        recentPages={recentPages}
        compact={prefs.sidebarCompact === true}
        showRecent={prefs.sidebarShowRecent !== false}
        showFavorites={prefs.sidebarShowFavorites !== false}''',p)
    return s

def modify_settings(s):
    p=CHANGES[2]
    if MARK in s:return s
    anchor='''        <Row title="Start page" description="Halaman yang dibuka pertama kali.">'''
    block='''        {/* CCFS_PHASE_6_3_NAVIGATION: preference-only controls; favorites managed with stars in sidebar. */}
        <Row title="Compact sidebar" description="Perkecil jarak antarhalaman tanpa menyembunyikan nama fitur.">
          <Toggle checked={prefs.sidebarCompact === true} onChange={v=>updateSetting('sidebarCompact',v)} label="Compact sidebar" />
        </Row>
        <Row title="Favorite pages" description="Tampilkan halaman berbintang di atas navigasi. Kelola favorit dengan ikon bintang di sidebar.">
          <Toggle checked={prefs.sidebarShowFavorites !== false} onChange={v=>updateSetting('sidebarShowFavorites',v)} label="Show favorite pages" />
        </Row>
        <Row title="Recently visited" description="Tampilkan maksimal lima halaman terakhir dalam sesi tab ini. Tidak disinkronkan ke akun.">
          <Toggle checked={prefs.sidebarShowRecent !== false} onChange={v=>updateSetting('sidebarShowRecent',v)} label="Show recently visited" />
        </Row>
        <Row title="Reset favorites" description="Menghapus hanya daftar favorit, tidak mengubah data workspace.">
          <button className="secondary-button" type="button" onClick={()=>updateSetting('sidebarFavorites',[])}>Kosongkan favorit</button>
        </Row>
'''
    return replace_once(s,anchor,block+anchor,p)

def modify_config(s):
    p=CHANGES[3]
    if MARK in s:return s
    anchor='  motionPreset: "smooth", // CCFS_UX_EXPERIENCE_610'
    return replace_once(s,anchor,anchor+'''
  sidebarFavorites: [], // CCFS_PHASE_6_3_NAVIGATION
  sidebarCompact: false,
  sidebarShowFavorites: true,
  sidebarShowRecent: true,''',p)

MODIFIERS={CHANGES[0]:modify_sidebar,CHANGES[1]:modify_shell,CHANGES[2]:modify_settings,CHANGES[3]:modify_config}

def run(project,check):
    root=Path(project).resolve()
    if not (root/'package.json').is_file():raise Blocked('CCFS package.json not found')
    updates={}; originals={}
    for rel,transform in MODIFIERS.items():
        target=root/rel
        if not target.is_file():raise Blocked('File missing: '+rel)
        raw=target.read_bytes()
        if b'\0' in raw:raise Blocked('Binary file: '+rel)
        try:src=raw.decode('utf-8-sig')
        except UnicodeDecodeError:raise Blocked('Not UTF-8: '+rel)
        nl='\r\n' if b'\r\n' in raw else '\n'
        out=transform(src.replace('\r\n','\n'))
        if nl=='\r\n':out=out.replace('\n','\r\n')
        new=out.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8')
        if new!=raw:updates[rel]=new; originals[rel]=raw
    additions={}
    for rel in ADDS:
        source=PAYLOAD/rel;dst=root/rel
        if not source.is_file():raise Blocked('Payload missing: '+rel)
        if dst.exists():
            if not dst.is_file() or dst.read_bytes()!=source.read_bytes():raise Blocked('Local file exists with different content: '+rel)
        else:additions[rel]=source
    print('Source updates:',len(updates),'New files:',len(additions))
    if check:print('CHECK OK - no files modified');return
    if not updates and not additions:print('INSTALL OK - already installed');return
    backup=root/'.ccfs-backups'/('phase6-3-navigation-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True,exist_ok=False)
    wrote=[]
    try:
        for rel,raw in originals.items():
            dest=backup/rel;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(raw)
        for rel,new in updates.items():
            (root/rel).write_bytes(new);wrote.append(rel)
        for rel,source in additions.items():
            dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(source,dest);wrote.append(rel)
    except Exception:
        for rel in wrote:
            if rel in originals:(root/rel).write_bytes(originals[rel])
            else:(root/rel).unlink(missing_ok=True)
        raise
    print('INSTALL OK');print('Backup:',backup)
    print('Tests: node --test checks/ux.navigation.spec.mjs; npm run build; npm run lint')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project');parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    try:run(args.project,args.check)
    except Blocked as ex:print('INSTALL BLOCKED:',ex);raise SystemExit(2)
