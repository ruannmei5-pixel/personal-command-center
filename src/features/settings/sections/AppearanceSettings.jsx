import { Sun, Moon, Monitor, Check } from "lucide-react";
import { ACCENTS } from "../../../hooks/useSettings";

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

function Segmented({ legend, options, value, onChange }) {
  return (
    <fieldset className="setting-group">
      <legend>{legend}</legend>
      <div className="segmented" role="radiogroup">
        {options.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={value === o.id}
            className={value === o.id ? "on" : ""}
            onClick={() => onChange(o.id)}
          >
            {o.icon && <o.icon size={15} />}
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function AppearanceSettings({ theme, appearance }) {
  const { settings, update, reset } = appearance;

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Appearance</h3>
          <p>Changes apply immediately and are saved on this device.</p>
        </div>
        <button className="secondary-button" onClick={reset}>Reset appearance</button>
      </div>

      <Segmented legend="Theme" options={THEMES}
        value={theme.preference} onChange={theme.setPreference} />

      <fieldset className="setting-group">
        <legend>Accent color</legend>
        <div className="swatches" role="radiogroup">
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              role="radio"
              aria-checked={settings.accent === a.value}
              aria-label={a.name}
              title={a.name}
              className="swatch"
              style={{ background: a.value }}
              onClick={() => update({ accent: a.value })}
            >
              {settings.accent === a.value && <Check size={15} color="#fff" />}
            </button>
          ))}
        </div>
      </fieldset>

      <Segmented legend="Layout density"
        options={[{ id: "comfortable", label: "Comfortable" }, { id: "compact", label: "Compact" }]}
        value={settings.density} onChange={(density) => update({ density })} />

      <Segmented legend="Font size"
        options={[{ id: "small", label: "Small" }, { id: "medium", label: "Medium" }, { id: "large", label: "Large" }]}
        value={settings.fontSize} onChange={(fontSize) => update({ fontSize })} />

      <div className="setting-group">
        <span className="group-label">Live preview</span>
        <div className="preview-card">
          <strong>Sample task</strong>
          <span className="priority high">High</span>
          <button className="primary-button">Primary action</button>
        </div>
      </div>
    </div>
  );
}