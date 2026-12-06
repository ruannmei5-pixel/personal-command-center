import { useMemo, useState } from 'react';
import { CheckCircle2, GitBranch, ShieldCheck } from 'lucide-react';
import { applyWorkflowApproved, localToday, workflowSuggestions } from './workflowRules.mjs';
import './workflow-automation.css';

/** Rule-based workflow: no AI API calls or background automation. Every edit requires explicit confirmation. */
export default function WorkflowAutomation({tasks = [],setTasks}) {
  const [windowDays,setWindowDays] = useState(3);
  const [selected,setSelected] = useState([]);
  const [notice,setNotice] = useState('');
  const [review,setReview] = useState(null);
  const today = localToday();
  const proposals = useMemo(()=>workflowSuggestions(tasks,today,windowDays),[tasks,today,windowDays]);
  const proposalMap = useMemo(()=>new Map(proposals.map(p=>[p.id,p])),[proposals]);
  const selectedItems = selected.map(id=>proposalMap.get(id)).filter(Boolean);
  function changeWindow(value) {setWindowDays(Number(value));setSelected([]);setReview(null);setNotice('');}
  function toggle(id,checked) {setSelected(prev=>checked?[...new Set([...prev,id])]:prev.filter(x=>x!==id));setReview(null);setNotice('');}
  function startReview() {
    if (!selectedItems.length) {setNotice('Pilih minimal satu tugas.');return;}
    setReview({today, proposals:selectedItems, ids:selectedItems.map(x=>x.id)});
    setNotice('');
  }
  function confirmApply() {
    if (!review || !review.ids.length || typeof setTasks !== 'function') return;
    const fresh = review.ids.every(id=>{
      const old = review.proposals.find(p=>p.id===id);
      const current = proposalMap.get(id);
      return old && current && old.signature===current.signature && old.remaining===current.remaining;
    });
    if (!fresh || today!==review.today) {setReview(null);setSelected([]);setNotice('Data berubah. Periksa ulang usulan sebelum menerapkan.');return;}
    if (!window.confirm(`Konfirmasi perubahan prioritas ${review.ids.length} tugas menjadi High? Tidak ada tugas yang dibuat, diselesaikan, atau dihapus.`)) return;
    const stamp = new Date().toISOString();
    // Revalidates against the latest collection in the functional setter, atomically.
    setTasks(previous=>applyWorkflowApproved(previous,review.proposals,review.ids,review.today,stamp,()=>crypto.randomUUID()).tasks);
    setReview(null);setSelected([]);
    setNotice('Permintaan perubahan diproses. Periksa prioritas Tasks dan indikator penyimpanan CCFS. Jika data berubah bersamaan, perubahan ditolak.');
  }
  return <details className="ccfs-workflow" aria-label="Workflow Automation 5.5.5">
    <summary><GitBranch size={17}/><strong>Workflow Automation · Manual Approval</strong><span>5.5.5 · aturan lokal</span></summary>
    <div className="ccfs-workflow-body">
      <p><ShieldCheck size={15}/> <span><strong>Tidak otomatis.</strong> Sistem hanya mengusulkan prioritas High untuk tugas aktif dengan deadline dekat/terlewat. Bukan analisis model AI. Tidak ada data dikirim ke provider.</span></p>
      <label>Jendela deadline <select value={windowDays} onChange={e=>changeWindow(e.target.value)}>{[0,1,3,7].map(n=><option key={n} value={n}>{n===0?'Hari ini dan terlambat':`${n} hari ke depan + terlambat`}</option>)}</select></label>
      <div className="ccfs-workflow-meta">{proposals.length} usulan · maksimal 30 · tidak dipilih secara otomatis</div>
      {!proposals.length?<p>Belum ada tugas yang perlu diusulkan naik prioritas.</p>:<div className="ccfs-workflow-list">{proposals.map(item=><label key={item.id} className="ccfs-workflow-item"><input type="checkbox" checked={selected.includes(item.id)} onChange={e=>toggle(item.id,e.target.checked)}/><span><strong>{item.title}</strong><small>{item.reason} · {item.deadline} · {item.from} → High{item.project?` · ${item.project}`:''}</small></span></label>)}</div>}
      <button type="button" className="secondary-button" disabled={!selectedItems.length||!!review} onClick={startReview}>Review {selectedItems.length} perubahan</button>
      {review&&<div className="ccfs-workflow-confirm"><strong>Review terakhir</strong><p>{review.ids.length} tugas akan berubah prioritasnya menjadi High; status, deadline, dan isi tugas tetap.</p><div className="ccfs-workflow-actions"><button type="button" className="primary-button" onClick={confirmApply}><CheckCircle2 size={15}/> Konfirmasi & terapkan</button><button type="button" className="secondary-button" onClick={()=>setReview(null)}>Batal</button></div></div>}
      {notice&&<p role="status" className="ccfs-workflow-notice">{notice}</p>}
      <small>Jika tugas berubah sejak preview dibuat, batch ditolak. Perubahan disimpan melalui repository Tasks yang sudah ada; pastikan tidak muncul peringatan gagal menyimpan.</small>
    </div>
  </details>;
}
