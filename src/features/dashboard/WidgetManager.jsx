import { useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { WIDGET_CATALOG, normalizeWidgets, moveWidget, toggleWidget, configureWidget, restoreWidgets } from './widgetModel.js';
import './widget-manager.css';

export default function WidgetManager({ widgetState, setWidgets }) {
  const [open, setOpen] = useState(false);
  const record = normalizeWidgets(widgetState);
  const update = (fn) => setWidgets(items => {
    const old = items.find(x => x.id === 'dashboard');
    const updated = fn(old || restoreWidgets());
    return [...items.filter(x => x.id !== 'dashboard'), updated];
  });
  return <>
    <button type="button" className="secondary-button wm-open" onClick={() => setOpen(x => !x)} aria-expanded={open} aria-controls="wm-panel"><SlidersHorizontal size={16}/> Customize widgets</button>
    {open && <section className="panel wm-panel" id="wm-panel" aria-label="Widget manager">
      <div className="wm-panel-head"><div><h2>Widget Manager</h2><p>Enable, reorder and configure dashboard widgets. Changes save automatically.</p></div><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close widget manager"><X size={18}/></button></div>
      <div className="wm-items">
        {record.order.map((id, index) => {
          const widget = WIDGET_CATALOG.find(w => w.id === id);
          if (!widget) return null;
          return <div className="wm-item" key={id}>
            <label className="wm-check"><input type="checkbox" checked={record.enabled[id]} onChange={e => update(prev => toggleWidget(prev, id, e.target.checked))}/><span><strong>{widget.label}</strong><small>{widget.description}</small></span></label>
            <div className="wm-controls"><button className="icon-button" disabled={!index} onClick={() => update(prev => moveWidget(prev, id, -1))} aria-label={`Move ${widget.label} up`}><ArrowUp size={15}/></button><button className="icon-button" disabled={index === record.order.length - 1} onClick={() => update(prev => moveWidget(prev, id, 1))} aria-label={`Move ${widget.label} down`}><ArrowDown size={15}/></button></div>
            {id === 'tasks' && <div className="wm-options"><label>Max tasks <select value={record.config.tasks.limit} onChange={e => update(prev => configureWidget(prev, id, { limit: Number(e.target.value) }))}>{[3,5,10,20].map(n => <option key={n}>{n}</option>)}</select></label><label><input type="checkbox" checked={record.config.tasks.showCompleted} onChange={e => update(prev => configureWidget(prev,id,{ showCompleted: e.target.checked }))}/> Show completed</label></div>}
            {id === 'agenda' && <div className="wm-options"><label>Max agenda items <select value={record.config.agenda.limit} onChange={e => update(prev => configureWidget(prev,id,{ limit: Number(e.target.value) }))}>{[3,5,10,20].map(n => <option key={n}>{n}</option>)}</select></label></div>}
            {id === 'quick' && <div className="wm-options"><label><input type="checkbox" checked={record.config.quick.showAI} onChange={e => update(prev => configureWidget(prev,id,{ showAI:e.target.checked }))}/> Show AI shortcut</label></div>}
          </div>;
        })}
      </div>
      <button className="secondary-button" onClick={() => { if (window.confirm('Restore default widget layout?')) update(restoreWidgets); }}><RotateCcw size={15}/> Restore defaults</button>
    </section>}
  </>;
}
