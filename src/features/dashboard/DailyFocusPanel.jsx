import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, ChevronDown, CircleDot, Clock3, Focus, ListTodo, Pin, PinOff } from 'lucide-react';
import { buildDailyFocus, localDay, readFocus, visibleFocusTasks, writeFocus } from './dailyFocusModel.mjs';
import './daily-focus.css';

const getStorage = () => {try{return window.localStorage;}catch{return null;}};
const FILTERS=[['priority','Prioritas waktu'],['overdue','Terlambat'],['today','Hari ini'],['upcoming','7 hari'],['unscheduled','Tanpa tanggal'],['all','Semua']];
const bucketLabel={overdue:'Terlambat',today:'Hari ini',upcoming:'7 hari ke depan',unscheduled:'Tanpa tanggal',later:'Nanti'};
function TaskRow({task,selected,onPin}) {
  return <li className={`ccfs-focus-task ${selected?'is-focused':''}`}>
    <span className="ccfs-focus-task-icon" aria-hidden="true">{selected?<Focus size={16}/>:<CircleDot size={16}/>}</span>
    <span className="ccfs-focus-task-info"><strong>{task.title}</strong><small>{bucketLabel[task.bucket]}{task.deadline?` · ${task.deadline}`:''}{task.project?` · ${task.project}`:''}</small></span>
    <span className="ccfs-focus-priority">{task.priority||'—'}</span>
    <button type="button" className="ccfs-focus-pin" aria-label={selected?`Hapus fokus ${task.title}`:`Jadikan fokus ${task.title}`} aria-pressed={selected} title={selected?'Hapus fokus':'Jadikan fokus harian'} onClick={()=>onPin(task.id)}>{selected?<PinOff size={16}/>:<Pin size={16}/>}</button>
  </li>;
}
/** Local daily focus preference only. No writes to Tasks or Calendar repositories. */
export default function DailyFocusPanel({tasks=[],events=[],onNavigate}) {
  const today=localDay();
  const data=useMemo(()=>buildDailyFocus(tasks,events,today),[tasks,events,today]);
  const [filter,setFilter]=useState('priority');
  const [revision,setRevision]=useState(0);
  const [notice,setNotice]=useState('');
  const [expanded,setExpanded]=useState(true);
  const ids=useMemo(()=>data?data.all.map(t=>t.id):[],[data]);
  const focus=useMemo(()=>readFocus(getStorage(),today,ids),[today,ids,revision]);
  const selected=focus && data?.all.find(t=>t.id===focus.id);
  const displayed=useMemo(()=>visibleFocusTasks(data?.all||[],filter,8),[data,filter]);
  function pin(id) {
    const next=focus?.id===id?null:id;
    if (writeFocus(getStorage(),next,today,ids)) {setRevision(n=>n+1);setNotice(next?'Fokus tersimpan hanya di browser ini untuk hari ini.':'Fokus harian dihapus dari browser ini.');}
    else setNotice('Browser tidak dapat menyimpan fokus harian. Tasks tidak diubah.');
  }
  return <section className="ccfs-focus panel" aria-label="Daily Focus dashboard">
    <div className="ccfs-focus-top">
      <div className="ccfs-focus-heading"><span className="ccfs-focus-badge" aria-hidden="true"><Focus size={18}/></span><div><span className="eyebrow">PHASE 6.2 · DAILY WORKSPACE</span><h2>Daily Focus</h2><p>Pilih prioritas hari ini tanpa mengubah tugas secara otomatis.</p></div></div>
      <button type="button" className="secondary-button ccfs-focus-collapse" aria-expanded={expanded} aria-controls="ccfs-focus-content" onClick={()=>setExpanded(v=>!v)}>{expanded?'Ringkas':'Tampilkan'} <ChevronDown size={16} className={expanded?'is-up':''}/></button>
    </div>
    {!data ? <p className="ccfs-focus-empty" role="status">Data Tasks dan Calendar belum tersedia.</p> : <>
      <div className="ccfs-focus-metrics" aria-label="Ringkasan tugas aktif">
        {[['Terlambat',data.counts.overdue,'overdue'],['Hari ini',data.counts.today,'today'],['7 hari',data.counts.upcoming,'upcoming'],['Agenda',data.agenda.length,'agenda']].map(([label,count,key])=><div key={key} className={`ccfs-focus-metric ccfs-focus-metric-${key}`}><strong>{count}</strong><span>{label}</span></div>)}
      </div>
      {expanded && <div id="ccfs-focus-content" className="ccfs-focus-body">
        <div className="ccfs-focus-column">
          <div className="ccfs-focus-section-title"><h3><ListTodo size={16}/> Antrean tugas</h3><button type="button" className="secondary-button" onClick={()=>onNavigate?.('Tasks')}>Buka Tasks</button></div>
          <label className="ccfs-focus-select">Tampilkan <select value={filter} onChange={e=>setFilter(e.target.value)}>{FILTERS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
          {selected&&<div className="ccfs-focus-selected"><span><Pin size={14}/> Fokus dipilih</span><strong>{selected.title}</strong><button type="button" className="ccfs-focus-unpin" onClick={()=>pin(selected.id)}>Hapus fokus</button></div>}
          {!displayed.length?<p className="ccfs-focus-empty">Belum ada tugas pada filter ini.</p>:<ul className="ccfs-focus-list">{displayed.map(t=><TaskRow key={t.id} task={t} selected={focus?.id===t.id} onPin={pin}/>)}</ul>}
          {data.all.length>displayed.length&&<p className="ccfs-focus-footnote">Menampilkan maksimum 8 tugas untuk tampilan ringkas. Buka Tasks untuk daftar lengkap.</p>}
        </div>
        <div className="ccfs-focus-column ccfs-focus-agenda">
          <div className="ccfs-focus-section-title"><h3><CalendarDays size={16}/> Agenda hari ini</h3><button type="button" className="secondary-button" onClick={()=>onNavigate?.('Calendar')}>Buka Calendar</button></div>
          {!data.agenda.length?<div className="ccfs-focus-agenda-empty"><CheckCircle2 size={22}/><strong>Belum ada agenda hari ini</strong><p>Acara yang dijadwalkan untuk hari ini akan tampil di sini.</p></div>:<ul className="ccfs-focus-events">{data.agenda.slice(0,6).map(e=><li key={e.id}><Clock3 size={15}/><span><strong>{e.title}</strong><small>{e.time||'Sepanjang hari'}</small></span></li>)}</ul>}
          {data.agenda.length>6&&<p className="ccfs-focus-footnote">{data.agenda.length-6} agenda lainnya tersedia di Calendar.</p>}
        </div>
      </div>}
      {notice&&<p className="ccfs-focus-notice" role="status">{notice}</p>}
    </>}
  </section>;
}
