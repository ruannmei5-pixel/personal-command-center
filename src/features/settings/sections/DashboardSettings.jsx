import Switch from "../../../components/common/Switch";
import { WIDGETS, QUICK_ACCESS } from "../../../services/preferences";

export default function DashboardSettings({ dashboard }) {
  const { value, update, reset } = dashboard;

  function toggleQuick(id, checked) {
    const next = QUICK_ACCESS.map((q) => q.id).filter((qid) => (qid === id ? checked : value.quickAccess.includes(qid)));
    update({ quickAccess: next });
  }

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Dashboard</h3>
          <p>Choose what the Overview page shows. Changes are saved automatically.</p>
        </div>
        <button type="button" className="secondary-button" onClick={reset}>Reset to defaults</button>
      </div>

      <div className="switch-group">
        <h4>Widgets</h4>
        {WIDGETS.map((w) => (
          <Switch
            key={w.id}
            label={w.label}
            description={w.description}
            checked={value.widgets[w.id]}
            onChange={(checked) => update({ widgets: { ...value.widgets, [w.id]: checked } })}
          />
        ))}
      </div>

      <fieldset className="switch-group quick-fieldset" disabled={!value.widgets.quick}>
        <legend>Quick Access shortcuts</legend>
        <p className="hint">
          {value.widgets.quick ? "Shortcuts appear in the order listed here." : "Turn on the Quick Access widget to use shortcuts."}
        </p>
        <div className="check-grid">
          {QUICK_ACCESS.map((q) => (
            <label key={q.id} className="check-item">
              <input type="checkbox" checked={value.quickAccess.includes(q.id)} onChange={(e) => toggleQuick(q.id, e.target.checked)} />
              <span>
                <strong>{q.title}</strong>
                <small>{q.description}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
