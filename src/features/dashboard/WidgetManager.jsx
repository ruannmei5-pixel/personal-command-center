import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { WIDGET_CATALOG, normalizeWidgets, moveWidget, toggleWidget, configureWidget, restoreWidgets } from './widgetModel.js';
import './widget-manager.css';

export default function WidgetManager({ widgetState, setWidgets }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const record = normalizeWidgets(widgetState);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function update(fn) {
    if (typeof setWidgets !== 'function') {
      setMessage('Widget repository is unavailable. Please reload the page.');
      return;
    }
    setWidgets(items => {
      const old = items.find(item => item.id === 'dashboard');
      const updated = fn(old || restoreWidgets());
      return [...items.filter(item => item.id !== 'dashboard'), updated];
    });
    setMessage('Change applied. The repository will save automatically.');
  }

  return <>
    <button type="button" className="secondary-button wm-open" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="wm-panel">
      <SlidersHorizontal size={16}/> Customize widgets
    </button>
    {open && <>
      <button type="button" className="wm-backdrop" aria-label="Close widget manager" onClick={() => setOpen(false)}/>
      <section className="panel wm-panel" id="wm-panel" aria-label="Widget manager" aria-modal="true" role="dialog">
        <div className="wm-panel-head">
          <div><h2>Widget Manager</h2><p>Atur widget. Dashboard tetap terlihat di belakang panel.</p></div>
          <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close widget manager"><X size={18}/></button>
        </div>
        <p className="wm-status" role="status">{message || `${record.order.filter(id => record.enabled[id]).length} of ${record.order.length} widgets visible`}</p>
        <div className="wm-items">
          {record.order.map((id, index) => {
            const widget = WIDGET_CATALOG.find(item => item.id === id);
            if (!widget) return null;
            return <div className="wm-item" key={id}>
              <label className="wm-check">
                <input type="checkbox" aria-label={`Show ${widget.label}`} checked={record.enabled[id] === true} onChange={event => update(previous => toggleWidget(previous, id, event.target.checked))}/>
                <span><strong>{widget.label}</strong><small>{widget.description}</small></span>
              </label>
              <div className="wm-controls">
                <button type="button" className="icon-button" disabled={index === 0} onClick={() => update(previous => moveWidget(previous, id, -1))} aria-label={`Move ${widget.label} up`}><ArrowUp size={15}/></button>
                <button type="button" className="icon-button" disabled={index === record.order.length - 1} onClick={() => update(previous => moveWidget(previous, id, 1))} aria-label={`Move ${widget.label} down`}><ArrowDown size={15}/></button>
              </div>
              {id === 'tasks' && <div className="wm-options">
                <label>Max tasks <select value={record.config.tasks.limit} onChange={event => update(previous => configureWidget(previous, id, {limit: Number(event.target.value)}))}>{[3,5,10,20].map(n => <option value={n} key={n}>{n}</option>)}</select></label>
                <label><input type="checkbox" checked={record.config.tasks.showCompleted} onChange={event => update(previous => configureWidget(previous, id, {showCompleted: event.target.checked}))}/> Show completed</label>
              </div>}
              {id === 'agenda' && <div className="wm-options">
                <label>Max agenda items <select value={record.config.agenda.limit} onChange={event => update(previous => configureWidget(previous, id, {limit: Number(event.target.value)}))}>{[3,5,10,20].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
              </div>}
              {id === 'quick' && <div className="wm-options">
                <label><input type="checkbox" checked={record.config.quick.showAI} onChange={event => update(previous => configureWidget(previous, id, {showAI: event.target.checked}))}/> Show AI shortcut</label>
              </div>}
            </div>;
          })}
        </div>
        <button type="button" className="secondary-button" onClick={() => { if (window.confirm('Restore default widget layout?')) update(restoreWidgets); }}><RotateCcw size={15}/> Restore defaults</button>
      </section>
    </>}
  </>;
}
