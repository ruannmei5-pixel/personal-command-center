import { useMemo, useState } from 'react';
import { CalendarClock, RotateCw, ShieldCheck, Trash2 } from 'lucide-react';
import { safeReadRules } from './ruleBuilder.mjs';
import { markReviewed, normalizeSchedule, readSchedules, saveSchedules, scheduleStatus, SCHEDULE_LIMIT } from './scheduleRules.mjs';
import './schedule-review.css';

const storage = () => { try { return window.localStorage; } catch { return null; } };
const fromStorage = () => { const db = storage(); return db ? {rules:safeReadRules(db),schedules:readSchedules(db)} : {rules:[],schedules:[]}; };
const WEEKDAYS = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const initialDraft = () => ({ruleId:'',frequency:'daily',time:'09:00',weekday:1});
const padDate = value => value ? new Date(value).toLocaleString('id-ID') : '—';

/** Local scheduling preferences: only flags a rule for manual review. Never runs a workflow. */
export default function ScheduleReviewPanel({dataStatus='loading'}) {
  const [saved,setSaved] = useState(fromStorage);
  const [draft,setDraft] = useState(initialDraft);
  const [now,setNow] = useState(() => new Date());
  const [notice,setNotice] = useState('');
  const rules = saved.rules;
  const schedules = saved.schedules;
  const ruleMap = useMemo(()=>new Map(rules.map(r=>[r.id,r])),[rules]);
  const dueCount = schedules.filter(s=>scheduleStatus(s,ruleMap.get(s.ruleId),now).due).length;
  function reload() {setSaved(fromStorage());setNow(new Date());setNotice('Data aturan dan jadwal dimuat ulang dari browser.');}
  function persist(next) {
    const db = storage();
    if(!db || !saveSchedules(db,next)) {setNotice('Jadwal tidak dapat disimpan. Tidak ada perubahan yang diterapkan.');return false;}
    setSaved(old=>({...old,schedules:next}));setNow(new Date());setNotice('Jadwal disimpan di browser ini. Tidak ada tugas yang diubah.');return true;
  }
  function create(e) {
    e.preventDefault();
    const rule=ruleMap.get(draft.ruleId);
    if (!rule || !rule.enabled) {setNotice('Pilih aturan yang aktif terlebih dahulu.');return;}
    if (schedules.length>=SCHEDULE_LIMIT) {setNotice('Maksimal 15 jadwal.');return;}
    const item=normalizeSchedule({...draft,id:crypto.randomUUID(),enabled:true,createdAt:new Date().toISOString(),lastReviewedSlot:null});
    if(!item) {setNotice('Format jadwal tidak valid.');return;}
    if(persist([...schedules,item]))setDraft(initialDraft());
  }
  function remove(item) {if(window.confirm('Hapus jadwal peninjauan ini? Aturan dan Tasks tidak berubah.'))persist(schedules.filter(s=>s.id!==item.id));}
  function reviewed(item) {
    const changed=markReviewed(item,ruleMap.get(item.ruleId),new Date());
    if(!changed){setNotice('Jadwal tidak jatuh tempo atau aturan tidak aktif. Perbarui dahulu.');return;}
    if(!window.confirm('Tandai jadwal ini SUDAH DITINJAU? Ini bukan konfirmasi eksekusi workflow atau penyimpanan perubahan Tasks.'))return;
    if(persist(schedules.map(s=>s.id===item.id?changed:s)))setNotice('Ditandai sudah ditinjau. Tidak ada workflow yang dijalankan.');
  }
  function jumpToBuilder() {
    const target=document.querySelector('.ccfs-rule-builder');
    if(target){target.scrollIntoView({behavior:'smooth',block:'start'}); target.querySelector('.ccfs-rb-saved')?.scrollIntoView({behavior:'smooth',block:'nearest'});}
    setNotice('Pilih aturan yang sesuai pada Rule Builder, lakukan Preview, lalu konfirmasi perubahan jika diperlukan.');
  }
  return <section className="panel ccfs-schedule" aria-label="Workflow Scheduling and Execution Safety">
    <header className="ccfs-schedule-head"><div><span className="eyebrow">PHASE 5.6.4 · SAFE SCHEDULING</span><h2><CalendarClock size={20}/> Workflow Review Schedule</h2><p>Jadwalkan peninjauan aturan. Tidak ada eksekusi workflow, AI, atau notifikasi otomatis.</p></div><span className="ccfs-schedule-safe"><ShieldCheck size={14}/> Manual only</span></header>
    <div className="ccfs-schedule-status"><strong>{dueCount}</strong><span>jadwal perlu ditinjau saat pemeriksaan terakhir</span><button type="button" className="secondary-button" onClick={reload}><RotateCw size={14}/> Perbarui</button></div>
    <form className="ccfs-schedule-form" onSubmit={create}>
      <label>Aturan aktif<select required value={draft.ruleId} onChange={e=>setDraft(s=>({...s,ruleId:e.target.value}))}><option value="">Pilih aturan</option>{rules.filter(r=>r.enabled).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
      <label>Frekuensi<select value={draft.frequency} onChange={e=>setDraft(s=>({...s,frequency:e.target.value}))}><option value="daily">Harian</option><option value="weekly">Mingguan</option></select></label>
      {draft.frequency==='weekly'&&<label>Hari<select value={draft.weekday} onChange={e=>setDraft(s=>({...s,weekday:Number(e.target.value)}))}>{WEEKDAYS.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></label>}
      <label>Jam lokal<input required type="time" value={draft.time} onChange={e=>setDraft(s=>({...s,time:e.target.value}))}/></label>
      <button type="submit" className="primary-button" disabled={!rules.some(r=>r.enabled)||schedules.length>=SCHEDULE_LIMIT}>Simpan jadwal</button>
    </form>
    {dataStatus!=='ready'&&<p role="status">Data Tasks belum siap. Jadwal boleh diatur, tetapi review hasil hanya dilakukan di Rule Builder setelah data siap.</p>}
    <div className="ccfs-schedule-list"><h3>Jadwal tersimpan ({schedules.length}/{SCHEDULE_LIMIT})</h3>
      {!schedules.length?<p>Belum ada jadwal. Buat aturan di Rule Builder, lalu jadwalkan peninjauannya di sini.</p>:schedules.map(item=>{
        const rule=ruleMap.get(item.ruleId);const state=scheduleStatus(item,rule,now);
        return <article key={item.id} className="ccfs-schedule-item">
          <div className="ccfs-schedule-item-main"><strong>{rule?.name||'Aturan tidak ditemukan'}</strong><small>{item.frequency==='daily'?'Harian':`Setiap ${WEEKDAYS[item.weekday]}`} · {item.time} (waktu perangkat)</small><small>{state.status==='due'?'Perlu ditinjau':state.status==='paused'?'Jadwal/aturan nonaktif':state.status==='rule-missing'?'Aturan sudah dihapus':`Peninjauan berikutnya: ${padDate(state.next)}`}</small></div>
          <div className="ccfs-schedule-buttons"><button type="button" className="secondary-button" onClick={jumpToBuilder} disabled={!rule||!rule.enabled}>Tinjau di Rule Builder</button><button type="button" className="secondary-button" disabled={!state.due} onClick={()=>reviewed(item)}>Tandai ditinjau</button><button type="button" className="secondary-button" onClick={()=>persist(schedules.map(s=>s.id===item.id?{...s,enabled:!s.enabled}:s))}>{item.enabled?'Jeda':'Aktifkan'}</button><button type="button" className="secondary-button" aria-label={`Hapus jadwal ${rule?.name||''}`} onClick={()=>remove(item)}><Trash2 size={14}/></button></div>
        </article>;
      })}
    </div>
    {notice&&<p role="status" className="ccfs-schedule-notice">{notice}</p>}
    <p className="ccfs-schedule-foot">Jadwal disimpan hanya di localStorage browser ini. Status diperiksa saat membuka halaman/menekan Perbarui; saat browser ditutup tidak ada tugas yang berjalan. “Ditinjau” bukan bukti perubahan berhasil. Konfirmasi dan audit perubahan tetap berada di Rule Builder serta Task History.</p>
  </section>;
}
