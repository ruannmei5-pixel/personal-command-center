import { useState } from 'react';
import { Clock, Plus, CheckCircle2, Circle, NotebookPen, CalendarDays, Bot, Wrench, LayoutDashboard, BarChart3 } from 'lucide-react'; // CCFS_UX_EXPERIENCE_610
import { useClock } from '../../hooks/useClock.js';
import { toDateKey } from '../calendar/calendarUtils.js';
import WidgetManager from './WidgetManager.jsx';
import { normalizeWidgets } from './widgetModel.js';
import './widget-manager.css';
import '../../styles/ccfs-ui-polish.css'; // CCFS_UI_POLISH_77
import DailyFocusPanel from './DailyFocusPanel.jsx'; // CCFS_PHASE_6_2_DAILY_FOCUS

export default function DashboardPage({ tasks, setTasks, events, setActive, settings, widgets, setWidgets }) {
  const state = normalizeWidgets(widgets?.find(x => x.id === 'dashboard'));
  const { time, date, greeting } = useClock({ lang: settings.greetingLang, hour12: settings.hour12, showSeconds: settings.showSeconds });
  const [quickTitle, setQuickTitle] = useState('');
  const today = toDateKey(new Date());
  const completed = tasks.filter(t => t.done).length;
  const upcomingTasks = tasks.filter(t => state.config.tasks.showCompleted || !t.done).slice(0, state.config.tasks.limit);
  const agenda = [
    ...events.filter(e => e.date === today).map(e => ({ id: `e-${e.id}`, title: e.title, detail: `${e.time || 'All day'} · ${e.type}` })),
    ...tasks.filter(t => !t.done && t.deadline === today).map(t => ({ id: `t-${t.id}`, title: t.title, detail: 'Task deadline' })),
  ].slice(0, state.config.agenda.limit);
  function addTask(e) {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const now = new Date().toISOString();
    setTasks(prev => [{ id: crypto.randomUUID(), title: quickTitle.trim(), description: '', priority: settings.defaultPriority, deadline: '', done: false, status: 'Todo', project: '', section: '', labels: [], dependsOn: [], subtasks: [], checklist: [], repeat: 'none', history: [], createdAt: now, updatedAt: now }, ...prev]);
    setQuickTitle('');
  }
  function toggleTask(task) { setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done, status: t.done ? 'Todo' : 'Done', updatedAt: new Date().toISOString() } : t)); }
  const cards = {
    welcome: <section className="welcome-section"><div><span className="eyebrow">YOUR PERSONAL COMMAND CENTER</span><h1>{settings.displayName ? `${greeting}, ${settings.displayName}.` : greeting}</h1><p>Ready for today.</p></div><div className="date-display"><span>{date}</span><strong><Clock size={17}/>{time}</strong></div></section>,
    stats: <div className="wm-stat-row"><div className="stat-card"><span className="stat-description">Total</span><div className="wm-mini-count">{tasks.length}</div></div><div className="stat-card"><span className="stat-description">Completed</span><div className="wm-mini-count">{completed}</div></div><div className="stat-card"><span className="stat-description">Active</span><div className="wm-mini-count">{tasks.length-completed}</div></div><div className="stat-card"><span className="stat-description">Progress</span><div className="wm-mini-count">{tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</div></div></div>,
    tasks: <section className="panel"><div className="panel-heading"><div><h3>Tasks</h3><p>Recent tasks</p></div><button className="small-action" onClick={() => setActive('Tasks')}>Manage</button></div>{upcomingTasks.length ? upcomingTasks.map(t => <div className={`wm-task-row ${t.done?'done':''}`} key={t.id}><button onClick={() => toggleTask(t)} aria-label={`Toggle ${t.title}`}>{t.done ? <CheckCircle2 size={18}/> : <Circle size={18}/>}</button><span>{t.title}</span><small>{t.priority}</small></div>) : <p className="empty-message">No tasks here yet.</p>}<form className="search-box" onSubmit={addTask} style={{marginTop:14,marginBottom:0}}><Plus size={17}/><input value={quickTitle} onChange={e=>setQuickTitle(e.target.value)} placeholder="Add a task…" /></form></section>,
    agenda: <section className="panel"><div className="panel-heading"><div><h3>Daily Agenda</h3><p>Today’s schedule</p></div><CalendarDays size={18}/></div>{agenda.length ? <div className="wm-agenda-list">{agenda.map(item=><div className="wm-agenda-row" key={item.id}>{item.title}<small>{item.detail}</small></div>)}</div> : <p className="empty-message">No events today.</p>}<button className="small-action" onClick={()=>setActive('Calendar')}>Open Calendar</button></section>,
    quick: <section className="panel"><div className="panel-heading"><div><h3>Quick Access</h3><p>Open a tool</p></div></div><div className="wm-quick-grid">{[{id:'Notes',icon:NotebookPen},{id:'Calendar',icon:CalendarDays},{id:'Analytics',icon:BarChart3},{id:'Quick Tools',icon:Wrench},...(state.config.quick.showAI?[{id:'AI Assistant',icon:Bot}]:[])].map(x => <button key={x.id} className="quick-item" onClick={()=>setActive(x.id)}><x.icon size={20}/><strong>{x.id}</strong></button>)}</div></section>,
  };
  return <main className="dashboard ccfs-polish-overview">
    <div className="wm-head" style={{marginBottom:16}}><span className="eyebrow">WORKSPACE</span><WidgetManager widgetState={widgets?.find(x=>x.id==='dashboard')} setWidgets={setWidgets}/></div>
    <div className="wm-card-grid">{['welcome',...state.order.filter(id=>id!=='welcome')].filter(id=>state.enabled[id]).map(id=><div key={id} className={`wm-widget ${['welcome','stats','quick'].includes(id)?'wm-wide':''}`}>{cards[id]}</div>)}</div>
    {!state.order.some(id=>state.enabled[id]) && <div className="panel wm-empty"><LayoutDashboard size={28}/><p>All widgets are hidden. Use Customize widgets to turn them on.</p></div>}
    <DailyFocusPanel tasks={tasks} events={events} onNavigate={setActive} />
    <footer className="footer"><span>Command Center For Yours Self</span><span>Widget layout · Repository-backed</span></footer>
  </main>;
}
