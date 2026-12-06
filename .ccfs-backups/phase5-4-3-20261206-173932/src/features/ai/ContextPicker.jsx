// CCFS_PHASE_5_4_4 — source review and attachment receipts
import { useEffect, useState } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import './context-picker.css';
const ROOT='/api/sync/ai';
async function request(path, options={}){
 const r=await fetch(ROOT+path,{credentials:'same-origin',cache:'no-store',headers:{'X-CCFS-Client':'1',...(options.body?{'Content-Type':'application/json'}:{})},...options});
 const data=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(data.error||`HTTP ${r.status}`);
 return data;
}
export default function ContextPicker({query,disabled,onApprove,approval}){
 const [permissions,setPermissions]=useState(null),[sources,setSources]=useState(['tasks','notes']);
 const [found,setFound]=useState([]),[picked,setPicked]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;request('/permissions').then(x=>{if(active)setPermissions(x.permissions)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 const eligible=['tasks','notes'].filter(k=>permissions?.[k]);
 async function search(){
  if(!query.trim()||query.trim().length<2){setError('Tulis pertanyaan minimal 2 karakter sebelum mencari konteks.');return;}
  const allowed=sources.filter(s=>eligible.includes(s));
  if(!allowed.length){setError('Aktifkan Tasks atau Notes pada Knowledge Access dan simpan izinnya terlebih dahulu.');return;}
  setBusy(true);setError('');setFound([]);setPicked([]);onApprove(null);
  try{const value=await request('/context/search',{method:'POST',body:JSON.stringify({query:query.trim(),sources:allowed})});setFound(value.results||[])}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 function choose(item,checked){const key=`${item.collection}:${item.recordId}`;setPicked(old=>checked?[...old,key].slice(0,3):old.filter(x=>x!==key));onApprove(null)}
 function approve(){const selected=found.filter(x=>picked.includes(`${x.collection}:${x.recordId}`));onApprove({query:query.trim(),items:selected.map(x=>({collection:x.collection,recordId:x.recordId,digest:x.digest})),preview:selected.map(x=>({collection:x.collection,recordId:x.recordId,title:x.title,snippet:x.snippet}))});}
 return <div className="ccfs-context-picker">
  <div className="ccfs-context-heading"><ShieldCheck size={17}/><strong>Smart Context · Tasks & Notes</strong></div>
  <p>Pencarian hanya pada data akun yang sudah tersinkron. Tidak ada data yang dikirim ke provider saat mencari. Pilih maksimal 3 sumber, lalu setujui sebelum mengirim chat.</p>
  <div className="ccfs-context-source-row">{['tasks','notes'].map(id=><label key={id}><input type="checkbox" checked={sources.includes(id)} disabled={!eligible.includes(id)||busy||disabled} onChange={e=>setSources(old=>e.target.checked?[...old,id]:old.filter(x=>x!==id))}/>{id==='tasks'?'Tasks':'Notes'} {!eligible.includes(id)?'(izin OFF)':''}</label>)}
  <button type="button" className="secondary-button" onClick={search} disabled={disabled||busy||!eligible.length}><Search size={14}/> Cari konteks</button></div>
  {error&&<p className="ccfs-context-error" role="alert">{error}</p>}
  {found.length===0&&!busy&&<p className="ccfs-context-hint">Hasil relevan akan muncul di sini setelah pencarian. Data lokal yang belum disinkronkan tidak termasuk.</p>}
  {busy&&<p role="status">Mencari sumber relevan…</p>}
  {found.length>0&&<div className="ccfs-context-results">{found.map(item=>{const id=`${item.collection}:${item.recordId}`;return <label key={id} className="ccfs-context-result"><input type="checkbox" checked={picked.includes(id)} disabled={disabled||(!picked.includes(id)&&picked.length>=3)} onChange={e=>choose(item,e.target.checked)}/><span><strong>{item.title}</strong><small>{item.collection} · {item.recordId}</small><span>{item.snippet||'(Tanpa deskripsi)'}</span></span></label>})}</div>}
  {found.length>0&&<div className="ccfs-context-approval"><button type="button" className="primary-button" disabled={disabled||picked.length===0} onClick={approve}>Setujui {picked.length} sumber untuk pesan ini</button>{approval?.query===query.trim()&&<span role="status">Disetujui: {approval.items.length} sumber. Klik Send untuk mengirim konteks.</span>}</div>}
 </div>;
}
