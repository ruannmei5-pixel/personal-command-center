import { Command, X, Star, Search, Clock3 } from 'lucide-react';
import {effectiveMotion,motionPage} from '../../features/motion/motionModel.mjs'; // CCFS_MOTION_V2
import { useState, useEffect } from 'react'; // CCFS_PHASE_6_4_RESPONSIVE
import { filterNavigation } from '../../features/navigation/navigationPrefs.mjs';
import '../../styles/navigation-personalization.css'; // CCFS_PHASE_6_3_NAVIGATION
const GROUPS=[
  {id:'workspace',label:'WORKSPACE'},
  {id:'engineering',label:'ENGINEERING'},
  {id:'intelligence',label:'INTELLIGENCE'},
  {id:'system',label:'SYSTEM'},
];
function NavButton({item,active,onNavigate,onDone,isFavorite=false,onToggleFavorite,showPin=true,motionMode}){
  const Icon=item.icon;
  return <div className="ccfs-nav-entry" data-motion-page={motionPage(item.id)} data-motion-mode={motionMode}>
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
export default function Sidebar({items,activeId,onNavigate,open,setOpen,profileName,favorites=[],onToggleFavorite=()=>{},recentPages=[],compact=false,showRecent=true,showFavorites=true,motionPrefs={}}){
  const close=()=>setOpen(false);
  useEffect(()=>{
    function onKeyDown(event){
      if(event.key==='Escape' && open){
        event.preventDefault();setOpen(false);
        window.requestAnimationFrame(()=>document.querySelector('.mobile-menu')?.focus());
      }
    }
    document.addEventListener('keydown',onKeyDown);
    return ()=>document.removeEventListener('keydown',onKeyDown);
  },[open,setOpen]); // CCFS_PHASE_6_4_RESPONSIVE

  const [query,setQuery]=useState('');
  const filtered=filterNavigation(items,query);
  const byId=new Map(items.map(item=>[item.id,item]));
  const pinned=favorites.map(id=>byId.get(id)).filter(Boolean);
  const recent=recentPages.map(id=>byId.get(id)).filter(Boolean);
  const renderItem=(item,pin=true)=><NavButton key={item.id} item={item} active={activeId===item.id}
    onNavigate={onNavigate} onDone={close} isFavorite={favorites.includes(item.id)} onToggleFavorite={onToggleFavoriteFavorite} showPin={pin} motionMode={effectiveMotion(motionPrefs,item.id)}/>;
  function onToggleFavoriteFavorite(id){onToggleFavorite(id);}

  return <aside className={`sidebar ccfs-grouped-sidebar ${open?'sidebar-open':''} ${compact?'ccfs-nav-compact':''}`}>
    <div className="brand ccfs-brand">
      <div className="brand-icon"><Command size={22}/></div>
      <div className="ccfs-brand-text"><h2>CCFS</h2><span>COMMAND CENTER FOR YOURS SELF</span></div>
      <button type="button" className="mobile-close" aria-label="Close navigation" onClick={close}><X size={20}/></button>
    </div>
    <label className="ccfs-nav-search"><Search size={15} aria-hidden="true"/>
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

      {GROUPS.map(group=>{
        const entries=filtered.filter(item=>item.group===group.id);
        return entries.length ? <div className="ccfs-nav-group" key={group.id}>
          <div className="nav-label">{group.label}</div>
          {entries.map(item=>renderItem(item))}
        </div> : null;
      })}
    </nav>
    <div className="profile ccfs-profile" aria-label="Account profile">
      <div className="avatar">{(profileName||'Y').charAt(0).toUpperCase()}</div>
      <div className="ccfs-profile-text"><strong title={profileName||'Your Workspace'}>{profileName||'Your Workspace'}</strong><span>Personal Account</span></div>
    </div>
  </aside>;
}
