import { useMemo, useState } from 'react';
import { CalendarDays, Download, Sparkles } from 'lucide-react';
import { buildWeeklyReview, weekStart, weeklyMarkdown, weeklyAiPrompt } from '../weeklyReview.mjs';
import '../weekly-review.css';

function todayHere() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
function saveMarkdown(report) {
  const blob = new Blob([weeklyMarkdown(report)], {type:'text/markdown;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `ccfs-weekly-review-${report.start}.md`;
  document.body.appendChild(a);
  try { a.click(); } finally {a.remove(); URL.revokeObjectURL(url);}
}
export default function WeeklyReviewPanel({tasks = [],ready = false,disabled = false,currentPrompt = '',hasApprovedContext = false,onUsePrompt}) {
  const [weeksBack,setWeeksBack] = useState(0);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [pending,setPending] = useState(false);
  const [referenceDate,setReferenceDate] = useState(todayHere);
  const report = useMemo(()=>ready?buildWeeklyReview(tasks,referenceDate,weeksBack):null,[ready,tasks,referenceDate,weeksBack]);
  async function prepareAI() {
    if (!report || disabled || pending) return;
    setError('');setNotice('');setPending(true);
    try {
      const response = await fetch('/api/sync/ai/permissions',{
        credentials:'same-origin',cache:'no-store',headers:{'X-CCFS-Client':'1'},
      });
      if (!response.ok) throw new Error(response.status===401?'Login akun CCFS dahulu.':'Tidak dapat memverifikasi Knowledge Access.');
      const data = await response.json();
      if (data.permissions?.tasks !== true) throw new Error('Aktifkan Tasks & Projects di Knowledge Access lalu Save permissions.');
      const prompt = weeklyAiPrompt(report);
      if (!window.confirm(`Tinjau ringkasan laporan berikut (belum dikirim ke AI):\n\n${prompt.slice(0,1750)}\n\nLanjutkan mengisi kolom chat?`))return;
      if ((currentPrompt.trim()||hasApprovedContext) && !window.confirm('Isi prompt saat ini dan persetujuan Smart Context akan diganti/dibatalkan. Lanjutkan?'))return;
      onUsePrompt(prompt);
      setNotice('Laporan siap pada kolom chat. Periksa lagi sebelum menekan Send.');
    } catch(e) { setError(e.message || 'Gagal menyiapkan laporan.'); }
    finally {setPending(false);}
  }
  return <details className="ccfs-weekly-review" aria-label="Weekly productivity review">
    <summary><CalendarDays size={16}/><span><strong>Weekly Review &amp; Reports</strong><small>Snapshot tugas + aktivitas history yang tercatat</small></span><span aria-hidden="true">▾</span></summary>
    <div className="ccfs-wr-content">
      {!ready || !report ? <p role="status">Menunggu data Tasks selesai dimuat.</p> : <>
        <div className="ccfs-wr-select">
          <label>Minggu laporan
            <select value={weeksBack} disabled={disabled} onChange={e=>{setWeeksBack(Number(e.target.value));setNotice('');}}>{[0,1,2,3,4].map(n=><option key={n} value={n}>{n===0?'Minggu ini':`${n} minggu lalu`} · {weekStart(referenceDate,n)}</option>)}</select>
          </label>
          <button type="button" className="secondary-button" disabled={disabled} onClick={()=>{setReferenceDate(todayHere());setNotice('');}}>Perbarui tanggal</button>
        </div>
        <p>Periode: <strong>{report.start} – {report.end}</strong> · snapshot: {report.today}</p>
        <div className="ccfs-wr-metrics">
          {[['Selesai saat ini',report.completed],['Masih aktif',report.open],['Terlambat',report.overdue],['Aksi selesai tercatat',report.recordedCompletions]].map(([label,value])=><div key={label}><strong>{value}</strong><small>{label}</small></div>)}
        </div>
        <p><strong>{report.recordedCreations}</strong> aksi Created tercatat pada minggu ini. <strong>{report.dueThisWeek}</strong> tugas aktif mempunyai deadline pada minggu terpilih.</p>
        <div className="ccfs-wr-section"><strong>Project yang perlu diperhatikan</strong>
          {report.projectList.length?<ul>{report.projectList.map(p=><li key={p.name}>{p.name}: {p.done}/{p.total} selesai · {p.overdue} terlambat</li>)}</ul>:<p>Belum ada project.</p>}
          {report.projectCount>report.projectList.length&&<small>Menampilkan {report.projectList.length} dari {report.projectCount} project.</small>}
        </div>
        <div className="ccfs-wr-section"><strong>Rekomendasi</strong><ul>{report.recommendations.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
        <p className="ccfs-wr-warning">Status tugas dan project adalah <strong>snapshot saat ini</strong>, bukan keadaan historis pada minggu terpilih. Jumlah aksi historis hanya berasal dari `history` yang masih tersimpan; bukan statistik lengkap.</p>
        <div className="ccfs-wr-actions">
          <button type="button" className="secondary-button" disabled={disabled} onClick={()=>saveMarkdown(report)}><Download size={14}/> Export Markdown</button>
          <button type="button" className="secondary-button" disabled={disabled||pending||!report.total} onClick={prepareAI}><Sparkles size={14}/>{pending?'Memeriksa izin…':'Tinjau ringkasan untuk AI'}</button>
        </div>
        {error&&<p role="alert" className="ccfs-wr-error">{error}</p>}
        {notice&&<p role="status" className="ccfs-wr-notice">{notice}</p>}
        <p className="ccfs-wr-foot">Laporan Markdown disusun di browser. AI hanya menerima ringkasan setelah kamu menyetujui dan menekan Send. Tidak ada perubahan otomatis pada Tasks.</p>
      </>}
    </div>
  </details>;
}
