import { useState } from 'react';
import { ClipboardList, ChevronDown } from 'lucide-react';
import { buildTaskPlanningPrompt, PLAN_MAX_GOAL, PLAN_TIMEFRAMES, PLAN_PRIORITIES } from '../taskPlanningPrompt.mjs';
import '../task-planning.css';

/** Prepares text in the normal chat composer. Never calls a task-write API. */
export default function TaskPlanningPanel({ disabled = false, currentPrompt = '', hasApprovedContext = false, onUsePrompt }) {
  const [goal, setGoal] = useState('');
  const [timeframe, setTimeframe] = useState('1 minggu');
  const [priority, setPriority] = useState('Seimbang');
  const [maxTasks, setMaxTasks] = useState(6);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  function prepare() {
    setError(''); setNotice('');
    let generated;
    try { generated = buildTaskPlanningPrompt({ goal, timeframe, priority, maxTasks }); }
    catch (e) { setError(e.message); return; }
    if ((currentPrompt.trim() || hasApprovedContext) && !window.confirm('Mengganti isi pesan akan membatalkan persetujuan sumber sebelumnya. Lanjutkan?')) return;
    onUsePrompt(generated);
    setNotice('Prompt siap. Lakukan Cari konteks dan setujui sumber SETELAH menyiapkan prompt, lalu klik Send.');
  }
  return <details className="ccfs-task-planning" aria-label="AI Task Planning">
    <summary><span><ClipboardList size={17}/> <strong>AI Task Planning · Draft Only</strong></span><ChevronDown size={16}/></summary>
    <div className="ccfs-task-planning-content">
      <p>Rancang tugas bersama AI. Hasilnya hanya usulan, <strong>bukan perubahan otomatis</strong> di Tasks &amp; Projects.</p>
      <label className="ccfs-task-planning-goal">Tujuan yang ingin direncanakan
        <textarea rows={2} maxLength={PLAN_MAX_GOAL} value={goal} disabled={disabled} onChange={e=>{setGoal(e.target.value);setNotice('');}} placeholder="Contoh: Buat lab OSPF tiga area dengan dokumentasi dan pengujian failover" />
      </label>
      <div className="ccfs-task-planning-fields">
        <label>Periode
          <select value={timeframe} disabled={disabled} onChange={e=>setTimeframe(e.target.value)}>{PLAN_TIMEFRAMES.map(x=><option key={x} value={x}>{x}</option>)}</select>
        </label>
        <label>Strategi
          <select value={priority} disabled={disabled} onChange={e=>setPriority(e.target.value)}>{PLAN_PRIORITIES.map(x=><option key={x} value={x}>{x}</option>)}</select>
        </label>
        <label>Jumlah tugas
          <select value={maxTasks} disabled={disabled} onChange={e=>setMaxTasks(Number(e.target.value))}>{[3,4,5,6,7,8,9,10].map(n=><option key={n} value={n}>{n}</option>)}</select>
        </label>
      </div>
      <button type="button" className="secondary-button" onClick={prepare} disabled={disabled || goal.trim().length < 5}>Siapkan prompt rencana</button>
      {error && <p className="ccfs-task-planning-error" role="alert">{error}</p>}
      {notice && <p className="ccfs-task-planning-notice" role="status">{notice}</p>}
      <p className="ccfs-task-planning-hint">Urutan: Siapkan prompt → Cari konteks → Pilih &amp; setujui sumber → Send → Tinjau hasil. Jika prompt diubah, persetujuan lama dibatalkan.</p>
    </div>
  </details>;
}
