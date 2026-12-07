import AdvancedMotionStudio from './AdvancedMotionStudio.jsx'; // CCFS_MOTION_V35
import { useState } from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import { MOTION_PAGES, MODES, normalizeMode, normalizeOverrides, effectiveMotion, setMotionOverride } from './motionModel.mjs';
export default function MotionSettings({prefs,updateSetting}){
 const [page,setPage]=useState('overview');
 const [replay,setReplay]=useState(0);
 const selected=MOTION_PAGES.find(p=>p.key===page)||MOTION_PAGES[0];
 const overrides=normalizeOverrides(prefs.motionOverrides);
 const mode=effectiveMotion(prefs,selected.id);
 const globalOff=normalizeMode(prefs.motionPreset)==='off'||prefs.reduceMotion===true;
 return <details className="mx-settings" open>
  <summary><Activity size={17}/> <strong>Per-page motion</strong><small>{Object.keys(overrides).length} custom</small></summary>
  <p>Pilih animasi ikon, panel, dan konten tiap halaman. Inherit mengikuti Animation style global. Off dan Reduce motion global selalu diutamakan. Preview juga menghormati Reduce motion.</p>
  <div className="mx-setting-grid">
   <label>Halaman<select value={page} onChange={e=>{setPage(e.target.value);setReplay(v=>v+1);}}>{MOTION_PAGES.map(p=><option key={p.key} value={p.key}>{p.label}</option>)}</select></label>
   <label>Animation mode<select value={overrides[page]||'inherit'} onChange={e=>{updateSetting('motionOverrides',setMotionOverride(overrides,page,e.target.value));setReplay(v=>v+1);}}><option value="inherit">Inherit (global)</option>{MODES.map(m=><option key={m} value={m}>{m[0].toUpperCase()+m.slice(1)}</option>)}</select></label>
  </div>
  <div className="mx-preview" data-motion-page={page} data-motion-mode={mode}>
   <div key={`${page}-${mode}-${replay}`} className="mx-preview-icon"><Activity size={24}/></div>
   <div><strong key={`${page}-${mode}-${replay}`} className="mx-preview-title">{selected.effect}</strong><small>{globalOff?'Global motion disabled':`${selected.label} · ${mode}`} · OS reduced motion respected</small></div>
   <button type="button" className="secondary-button" onClick={()=>setReplay(v=>v+1)} disabled={mode==='off'}>Replay</button>
   <div className="m21-preview-grid" key={`cards-${page}-${mode}-${replay}`} aria-hidden="true">
    {['Panel','Statistics','Content'].map(label=><div key={label} className="m21-preview-card"><span>{label}</span><i/><i/></div>)}
   </div>
  </div>
  <div className="m31-demo" data-motion-mode={mode}>
   {/* CCFS_MOTION_V31 */}
   <strong>Interactive Motion 3.1</strong>
   <p>Normal: ripple. Smooth: ripple dan highlight. Modern: spotlight mengikuti mouse, highlight dan lift shortcut.</p>
   <div className="m31-demo-card"><strong>Hover untuk melihat efek</strong><button type="button" className="m31-demo-button">Coba ripple</button></div>
   <p>Efek mengikuti mode halaman. Global Off dan Reduce Motion tetap diutamakan.</p>
  </div>
  <AdvancedMotionStudio prefs={prefs} updateSetting={updateSetting} mode={mode}/>
  <details className="m21-page-list"><summary>Semua 18 halaman</summary><div>{MOTION_PAGES.map(p=><button type="button" key={p.key} className="secondary-button" aria-pressed={page===p.key} onClick={()=>{setPage(p.key);setReplay(v=>v+1);}}>{p.label}<small>{overrides[p.key]||'inherit'}</small></button>)}</div></details>
  <button type="button" className="secondary-button" onClick={()=>{updateSetting('motionOverrides',{});setReplay(v=>v+1);}} disabled={!Object.keys(overrides).length}><RotateCcw size={14}/> Reset semua override</button>
 </details>;
}
