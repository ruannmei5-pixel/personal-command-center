import {useState,useRef,useEffect} from 'react';
import {GripVertical,ArrowUp,ArrowDown,SlidersHorizontal,Check} from 'lucide-react';
import {normalizeWidgets, WIDGET_CATALOG} from './widgetModel.js';
import {moveVisible,adjacentVisible} from './layoutModel.mjs';
import './dashboard-layout.css';
export default function DashboardLayout({state,cards,setWidgets}){
  const [editing,setEditing]=useState(false),[over,setOver]=useState(null),[notice,setNotice]=useState('');
  const source=useRef(null);
  function clear(){source.current=null;setOver(null);}
  useEffect(()=>{if(!editing)return;const escape=e=>{if(e.key==='Escape'){setEditing(false);source.current=null;setOver(null);}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[editing]);
  const ids=['welcome',...state.order.filter(id=>id!=='welcome')].filter(id=>state.enabled[id]);
  const label=id=>WIDGET_CATALOG.find(w=>w.id===id)?.label||id;
  function move(id,target){if(!target||typeof setWidgets!=='function')return;
    setWidgets(items=>{const current=normalizeWidgets(items.find(item=>item.id==='dashboard'));const next=moveVisible(current,id,target);return next===current?items:[...items.filter(item=>item.id!=='dashboard'),next];});
    setNotice(`${label(id)}: layout change requested.`);
  }
  return <section className={`dl-workspace ${editing?'dl-editing':''}`}>
    <header className="dl-toolbar"><div><strong>Dashboard layout</strong><small>{editing?'Drag a handle or use arrows to reorder visible widgets. Welcome stays at the top.':'Personal workspace · repository-backed layout'}</small></div><button type="button" className={editing?'primary-button':'secondary-button'} disabled={typeof setWidgets!=='function'} aria-pressed={editing} onClick={()=>{clear();setEditing(v=>!v);setNotice('');}}>{editing?<Check size={16}/>:<SlidersHorizontal size={16}/>} {editing?'Done':'Edit layout'}</button></header>
    {editing&&<p className="dl-notice" role="status">{notice||'Changes are sent to the existing widget repository automatically.'}</p>}
    <div className="wm-card-grid">{ids.map(id=>{const movable=editing&&id!=='welcome';return <div key={id} className={`wm-widget ${['welcome','stats','quick'].includes(id)?'wm-wide':''} ${movable?'dl-movable':''} ${over===id?'dl-target':''}`} onDragOver={e=>{if(movable&&source.current&&source.current!==id){e.preventDefault();e.dataTransfer.dropEffect='move';setOver(id);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOver(v=>v===id?null:v);}} onDrop={e=>{if(!movable||!source.current)return;e.preventDefault();move(source.current,id);clear();}}>
      {movable&&<div className="dl-handlebar"><button type="button" className="dl-grip" draggable aria-label={`Drag ${label(id)}`} onDragStart={e=>{source.current=id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);}} onDragEnd={clear}><GripVertical size={18}/></button><span>{label(id)}</span><button type="button" className="icon-button" aria-label={`Move ${label(id)} up`} disabled={!adjacentVisible(state,id,-1)} onClick={()=>move(id,adjacentVisible(state,id,-1))}><ArrowUp size={15}/></button><button type="button" className="icon-button" aria-label={`Move ${label(id)} down`} disabled={!adjacentVisible(state,id,1)} onClick={()=>move(id,adjacentVisible(state,id,1))}><ArrowDown size={15}/></button></div>}
      {cards[id]}</div>;})}</div>
  </section>;
}
