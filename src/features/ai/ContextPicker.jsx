// CCFS_PHASE_5_4_5 — short server search query, full-message approval binding.
// CCFS_PHASE_5_4_4: Context approval includes the preview for user review.
// CCFS_PHASE_5_4_3: All context sources are opt-in and separately approved before sending.
import { useEffect, useState } from 'react';
import { Search, ShieldCheck, RefreshCw } from 'lucide-react';
import './context-picker.css';
const ROOT = '/api/sync/ai';
const ALL = [
  ['tasks','Tasks'],
  ['notes','Knowledge Base / Notes'],
  ['configs','Configuration Library'],
];
async function request(path, options={}) {
  const r=await fetch(ROOT+path, {credentials:'same-origin',cache:'no-store',headers:{'X-CCFS-Client':'1',...(options.body?{'Content-Type':'application/json'}:{})},...options});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(r.status===401?'Silakan login kembali melalui Account.':data.error||`HTTP ${r.status}`);
  return data;
}
export default function ContextPicker({query,disabled,onApprove,approval}) {
  const [permissions,setPermissions]=useState(null);
  const [sources,setSources]=useState(['tasks','notes']);
  const [found,setFound]=useState([]);
  const [picked,setPicked]=useState([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [searched,setSearched]=useState(false);
  const [searchedQuery,setSearchedQuery]=useState('');
  const [searchTerm,setSearchTerm]=useState('');
  async function refreshAccess(){
    try{const x=await request('/permissions');setPermissions(x.permissions);setError('');}
    catch(e){setError(e.message);}
  }
  useEffect(()=>{
    let active=true;
    request('/permissions').then(x=>{if(active)setPermissions(x.permissions)}).catch(e=>{if(active)setError(e.message)});
    const update=()=>refreshAccess();
    window.addEventListener('ccfs:knowledge-permissions-updated',update);
    return()=>{active=false;window.removeEventListener('ccfs:knowledge-permissions-updated',update)};
  },[]);
  const eligible=ALL.map(([id])=>id).filter(k=>permissions?.[k]===true);
  const activeSources=sources.filter(s=>eligible.includes(s));
  async function search(){
    const goalMatch = /^Tujuan:\s*(.+)$/m.exec(query);
    const q = (searchTerm.trim() || goalMatch?.[1]?.trim() || query.trim()).slice(0,300);
    if(q.length<2){setError('Tulis pertanyaan minimal 2 karakter sebelum mencari konteks.');return;}
    if(!activeSources.length){setError('Aktifkan dan simpan izin sumber pada Knowledge Access terlebih dahulu.');return;}
    setBusy(true);setError('');setFound([]);setPicked([]);setSearched(false);setSearchedQuery(query.trim());onApprove(null);
    try{const x=await request('/context/search',{method:'POST',body:JSON.stringify({query:q,sources:activeSources})});setFound(x.results||[]);setSearched(true);}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  function choose(item,checked){
    const key=`${item.collection}:${item.recordId}`;
    setPicked(old=>checked ? [...old,key].slice(0,3) : old.filter(x=>x!==key));
    onApprove(null);
  }
  function approve(){
    if(searchedQuery!==query.trim()){setError('Pertanyaan berubah; cari konteks kembali.');return;}
    const selected=found.filter(x=>picked.includes(`${x.collection}:${x.recordId}`));
    if(!selected.length)return;
    onApprove({query:query.trim(),items:selected.map(x=>({collection:x.collection,recordId:x.recordId,digest:x.digest})),preview:selected.map(x=>({collection:x.collection,recordId:x.recordId,title:x.title,snippet:x.snippet}))});
    setError('');
  }
  return <div className="ccfs-context-picker">
    <div className="ccfs-context-heading"><ShieldCheck size={17}/><strong>Smart Context · Tasks, Knowledge Base &amp; Configs</strong></div>
    <p>Hanya mencari data akun yang sudah disinkronkan. Pilih maksimal 3 cuplikan, periksa isinya, lalu setujui untuk satu pesan. Konfigurasi mungkin mengandung informasi sensitif: periksa cuplikan meskipun sudah disamarkan sebagian.</p>
    <label className="ccfs-context-search-keywords">Kata kunci pencarian (opsional; maksimal 300 karakter)<input type="text" maxLength={300} value={searchTerm} placeholder="Contoh: OSPF area, VLAN, tugas jaringan" disabled={disabled||busy} onChange={e=>{setSearchTerm(e.target.value);setFound([]);setPicked([]);onApprove(null);setSearched(false);}} /></label>
    <div className="ccfs-context-source-row">
      {ALL.map(([id,label])=><label key={id}><input type="checkbox" checked={sources.includes(id)} disabled={!eligible.includes(id)||busy||disabled} onChange={e=>{setSources(old=>e.target.checked?[...old,id]:old.filter(x=>x!==id));setFound([]);setPicked([]);onApprove(null);setSearched(false)}}/>{label} {!eligible.includes(id)?'(izin OFF)':''}</label>)}
      <button type="button" className="secondary-button" disabled={disabled||busy} onClick={refreshAccess} title="Perbarui izin dari server"><RefreshCw size={13}/> Izin</button>
      <button type="button" className="secondary-button" onClick={search} disabled={disabled||busy||!activeSources.length}><Search size={14}/> Cari konteks</button>
    </div>
    {error&&<p className="ccfs-context-error" role="alert">{error}</p>}
    {busy&&<p role="status">Mencari sumber yang relevan…</p>}
    {searched&&found.length===0&&<p className="ccfs-context-hint">Tidak ada hasil pada data yang telah disinkronkan. Periksa Sync Center dan kata kunci.</p>}
    {!searched&&!busy&&<p className="ccfs-context-hint">Hasil relevan akan muncul setelah pencarian. Data lokal yang belum tersinkron tidak termasuk.</p>}
    {found.length>0&&<div className="ccfs-context-results">{found.map(item=>{
      const id=`${item.collection}:${item.recordId}`;
      return <label key={id} className="ccfs-context-result"><input type="checkbox" checked={picked.includes(id)} disabled={disabled||(!picked.includes(id)&&picked.length>=3)} onChange={e=>choose(item,e.target.checked)}/><span><strong>{item.title}</strong><small>{item.collection} · {item.recordId}</small><span>{item.snippet||'(Tidak ada cuplikan)'}</span></span></label>
    })}</div>}
    {found.length>0&&<div className="ccfs-context-approval"><button type="button" className="primary-button" disabled={disabled||picked.length===0||searchedQuery!==query.trim()} onClick={approve}>Setujui {picked.length} sumber untuk pesan ini</button>{approval?.query===query.trim()&&<span role="status">Disetujui: {approval.items.length} sumber. Klik Send untuk mengirim cuplikan ke provider.</span>}</div>}
  </div>;
}
