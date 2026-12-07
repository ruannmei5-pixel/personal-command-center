import { useMemo, useState } from 'react';
import { ClipboardCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import { localDay, safeReadRules } from './ruleBuilder.mjs';
import { candidates, createReview, validateReview, commitReview } from './workflowQueue.mjs';
import './workflow-queue.css';
const storage = () => { try { return window.localStorage; } catch { return null; } };
const readRules = () => { const db=storage(); return db ? safeReadRules(db) : []; };
/** Explicit approval only. Uses Task History for the same audit semantics as the existing Rule Builder. */
export default function WorkflowQueuePanel({tasks=[],setTasks,dataStatus='loading'}) {
  const [rules,setRules]=useState(readRules);
  const [ruleId,setRuleId]=useState('');
  const [today,setToday]=useState(localDay);
  const [selected,setSelected]=useState([]);
  const [review,setReview]=useState(null);
  const [notice,setNotice]=useState('');
  const ready=dataStatus==='ready' && Array.isArray(tasks);
  const rule=rules.find(r=>r.id===ruleId && r.enabled);
  const options=useMemo(()=>ready && rule ? candidates(tasks,rule,today) : [],[ready,tasks,rule,today]);
  const allowed=new Set(options.map(x=>x.id));
  const chosen=selected.filter(id=>allowed.has(id));
  const stale=review && !validateReview(tasks,review,rule,today);
  function reload(){setRules(readRules());setToday(localDay());setSelected([]);setReview(null);setNotice('Aturan dan waktu diperbarui. Preview sebelumnya dibatalkan.');}
  function startReview(){const value=createReview(tasks,rule,today,chosen);if(!value){setNotice('Pilihan tidak lagi valid. Muat ulang dan pilih ulang.');return;}setReview(value);setNotice('Tinjau ringkasan, lalu konfirmasi secara manual. Belum ada tugas berubah.');}
  function approve(){
    if(!ready || !review || stale || typeof setTasks!=='function'){setReview(null);setNotice('Data berubah atau tidak siap. Preview dibatalkan.');return;}
    if(!window.confirm(`Terapkan perubahan prioritas pada ${review.ids.length} tugas menjadi ${review.rule.to}? Setiap perubahan akan dicatat di Task History.`))return;
    const stamp=new Date().toISOString();
    setTasks(previous=>commitReview(previous,review,rule,today,stamp,()=>crypto.randomUUID()).tasks);
    setReview(null);setSelected([]);
    setNotice('Permintaan perubahan dikirim ke penyimpanan Tasks. Periksa Task History dan status sync untuk memastikan berhasil.');
  }
  return <section className="panel ccfs-wq" aria-label="Phase 7.2 workflow simulation and approval queue">
    <header className="ccfs-wq-header"><div><span className="eyebrow">PHASE 7.2 · SMART AUTOMATION</span><h2><ClipboardCheck size={19}/> Workflow Simulation & Approval Queue</h2><p>Trigger: deadline mendekat → condition: prioritas/project → action: usulan perubahan prioritas. Eksekusi memerlukan persetujuan.</p></div><span className="ccfs-wq-mode"><ShieldCheck size={14}/> Manual only</span></header>
    <div className="ccfs-wq-controls"><label>Workflow yang tersimpan di Rule Builder<select value={ruleId} onChange={e=>{setRuleId(e.target.value);setSelected([]);setReview(null);setNotice('');}}><option value="">Pilih workflow</option>{rules.filter(r=>r.enabled).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><button type="button" className="secondary-button" onClick={reload}><RefreshCw size={15}/> Reload rules</button></div>
    {!ready?<p role="status">Data Tasks belum siap. Tidak ada tindakan dijalankan.</p>:!rule?<p>Mulai dengan membuat aturan di Rule Builder, lalu pilih aturan aktif di sini.</p>:<>
      <div className="ccfs-wq-flow" aria-label="Workflow stages"><span>Deadline ≤ {rule.days} hari</span><span>Prioritas {rule.from} / {rule.project || 'semua project'}</span><span>Usulkan → {rule.to}</span></div>
      <p>{options.length} kandidat dapat dipilih (maksimal 20). Tidak ada kandidat yang dipilih otomatis.</p>
      <div className="ccfs-wq-list">{options.map(x=><label key={x.id}><input type="checkbox" disabled={Boolean(review)} checked={chosen.includes(x.id)} onChange={e=>{setSelected(old=>e.target.checked?[...old,x.id]:old.filter(id=>id!==x.id));setReview(null);}}/><span><strong>{x.title}</strong><small>{x.from} → {x.to} · Deadline {x.deadline}</small></span></label>)}</div>
      <div className="ccfs-wq-buttons"><button type="button" className="secondary-button" disabled={!chosen.length || Boolean(review)} onClick={startReview}>Review {chosen.length} action</button>{review && <><span role="status">{review.ids.length} action menunggu konfirmasi. {stale?'Data berubah — review tidak valid.':'Tidak ada tindakan otomatis.'}</span><button type="button" className="primary-button" disabled={Boolean(stale)} onClick={approve}>Konfirmasi & terapkan</button><button type="button" className="secondary-button" onClick={()=>setReview(null)}>Batal</button></>}</div>
    </>}
    {notice && <p className="ccfs-wq-notice" role="status">{notice}</p>}
    <p className="ccfs-wq-foot">Menjalankan aturan hanya saat kamu klik dan menyetujui. Tidak ada scheduler background, API AI, perubahan pada database schema, atau penulisan otomatis. Untuk memastikan penyimpanan, periksa status sync serta Tasks & Projects.</p>
  </section>;
}
