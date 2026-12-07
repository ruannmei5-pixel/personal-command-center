import { useMemo, useState } from 'react';
import { ClipboardList, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { auditSummary, exportAuditCsv, extractAuditEvents, filterAuditEvents } from './automationAudit.mjs';
import './automation-audit.css';

const utcNow = () => new Date().toISOString();
function downloadCsv(rows) {
  const url = URL.createObjectURL(new Blob([exportAuditCsv(rows)], {type:'text/csv;charset=utf-8'}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `ccfs-automation-audit-${utcNow().slice(0,10)}.csv`;
  document.body.appendChild(anchor);
  try { anchor.click(); } finally { anchor.remove(); URL.revokeObjectURL(url); }
}

/** Task history read-only snapshot. No network requests, writes, or assertions of server persistence. */
export default function AutomationAuditPanel({tasks = [], dataStatus = 'loading'}) {
  const [source, setSource] = useState('all');
  const [days, setDays] = useState(30);
  const [reference, setReference] = useState(utcNow);
  const [notice, setNotice] = useState('');
  const ready = dataStatus === 'ready' && Array.isArray(tasks);
  const events = useMemo(() => ready ? extractAuditEvents(tasks) : [], [ready, tasks]);
  const filtered = useMemo(() => filterAuditEvents(events, {source,days,reference}), [events,source,days,reference]);
  const metrics = auditSummary(filtered);
  return <section className="panel ccfs-automation-audit" aria-label="Workflow execution history and audit trail">
    <header className="ccfs-aa-head">
      <div><span className="eyebrow">PHASE 5.6.3 · AUDIT</span><h2><ClipboardList size={20}/> Workflow Execution History</h2><p>Riwayat perubahan prioritas yang tercatat di history Tasks; bukan log permintaan yang gagal atau bukti sinkronisasi server.</p></div>
      <span className="ccfs-aa-readonly"><ShieldCheck size={14}/> Read only</span>
    </header>
    <div className="ccfs-aa-filters">
      <label>Sumber<select value={source} onChange={e=>setSource(e.target.value)}><option value="all">Semua workflow</option><option value="rule-builder">Rule Builder 5.6.2</option><option value="workflow">Workflow 5.5.5</option></select></label>
      <label>Rentang waktu (UTC)<select value={days} onChange={e=>setDays(Number(e.target.value))}><option value={7}>7 hari</option><option value={30}>30 hari</option><option value={90}>90 hari</option><option value={0}>Semua yang tersimpan</option></select></label>
      <button type="button" className="secondary-button" onClick={()=>{setReference(utcNow());setNotice('Periode diperbarui.');}}><RefreshCw size={14}/> Perbarui periode</button>
      <button type="button" className="secondary-button" disabled={!ready||!filtered.length} onClick={()=>{downloadCsv(filtered);setNotice('CSV dibuat dari riwayat yang sedang ditampilkan.');}}><Download size={14}/> Export CSV</button>
    </div>
    {dataStatus === 'error' ? <p role="alert">Data Tasks gagal dimuat. Riwayat tidak tersedia.</p> : !ready ? <p role="status">Menunggu data Tasks…</p> : <>
      <div className="ccfs-aa-stats">{[['Perubahan tercatat',metrics.total],['Rule Builder',metrics.ruleBuilder],['Workflow 5.5.5',metrics.workflow],['Tugas unik',metrics.tasks]].map(([label,value])=><div key={label}><strong>{value}</strong><small>{label}</small></div>)}</div>
      {!filtered.length?<p className="ccfs-aa-empty">Belum ada event workflow yang cocok. Coba pilih “Semua yang tersimpan”. Catatan lama yang terhapus dari history Tasks tidak dapat ditampilkan.</p>:<div className="ccfs-aa-list" role="list">{filtered.slice(0,100).map(e=><article role="listitem" key={e.id} className="ccfs-aa-item"><div><strong>{e.title}</strong><small>{e.source==='rule-builder'?'Rule Builder':'Workflow 5.5.5'} · {e.at.replace('T',' ').slice(0,19)} UTC</small></div><div><span>Prioritas → {e.to}</span><small>Saat ini: {e.currentPriority}{e.project?` · ${e.project}`:''}</small></div></article>)}</div>}
      {filtered.length>100&&<p className="ccfs-aa-note">Menampilkan 100 dari {filtered.length} event. Export CSV memuat seluruh event hasil filter.</p>}
      <p className="ccfs-aa-note">Sumber: task.history yang sedang dimuat. History dibatasi per tugas dan dapat berubah/hilang ketika tugas dihapus. Perubahan dalam memori yang belum sinkron mungkin ikut terlihat. Untuk memastikan penyimpanan, periksa status sinkronisasi CCFS. Timestamp ditampilkan dalam UTC. CSV berisi judul tugas dan project—simpan dengan aman.</p>
    </>}
    {notice&&<p role="status" className="ccfs-aa-note">{notice}</p>}
  </section>;
}
