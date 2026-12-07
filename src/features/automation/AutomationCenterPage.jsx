import { useMemo, useState } from 'react';
import { Activity, Bell, CalendarClock, ChevronRight, GitBranch, RefreshCw, ShieldCheck, Zap } from 'lucide-react';
import { buildAutomationOverview, OVERVIEW_WINDOWS } from './automationOverview.mjs';
import { localDateKey } from '../tasks/smartNotificationRules.mjs';
import './automation-center.css';
import RuleBuilderPanel from './RuleBuilderPanel.jsx'; // CCFS_PHASE_5_6_2_RULE_BUILDER
import AutomationAuditPanel from './AutomationAuditPanel.jsx'; // CCFS_PHASE_5_6_3_AUDIT_TRAIL
import ScheduleReviewPanel from './ScheduleReviewPanel.jsx'; // CCFS_PHASE_5_6_4_SCHEDULE_REVIEW
import AutomationMonitorPanel from './AutomationMonitorPanel.jsx'; // CCFS_PHASE_5_6_5_MONITOR_RECOVERY
import WorkflowQueuePanel from './WorkflowQueuePanel.jsx'; // CCFS_PHASE_7_2_WORKFLOW_QUEUE

function StatusCard({ name, description, icon: Icon, tag, link }) {
  return <article className="ccfs-auto-module">
    <div className="ccfs-auto-module-icon"><Icon size={19} /></div>
    <div className="ccfs-auto-module-body"><strong>{name}</strong><small>{tag}</small><p>{description}</p><a href={link}>Buka pengaturan <ChevronRight size={14}/></a></div>
  </article>;
}
function Empty({ children }) { return <p className="ccfs-auto-empty">{children}</p>; }

/** Safety-first aggregation: does not call setTasks, send browser notifications, or contact AI. */
export default function AutomationCenterPage({ tasks = [], setTasks, dataStatus = 'loading' }) {
  const [days, setDays] = useState(3);
  const [today, setToday] = useState(localDateKey);
  const ready = dataStatus === 'ready';
  const summary = useMemo(() => ready ? buildAutomationOverview(tasks, today, days) : null, [tasks, ready, today, days]);
  return <main className="page-content ccfs-auto-page">
    <div className="page-title"><span className="eyebrow">PHASE 5.6.1 · AUTOMATION CENTER</span><h1>Automation Center</h1><p>Ringkasan otomasi CCFS dalam satu tempat, tanpa menjalankan tindakan otomatis.</p></div>
    <section className="panel ccfs-auto-hero">
      <div className="ccfs-auto-hero-symbol"><Zap size={23}/></div>
      <div><h2>Automation Overview</h2><p>Pengingat deadline dan usulan workflow menggunakan aturan lokal. Semua perubahan tugas membutuhkan konfirmasi di Tasks & Projects.</p></div>
      <span className="ccfs-auto-mode"><ShieldCheck size={14}/> Manual approval</span>{/* CCFS_MOTION_V34 */}<div className="m34-workflow" aria-label="Alur persetujuan manual, bukan status eksekusi"><span>Review</span><i aria-hidden="true">→</i><span>Approve</span><i aria-hidden="true">→</i><span>Apply</span><small>Illustrative workflow</small></div>
    </section>
    <div className="ccfs-auto-grid">
      <StatusCard name="Smart Notifications" tag="5.5.4 · Opsional" icon={Bell} link="#/tasks" description="Tinjau deadline. Notifikasi desktop hanya dikirim setelah izin dan tindakan manual." />
      <StatusCard name="Workflow Automation" tag="5.5.5 · Persetujuan wajib" icon={GitBranch} link="#/tasks" description="Periksa usulan prioritas High, pilih tugas dan konfirmasi perubahan di Task Manager." />
    </div>
    <section className="panel ccfs-auto-snapshot" aria-label="Automation snapshot">
      <div className="ccfs-auto-heading"><div><h2>Snapshot Tugas</h2><p>Perhitungan lokal berdasarkan data Tasks yang sedang dimuat.</p></div><div className="ccfs-auto-actions"><label htmlFor="ccfs-auto-window">Batas deadline
        <select id="ccfs-auto-window" value={days} onChange={e => setDays(Number(e.target.value))}>{OVERVIEW_WINDOWS.map(d => <option key={d} value={d}>{d === 0 ? 'Hari ini' : `${d} hari`}</option>)}</select>
      </label><button type="button" className="secondary-button" onClick={() => setToday(localDateKey())}><RefreshCw size={15}/> Perbarui</button></div></div>
      {dataStatus === 'error' ? <p role="alert">Data Tasks gagal dimuat. Tidak ada ringkasan ditampilkan. Gunakan tombol Retry di bagian atas jika tersedia.</p>
      : !summary ? <p role="status">Memuat data Tasks… tidak ada tindakan yang dijalankan.</p>
      : <>
        <div className="ccfs-auto-metrics">
          {[['Total tugas', summary.total], ['Tugas aktif', summary.active], ['Terlambat', summary.overdue], ['Deadline dekat', summary.approaching], ['Usulan workflow', summary.proposals]].map(([name, value]) => <div key={name}><strong>{value}</strong><small>{name}</small></div>)}
        </div>
        <div className="ccfs-auto-lists">
          <div><h3><CalendarClock size={16}/> Pengingat deadline</h3>{summary.alerts.length ? <ul>{summary.alerts.map(a => <li key={a.id}><strong>{a.title}</strong><small>{a.days < 0 ? `Terlambat ${-a.days} hari` : a.days === 0 ? 'Hari ini' : `${a.days} hari lagi`} · {a.deadline}</small></li>)}</ul> : <Empty>Tidak ada deadline dalam periode ini.</Empty>}{summary.alertCount > 8 && <p className="ccfs-auto-foot">Menampilkan 8 dari {summary.alertCount} pengingat.</p>}</div>
          <div><h3><GitBranch size={16}/> Usulan prioritas</h3>{summary.suggestions.length ? <ul>{summary.suggestions.map(p => <li key={p.id}><strong>{p.title}</strong><small>{p.from} → High · {p.reason}</small></li>)}</ul> : <Empty>Tidak ada usulan perubahan prioritas.</Empty>}{summary.suggestionCount > 8 && <p className="ccfs-auto-foot">Menampilkan 8 dari {summary.suggestionCount} usulan.</p>}</div>
        </div>
        {summary.limitApplied && <p className="ccfs-auto-foot">Perhitungan dasar masing-masing modul dibatasi 30 item; angka ringkasan mengikuti batas itu.</p>}
        <a className="ccfs-auto-open" href="#/tasks">Buka Tasks & Projects untuk meninjau atau menerapkan tindakan <ChevronRight size={15}/></a>
        <p className="ccfs-auto-foot"><Activity size={13}/> Snapshot per {summary.today}. Tidak menyimpan jadwal baru, tidak mengirim data ke model AI, dan tidak bekerja saat browser ditutup.</p>
      </>}
    </section>
    <RuleBuilderPanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />
    <WorkflowQueuePanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />
    <AutomationAuditPanel tasks={tasks} dataStatus={dataStatus} />
    <ScheduleReviewPanel dataStatus={dataStatus} />
    <AutomationMonitorPanel tasks={tasks} dataStatus={dataStatus} />
  </main>;
}
