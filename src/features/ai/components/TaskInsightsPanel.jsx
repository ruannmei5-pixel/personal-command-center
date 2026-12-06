import { useMemo, useState } from 'react';
import { Activity, ChevronDown, RefreshCw } from 'lucide-react';
import { summarizeTasks, buildInsightsPrompt } from '../taskInsights.mjs';
import '../task-insights.css';
import ProductivityDashboard from './ProductivityDashboard.jsx'; // CCFS_PHASE_5_4_8_PRODUCTIVITY
import WeeklyReviewPanel from './WeeklyReviewPanel.jsx'; // CCFS_PHASE_5_4_9_WEEKLY_REVIEW

function dateHere() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
// Requires explicit user consent twice: knowledge permission and the review button.
export default function TaskInsightsPanel({tasks = [], ready = false, disabled = false, onUsePrompt, currentPrompt = '', hasApprovedContext = false}) {
  const [windowDays,setWindowDays] = useState(7);
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [pending,setPending] = useState(false);
  const summary = useMemo(()=>ready?summarizeTasks(tasks,dateHere(),windowDays):null,[tasks,ready,windowDays]);
  async function prepare() {
    if(!ready||disabled||pending||!summary)return;
    setError('');setNotice('');setPending(true);
    try {
      // The AI prompt can reveal task titles. Require saved knowledge permission.
      const response=await fetch('/api/sync/ai/permissions',{credentials:'same-origin',cache:'no-store',headers:{'X-CCFS-Client':'1'}});
      if(!response.ok)throw new Error(response.status===401?'Login akun CCFS dahulu.':'Izin Knowledge Access tidak bisa diverifikasi.');
      const data=await response.json();
      if(data.permissions?.tasks!==true)throw new Error('Aktifkan Tasks & Projects pada Knowledge Access dan klik Save permissions lebih dulu.');
      const prompt=buildInsightsPrompt(summary);
      const text=`Tinjau data ringkasan task berikut sebelum disiapkan untuk ${'AI'}:\n\n${prompt}\n\nLanjutkan? Isi ini BELUM dikirim ke provider hingga kamu menekan Send.`;
      if(!window.confirm(text.slice(0,1900)))return;
      if((currentPrompt.trim()||hasApprovedContext)&&!window.confirm('Mengganti prompt akan membatalkan sumber yang sebelumnya disetujui. Lanjutkan?'))return;
      onUsePrompt(prompt);
      setNotice('Prompt terisi. Periksa kembali isi pesan lalu klik Send jika setuju. Belum ada data dikirim ke provider.');
    } catch(e){setError(e.message||'Tidak dapat menyiapkan prompt.')}finally{setPending(false)}
  }
  return <details open className="ccfs-task-insights" aria-label="Task progress analysis">
    <summary><span><Activity size={17}/><strong>Task Progress Insights · Read Only</strong></span><ChevronDown size={16}/></summary>
    <div className="ccfs-task-insights-content">
      {!ready ? <p role="status">Menunggu koleksi Tasks selesai dimuat. Tidak ada analisis atau pengiriman data saat loading.</p> : <>
        <p>Analisis dihitung <strong>di browser</strong> dari Task Manager, tidak otomatis dikirim ke provider AI dan tidak mengubah satu pun tugas.</p>
        <label>Jangka waktu deadline <select value={windowDays} onChange={e=>{setWindowDays(Number(e.target.value));setNotice('')}} disabled={disabled}>{[3,7,14,30].map(n=><option key={n} value={n}>{n} hari</option>)}</select></label>
        <div className="ccfs-insights-metrics">
          {[['Total',summary.total],['Selesai',summary.completed],['Aktif',summary.open],['Berjalan',summary.inProgress],['Terlambat',summary.overdue],['Deadline dekat',summary.upcoming],['Terblokir',summary.blocked],['Progres',`${summary.completionRate}%`]].map(([label,value])=><div key={label}><strong>{value}</strong><small>{label}</small></div>)}
        </div>
        <ProductivityDashboard tasks={tasks} ready={ready} />
        <WeeklyReviewPanel tasks={tasks} ready={ready} disabled={disabled} currentPrompt={currentPrompt} hasApprovedContext={hasApprovedContext} onUsePrompt={onUsePrompt} />
        <p>Prioritas aktif: <strong>High {summary.priority.High}</strong> · Medium {summary.priority.Medium} · Low {summary.priority.Low}. {summary.missingDependencies>0&&<strong>{summary.missingDependencies} tugas punya dependensi yang hilang.</strong>}</p>
        <div className="ccfs-insights-list"><strong>Rekomendasi urutan perhatian</strong>{summary.suggestions.length===0?<p>Belum ada tugas aktif.</p>:<ol>{summary.suggestions.map(item=><li key={item.id}><strong>{item.title}</strong><small>{item.reason} · {item.priority}{item.deadline?` · ${item.deadline}`:''}</small></li>)}</ol>}</div>
        <button className="secondary-button" type="button" disabled={disabled||pending||!summary.total} onClick={prepare}><RefreshCw size={14}/> {pending?'Memeriksa izin…':'Tinjau & siapkan ringkasan untuk AI'}</button>
        {error&&<p className="ccfs-insights-error" role="alert">{error}</p>}
        {notice&&<p className="ccfs-insights-notice" role="status">{notice}</p>}
        <p className="ccfs-insights-disclaimer">Data yang dimasukkan ke prompt: angka agregat dan maksimal 8 judul tugas. Tidak termasuk deskripsi, catatan, atau kredensial. Tinjau teks sebelum mengirim.</p>
      </>}
    </div>
  </details>;
}
