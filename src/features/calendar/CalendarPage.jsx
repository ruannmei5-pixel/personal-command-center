import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Bell, X } from 'lucide-react';
import { EVENT_TYPES, typeColor } from './calendarUtils.js';
import { dateKey, parseDay, addDays, startOfWeek, monthGrid, itemsForRange } from './calendarModel.js';
import './advanced-calendar.css';

const BLANK = { title:'', description:'', date:'', time:'', type:'Work', repeat:'none', repeatUntil:'', reminder:'', project:'' };
const dateLabel = (day, options={weekday:'short',day:'numeric',month:'short'}) => parseDay(day).toLocaleDateString('id-ID',options);
function periodRange(view, focus, weekStart){
  const d=parseDay(focus);
  if(view==='Day') return [focus,focus];
  if(view==='Week'){const start=startOfWeek(focus,weekStart);return [start,addDays(start,6)];}
  if(view==='Month'){const days=monthGrid(focus,weekStart);return [days[0],days.at(-1)];}
  return [focus,addDays(focus,29)];
}
function moveFocus(view, focus, direction){
  if(view==='Day') return addDays(focus,direction);
  if(view==='Week') return addDays(focus,direction*7);
  if(view==='Agenda') return addDays(focus,direction*30);
  const d=parseDay(focus); const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+direction);
  const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(); d.setDate(Math.min(day,last)); return dateKey(d);
}
const formatEvent = item => item.event ? `${item.event.time || 'All day'} · ${item.event.type}${item.event.project ? ` · ${item.event.project}` : ''}` : `Task deadline · ${item.task.priority || 'Medium'}${item.task.project ? ` · ${item.task.project}` : ''}`;
export default function CalendarPage({events=[],setEvents,tasks=[],setTasks,weekStart=1}){
  const today=dateKey(new Date());
  const [focus,setFocus]=useState(today);
  const [view,setView]=useState('Month');
  const [editingId,setEditingId]=useState(null);
  const [form,setForm]=useState({...BLANK,date:today});
  const [formOpen,setFormOpen]=useState(false);
  const [taskId,setTaskId]=useState('');
  const [taskDate,setTaskDate]=useState(today);
  const [search,setSearch]=useState('');
  const [permission,setPermission]=useState(()=>typeof Notification!=='undefined'?Notification.permission:'unsupported');
  const alerted=useRef(new Set());
  const [from,to]=useMemo(()=>periodRange(view,focus,weekStart),[view,focus,weekStart]);
  const occurrences=useMemo(()=>itemsForRange(events,tasks,from,to),[events,tasks,from,to]);
  const visible=useMemo(()=>occurrences.filter(item=>!search || `${item.event?.title||item.task?.title} ${item.event?.project||item.task?.project||''}`.toLowerCase().includes(search.toLowerCase())),[occurrences,search]);
  const byDay=useMemo(()=>{const out={};for(const item of visible)(out[item.day] ||= []).push(item);return out;},[visible]);
  const days=view==='Month'?monthGrid(focus,weekStart):view==='Week'?Array.from({length:7},(_,i)=>addDays(from,i)):[focus];
  const tasksWithoutDeadline=tasks.filter(task=>!task.done);
  const title=view==='Month'?parseDay(focus).toLocaleDateString('id-ID',{month:'long',year:'numeric'}):`${dateLabel(from)} — ${dateLabel(to)}`;

  // Notifications work while this page is open. They do not schedule OS notifications when the browser is closed.
  useEffect(()=>{
    if(permission!=='granted') return undefined;
    const check=()=>{
      const now=Date.now(); const nearFrom=dateKey(new Date(now-86400000)),nearTo=dateKey(new Date(now+86400000*3));
      for(const item of itemsForRange(events,[],nearFrom,nearTo)){
        const e=item.event;if(!e?.time || e.reminder===null || e.reminder===undefined || e.reminder==='') continue;
        const instant=new Date(`${item.day}T${e.time}:00`).getTime()-Number(e.reminder)*60000;
        if(!Number.isFinite(instant) || now<instant || now-instant>60000 || alerted.current.has(item.id)) continue;
        alerted.current.add(item.id);
        try{new Notification(e.title,{body:`${e.time} · ${e.project||e.type} · ${item.day}`});}catch{/* permission/browser restrictions */}
      }
    };
    check(); const timer=setInterval(check,30000);return ()=>clearInterval(timer);
  },[events,permission]);

  function openCreate(day=focus){setEditingId(null);setForm({...BLANK,date:day});setFormOpen(true);}
  function editEvent(event){setEditingId(event.id);setForm({...BLANK,...event,reminder:event.reminder ?? ''});setFormOpen(true);}
  function save(e){
    e.preventDefault(); const title=form.title.trim();if(!title || !form.date) return;
    const record={...form,title,description:form.description.trim(),project:form.project.trim(),reminder:form.reminder===''?null:Number(form.reminder),id:editingId||crypto.randomUUID()};
    if(record.repeat==='none') record.repeatUntil='';
    if(record.repeatUntil && record.repeatUntil<record.date){window.alert('Repeat until cannot be before the start date.');return;}
    setEvents(old=>editingId?old.map(item=>item.id===editingId?record:item):[record,...old]);
    setFocus(record.date);setFormOpen(false);setEditingId(null);
  }
  function remove(event){if(!window.confirm(`Delete “${event.title}”${event.repeat!=='none'?' and all its occurrences':''}?`))return;setEvents(old=>old.filter(x=>x.id!==event.id));if(editingId===event.id)setFormOpen(false);}
  function scheduleTask(e){e.preventDefault();if(!taskId || !taskDate || !setTasks)return;setTasks(old=>old.map(t=>t.id===taskId?{...t,deadline:taskDate,updatedAt:new Date().toISOString()}:t));setFocus(taskDate);setTaskId('');}
  async function allowNotifications(){if(typeof Notification==='undefined')return;const result=await Notification.requestPermission();setPermission(result);}
  function card(item){return <div className={`ac-item ${item.kind==='task'?'ac-task':''}`} key={item.id}>
    <div className="ac-item-info"><strong>{item.event?.title||item.task?.title}</strong><span>{formatEvent(item)}</span></div>
    {item.event && <div className="ac-actions"><button className="icon-button" aria-label={`Edit ${item.event.title}`} onClick={()=>editEvent(item.event)}><Pencil size={15}/></button><button className="icon-button" aria-label={`Delete ${item.event.title}`} onClick={()=>remove(item.event)}><Trash2 size={15}/></button></div>}
  </div>;}
  return <main className="page-content ac-root">
    <div className="page-title ac-head"><div><span className="eyebrow">PRODUCTIVITY · PHASE 2.3</span><h1>Advanced Calendar</h1><p>Events, recurring schedules, deadlines and projects in one workspace.</p></div><button className="primary-button" onClick={()=>openCreate()}><Plus size={16}/>New Event</button></div>
    <section className="task-summary"><div><strong>{events.length}</strong><span>Event series</span></div><div><strong>{occurrences.filter(x=>x.kind==='event').length}</strong><span>Occurrences in view</span></div><div><strong>{occurrences.filter(x=>x.kind==='task').length}</strong><span>Task deadlines in view</span></div></section>
    <section className="panel ac-panel">
      <div className="ac-toolbar"><div className="ac-nav"><button className="icon-button" aria-label="Previous period" onClick={()=>setFocus(v=>moveFocus(view,v,-1))}><ChevronLeft size={17}/></button><button className="secondary-button" onClick={()=>setFocus(dateKey(new Date()))}>Today</button><button className="icon-button" aria-label="Next period" onClick={()=>setFocus(v=>moveFocus(view,v,1))}><ChevronRight size={17}/></button><h3>{title}</h3></div><div className="ac-views" role="group" aria-label="Calendar view">{['Day','Week','Month','Agenda'].map(v=><button key={v} className={view===v?'active':''} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</div></div>
      <input className="ac-search" placeholder="Search events, deadlines or projects…" aria-label="Search calendar" value={search} onChange={e=>setSearch(e.target.value)}/>
      {view==='Month' ? <div className="ac-month"><div className="ac-weekdays">{Array.from({length:7},(_,i)=>(new Date(2026,10,2+(i+weekStart)%7)).toLocaleDateString('id-ID',{weekday:'short'})).map(x=><span key={x}>{x}</span>)}</div><div className="ac-grid">{days.map(day=><button key={day} className={`ac-cell ${day.slice(0,7)===focus.slice(0,7)?'':'outside'} ${day===focus?'selected':''} ${day===today?'today':''}`} onClick={()=>{setFocus(day);setView('Day');}}><strong>{Number(day.slice(-2))}</strong><div className="ac-cell-items">{(byDay[day]||[]).slice(0,3).map(item=><span key={item.id} className={item.kind==='task'?'ac-deadline':''} style={{borderLeftColor:item.event?typeColor(item.event.type):'var(--accent)'}}>{item.event?.title||item.task?.title}</span>)}{(byDay[day]||[]).length>3&&<small>+{byDay[day].length-3} more</small>}</div></button>)}</div></div> : view==='Week'? <div className="ac-week">{days.map(day=><section className="ac-daycol" key={day}><button className="ac-daylabel" onClick={()=>{setFocus(day);setView('Day')}}>{dateLabel(day)}</button>{(byDay[day]||[]).length?(byDay[day]||[]).map(card):<p className="empty-message">No items</p>}<button className="ac-add-day" onClick={()=>openCreate(day)}>+ Add</button></section>)}</div> : <div className="ac-agenda">{(view==='Day'?[focus]:Array.from({length:30},(_,i)=>addDays(from,i))).filter(day=>view==='Day'||(byDay[day]||[]).length).map(day=><section key={day} className="ac-agenda-day"><div className="ac-day-heading"><h3>{dateLabel(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h3><button className="small-action" onClick={()=>openCreate(day)}>+ Event</button></div>{(byDay[day]||[]).length?(byDay[day]||[]).map(card):<p className="empty-message">Nothing scheduled for this day.</p>}</section>)}{view==='Agenda' && !visible.length&&<p className="empty-message">No matching events or task deadlines in this period.</p>}</div>}
    </section>
    <section className="panel ac-panel"><div className="panel-heading"><div><h3>Schedule existing task</h3><p>Set the task deadline from this calendar (uses the existing Task repository).</p></div><CalendarDays size={18}/></div><form className="ac-schedule" onSubmit={scheduleTask}><select aria-label="Choose task" value={taskId} required onChange={e=>setTaskId(e.target.value)}><option value="">Select task…</option>{tasksWithoutDeadline.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select><input aria-label="Task deadline" type="date" value={taskDate} required onChange={e=>setTaskDate(e.target.value)}/><button className="secondary-button" disabled={!setTasks}>Schedule</button></form>{!setTasks && <p className="ac-hint">Task scheduling requires the setTasks prop in AppShell.</p>}</section>
    <section className="panel ac-panel"><div className="ac-reminder"><div><h3><Bell size={16}/> Browser reminders</h3><p>Reminders work while the Calendar page is open. Closing the tab stops notifications.</p></div><button className="secondary-button" onClick={allowNotifications} disabled={permission==='granted'||permission==='unsupported'}>{permission==='granted'?'Enabled':permission==='unsupported'?'Not supported':'Enable notifications'}</button></div></section>
    {formOpen&&<div className="ac-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setFormOpen(false)}}><div className="ac-modal panel" role="dialog" aria-modal="true" aria-label={editingId?'Edit event':'Create event'}><div className="ac-modal-head"><h2>{editingId?'Edit Event':'New Event'}</h2><button className="icon-button" aria-label="Close" onClick={()=>setFormOpen(false)}><X size={18}/></button></div><form className="task-form" onSubmit={save}><label>Title<input autoFocus required value={form.title} onChange={e=>setForm(s=>({...s,title:e.target.value}))}/></label><label>Description<textarea rows={3} value={form.description} onChange={e=>setForm(s=>({...s,description:e.target.value}))}/></label><div className="ac-fields"><label>Date<input type="date" required value={form.date} onChange={e=>setForm(s=>({...s,date:e.target.value}))}/></label><label>Time<input type="time" value={form.time} onChange={e=>setForm(s=>({...s,time:e.target.value}))}/></label><label>Type<select value={form.type} onChange={e=>setForm(s=>({...s,type:e.target.value}))}>{EVENT_TYPES.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label>Project<input placeholder="e.g. RIN" value={form.project} onChange={e=>setForm(s=>({...s,project:e.target.value}))}/></label><label>Repeat<select value={form.repeat} onChange={e=>setForm(s=>({...s,repeat:e.target.value}))}><option value="none">None</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>{form.repeat!=='none'&&<label>Repeat until (optional)<input type="date" min={form.date} value={form.repeatUntil} onChange={e=>setForm(s=>({...s,repeatUntil:e.target.value}))}/></label>}<label>Reminder<select value={form.reminder} onChange={e=>setForm(s=>({...s,reminder:e.target.value}))}><option value="">Off</option><option value="0">At event time</option><option value="5">5 minutes before</option><option value="10">10 minutes before</option><option value="15">15 minutes before</option><option value="30">30 minutes before</option><option value="60">1 hour before</option><option value="1440">1 day before</option></select></label></div><div className="form-actions"><button className="primary-button" type="submit">{editingId?'Save changes':'Create event'}</button><button className="secondary-button" type="button" onClick={()=>setFormOpen(false)}>Cancel</button></div></form></div></div>}
    <footer className="footer"><span>Command Center For Yours Self</span><span>Advanced Calendar · Repository persistence</span></footer>
  </main>;
}
