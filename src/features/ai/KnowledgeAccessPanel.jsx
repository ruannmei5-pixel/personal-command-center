// CCFS_PHASE_5_4_3: Permissions refresh the picker immediately after saving.
import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import './knowledge-access.css';
const ROOT = '/api/sync/ai/permissions';
const SOURCES = [
  ['tasks','Tasks & Projects','Tugas dan proyek pribadi'],
  ['notes','Notes','Catatan pribadi'],
  ['configs','Configuration Library','Referensi konfigurasi jaringan'],
  ['topologies','Network Topologies','Dokumentasi topologi jaringan'],
];
const DEFAULTS = { tasks:false, notes:false, configs:false, topologies:false };
async function request(method, body) {
  const r = await fetch(ROOT, { method, credentials:'same-origin', cache:'no-store',
    headers:{'X-CCFS-Client':'1',...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined });
  const data = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(r.status===401 ? 'Login akun CCFS dahulu.' : data.error || `HTTP ${r.status}`);
  return data;
}
export default function KnowledgeAccessPanel(){
  const [permissions,setPermissions] = useState(DEFAULTS);
  const [revision,setRevision] = useState(0);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [dirty,setDirty] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const reload = useCallback(async()=>{
    setLoading(true);setError('');setNotice('');
    try { const data=await request('GET');setPermissions(data.permissions);setRevision(data.revision);setDirty(false); }
    catch(e){setError(e.message)}finally{setLoading(false)}
  },[]);
  useEffect(()=>{reload()},[reload]);
  async function save(){
    setSaving(true);setError('');setNotice('');
    try { const result = await request('PUT',{permissions,revision});setRevision(result.revision);setPermissions(result.permissions);setDirty(false);setNotice('Izin berhasil disimpan. Sumber yang diizinkan dapat dicari atas permintaan; kirim ke AI hanya setelah persetujuan.');window.dispatchEvent(new Event('ccfs:knowledge-permissions-updated')); }
    catch(e){setError(e.message)}finally{setSaving(false)}
  }
  return <div className="ccfs-knowledge-panel">
    <div className="ccfs-knowledge-heading"><ShieldCheck size={18}/><strong>Knowledge Access</strong></div>
    <p className="ccfs-knowledge-desc">Pilih sumber data yang boleh dipertimbangkan saat retrieval tersedia di fase berikutnya. Smart Retrieval dapat mencari Tasks, Notes, dan Configuration Library yang diizinkan. Cuplikan hanya dikirim ke cloud setelah kamu memilih dan menyetujuinya untuk pesan tertentu.</p>
    {SOURCES.map(([id,name,detail])=><label className="ccfs-knowledge-choice" key={id}>
      <span><strong>{name}</strong><small>{detail}</small></span>
      <input type="checkbox" checked={Boolean(permissions[id])} disabled={loading||saving||Boolean(error && !dirty)}
       onChange={e=>{setPermissions(p=>({...p,[id]:e.target.checked}));setDirty(true);setNotice('')}} aria-label={`Allow ${name}`}/>
    </label>)}
    <div className="ccfs-knowledge-actions"><button type="button" className="primary-button" onClick={save} disabled={!dirty||loading||saving}>{saving?'Saving…':'Save permissions'}</button>
    <button type="button" className="secondary-button" onClick={reload} disabled={loading||saving} aria-label="Reload permissions"><RefreshCw size={15}/> Reload</button></div>
    {error&&<p role="alert" className="ccfs-knowledge-error">{error}</p>}
    {notice&&<p role="status" className="ccfs-knowledge-success">{notice}</p>}
    <p className="ccfs-knowledge-status">Retrieval status: <strong>ON-DEMAND (Phase 5.4.3) · Tasks, Notes &amp; Configuration Library</strong></p>
  </div>;
}
