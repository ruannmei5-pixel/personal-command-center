import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { diagnosticSnapshot, loadAutomationMonitor } from './automationMonitor.mjs';
import './automation-monitor.css';

const readStorage = () => { try { return window.localStorage; } catch { return null; } };
const statusLabel = {
  due: 'Perlu ditinjau', upcoming: 'Belum jatuh tempo', paused: 'Dijeda / aturan nonaktif',
  'rule-missing': 'Aturan hilang', invalid: 'Tidak valid',
};
function jump(selector) {
  document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function saveDiagnostic(data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ccfs-automation-diagnostic.json';
  document.body.appendChild(a);
  try { a.click(); } finally { a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
/** Read-only diagnostic, no scheduler, no task mutations, no AI/network requests. */
export default function AutomationMonitorPanel({ tasks = [], dataStatus = 'loading' }) {
  const [revision, setRevision] = useState(0);
  const [clock, setClock] = useState(() => new Date());
  const [notice, setNotice] = useState('');
  const ready = dataStatus === 'ready' && Array.isArray(tasks);
  const result = useMemo(() => loadAutomationMonitor(readStorage(), ready ? tasks : [], clock), [tasks, ready, clock, revision]);
  function refresh() { setClock(new Date()); setRevision(x => x + 1); setNotice('Status dibaca ulang dari penyimpanan browser.'); }
  function exportDiagnostic() {
    saveDiagnostic(diagnosticSnapshot(result, new Date().toISOString()));
    setNotice('Diagnostik hanya memuat hitungan dan jenis masalah, bukan isi tugas atau aturan.');
  }
  return <section className="panel ccfs-am" aria-label="Automation Monitoring and Recovery">
    <header className="ccfs-am-head">
      <div><span className="eyebrow">PHASE 5.6.5 · MONITORING</span><h2><Activity size={20}/> Automation Monitoring & Recovery</h2>
        <p>Pemeriksaan lokal untuk jadwal, aturan dan riwayat workflow yang sudah ada. Tidak menjalankan perubahan otomatis.</p></div>
      <span className="ccfs-am-tag"><ShieldCheck size={14}/> Read-only</span>
    </header>
    <div className="ccfs-am-actions">
      <button className="secondary-button" type="button" onClick={refresh}><RefreshCw size={14}/> Periksa ulang</button>
      <button className="secondary-button" type="button" onClick={exportDiagnostic}><Download size={14}/> Ekspor diagnostik</button>
      <button className="secondary-button" type="button" onClick={() => jump('.ccfs-schedule')}>Buka jadwal</button>
      <button className="secondary-button" type="button" onClick={() => jump('.ccfs-rule-builder')}>Buka aturan</button>
    </div>
    {!result.ready ? <p role="alert" className="ccfs-am-warning">{result.storageError || 'Pemeriksaan belum tersedia.'} Jangan hapus penyimpanan browser sebelum membuat backup.</p> : <>
      <div className="ccfs-am-metrics">
        {[
          ['Jadwal', result.counts.total], ['Perlu ditinjau', result.counts.due],
          ['Dijeda', result.counts.paused], ['Aturan hilang', result.counts.missing], ['Masalah', result.issues.length],
        ].map(([label,value]) => <div key={label}><strong>{value}</strong><small>{label}</small></div>)}
      </div>
      {!result.issues.length ? <p className="ccfs-am-ok"><ShieldCheck size={15}/> Tidak ada masalah konfigurasi yang terdeteksi pada pemeriksaan ini.</p>
      : <div className="ccfs-am-issues"><h3><AlertTriangle size={16}/> Perlu diperiksa</h3>
        {result.issues.slice(0,25).map((issue,i)=><article key={`${issue.kind}-${issue.id||i}`}><strong>{issue.title}</strong><p>{issue.detail}</p><button type="button" className="secondary-button" onClick={() => jump(issue.target==='rules'?'.ccfs-rule-builder':'.ccfs-schedule')}>Buka pengaturan terkait</button></article>)}
      </div>}
      <div className="ccfs-am-list"><h3>Status jadwal saat pemeriksaan</h3>
        {!result.rows.length ? <p>Belum ada jadwal valid di browser ini.</p> : <ul>{result.rows.slice(0,15).map(item=><li key={item.id}><span><strong>{item.ruleName}</strong><small>{item.frequency==='daily'?'Harian':'Mingguan'} · {item.time}</small></span><span>{statusLabel[item.status]||item.status}</span></li>)}</ul>}
      </div>
      <p className="ccfs-am-foot">Event perubahan workflow yang terlihat di Task History saat ini: {ready?result.recentAudit:'menunggu data Tasks'}. Ini bukan bukti perubahan sudah tersimpan di PostgreSQL.</p>
    </>}
    {notice && <p role="status" className="ccfs-am-notice">{notice}</p>}
    <p className="ccfs-am-foot">Pemulihan dilakukan secara manual di Rule Builder / Workflow Review Schedule. Periksa aturan hilang, aktifkan kembali aturan jika sesuai, atau hapus jadwal lama setelah membuat backup. Pemeriksaan berjalan saat panel dibuka atau tombol Periksa ulang ditekan, bukan saat browser ditutup.</p>
  </section>;
}
