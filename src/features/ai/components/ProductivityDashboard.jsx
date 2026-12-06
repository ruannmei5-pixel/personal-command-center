import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { buildProductivityDashboard } from '../productivityDashboard.mjs';
import '../productivity-dashboard.css';

function localToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function Bar({ value, total, label, kind = '' }) {
  const width = total > 0 ? Math.min(100, Math.max(0, Math.round(value / total * 100))) : 0;
  return <div className="ccfs-pd-bar-row">
    <div className="ccfs-pd-bar-label"><span>{label}</span><strong>{value}</strong></div>
    <div className="ccfs-pd-track" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={Math.max(total, 1)}>
      <div className={`ccfs-pd-fill ${kind}`} style={{ width: `${width}%` }} />
    </div>
  </div>;
}
export default function ProductivityDashboard({ tasks = [], ready = false }) {
  const today = localToday();
  const report = useMemo(() => ready ? buildProductivityDashboard(tasks, today) : null, [tasks, today, ready]);
  return <details className="ccfs-productivity-dashboard" aria-label="Productivity dashboard">
    <summary><BarChart3 size={16}/><span><strong>Productivity Dashboard</strong><small>Visualisasi progres dan rekomendasi · opsional</small></span><span className="ccfs-pd-chevron" aria-hidden="true">▾</span></summary>
    <div className="ccfs-pd-content">
      {!report ? <p role="status">Menunggu data Tasks tersedia. Tidak ada data yang dikirim ke AI.</p> : <>
        <div className="ccfs-pd-overview">
          <div><strong>{report.completionRate}%</strong><span>Progres keseluruhan</span></div>
          <div><strong>{report.completed}/{report.total}</strong><span>Tugas selesai</span></div>
          <div><strong>{report.projectCount}</strong><span>Total project</span></div>
        </div>
        <div className="ccfs-pd-columns">
          <section aria-label="Status tugas"><h4>Distribusi tugas</h4>
            <Bar label="Selesai" value={report.completed} total={report.total} kind="done"/>
            <Bar label="Berjalan" value={report.inProgress} total={report.total} kind="working"/>
            <Bar label="Belum selesai lainnya" value={report.open - report.inProgress} total={report.total} kind="todo"/>
          </section>
          <section aria-label="Deadline tugas aktif"><h4>Deadline tugas aktif</h4>
            <Bar label="Terlambat" value={report.overdue} total={report.open} kind="late"/>
            <Bar label="7 hari ke depan" value={report.approaching} total={report.open} kind="soon"/>
            <Bar label="Setelah 7 hari" value={report.later} total={report.open} kind="later"/>
            <Bar label="Tanpa deadline" value={report.noDeadline} total={report.open} kind="no-date"/>
          </section>
        </div>
        <section aria-label="Progres berdasarkan project"><h4>Project dengan tugas aktif terbanyak</h4>
          {report.projects.length ? <div className="ccfs-pd-projects">{report.projects.map(project =>
            <div className="ccfs-pd-project" key={project.name}>
              <div className="ccfs-pd-bar-label"><span title={project.name}>{project.name}</span><strong>{project.completed}/{project.total} selesai</strong></div>
              <div className="ccfs-pd-track" role="progressbar" aria-label={`Progres ${project.name}`} aria-valuenow={project.completed} aria-valuemin={0} aria-valuemax={project.total}><div className="ccfs-pd-fill done" style={{ width: `${project.rate}%` }}/></div>
              {project.overdue > 0 && <small>{project.overdue} terlambat</small>}
            </div>
          )}</div> : <p>Belum ada project.</p>}
          {report.projectCount > report.projects.length && <p>Menampilkan {report.projects.length} dari {report.projectCount} project.</p>}
        </section>
        <section aria-label="Rekomendasi berbasis aturan"><h4>Rekomendasi awal</h4>
          <ul>{report.recommendations.map((message, index) => <li key={index}>{message}</li>)}</ul>
        </section>
        <p className="ccfs-pd-note">Angka dihitung di browser dari snapshot Tasks saat ini. Ini bukan grafik riwayat aktivitas atau penilaian otomatis AI. Tidak ada data dikirim atau tugas diubah oleh dashboard ini. Analisis AI opsional tetap menggunakan tombol persetujuan di Task Insights.</p>
      </>}
    </div>
  </details>;
}
