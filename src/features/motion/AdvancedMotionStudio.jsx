import {useState} from 'react';
import {Sparkles,RotateCcw,Play} from 'lucide-react';
import {EFFECTS,normalizeStudio,studioPolicy} from './motionStudio.mjs';
export default function AdvancedMotionStudio({prefs,updateSetting,mode}){
 const [replay,setReplay]=useState(0);
 const s=normalizeStudio(prefs.motionStudio),policy=studioPolicy(s);
 const update=patch=>{updateSetting('motionStudio',normalizeStudio({...s,...patch}));setReplay(x=>x+1);};
 const blocked=mode==='off';
 return <section className="m35-studio" aria-label="Advanced Motion Studio">
  <header><Sparkles size={20}/><div><h3>Advanced Motion Studio</h3><p>Kecepatan, intensitas dan kontrol efek visual CCFS.</p></div></header>
  <div className="m35-sliders">
   <label>Animation speed <output>{s.speed}%</output><input type="range" min="50" max="150" step="5" value={s.speed} onChange={e=>update({speed:Number(e.target.value)})}/><small>50% lebih lambat · 150% lebih cepat</small></label>
   <label>Visual intensity <output>{s.intensity}%</output><input type="range" min="0" max="100" step="5" value={s.intensity} onChange={e=>update({intensity:Number(e.target.value)})}/><small>Intensitas highlight, jarak dan cahaya dekoratif</small></label>
  </div>
  <label className="m35-effect"><input type="checkbox" checked={s.performance} onChange={e=>update({performance:e.target.checked})}/><span><strong>Performance mode</strong><small>Hentikan ambient, spotlight dan interpolasi angka. Tidak mengubah data.</small></span></label>
  <div className="m35-effects">{EFFECTS.map(({id,label,description})=><label className="m35-effect" key={id}><input type="checkbox" checked={s.effects[id]} onChange={e=>update({effects:{...s.effects,[id]:e.target.checked}})}/><span><strong>{label}</strong><small>{description}{s.effects[id]&&!policy.effects[id]?' · Paused by another setting':''}</small></span></label>)}</div>
  <div className="m35-preview" data-motion-mode={mode} data-m35-preview={blocked||!policy.effects.page?'off':'on'}>
   <div className="m35-preview-cards" key={replay}>{['Overview','Engineering','Intelligence'].map((label,i)=><div key={label} className="m35-preview-card" style={{'--m35-preview-index':i}}><i aria-hidden="true"/><strong>{label}</strong><small>Motion preview</small></div>)}</div>
   <p>{blocked?'Animation Off — preview static':`${mode} · ${s.speed}% speed · ${s.intensity}% intensity`} · OS reduced motion respected</p>
   <button className="secondary-button" type="button" disabled={blocked||!policy.effects.page} onClick={()=>setReplay(v=>v+1)}><Play size={14}/> Replay</button>
  </div>
  <button className="secondary-button" type="button" onClick={()=>update(normalizeStudio(null))}><RotateCcw size={14}/> Reset advanced effects</button>
  <p>Preferensi disimpan melalui Settings. Mode global Off, Reduce motion dan mode per halaman tetap diutamakan.</p>
 </section>;
}
