import { Sun, Moon, Monitor, Check } from "lucide-react";
import RadioGroup from "../../../components/common/RadioGroup";
import { ACCENTS } from "../../../services/preferences";

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

const DENSITIES = [
  { id: "comfortable", label: "Comfortable" },
  { id: "compact", label: "Compact" },
];

const FONT_SIZES = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Large" },
];

function Segmented({ legend, options, value, onChange }) {
  return (
    <div className="setting-group">
      <span className="group-label">{legend}</span>
      <RadioGroup
        label={legend}
        className="segmented"
        options={options}
        value={value}
        onChange={onChange}
        renderOption={({ option, selected, buttonProps }) => {
          const Icon = option.icon;
          return (
            <button key={option.id} {...buttonProps} className={selected ? "on" : ""}>
              {Icon && <Icon size={15} />}
              {option.label}
            </button>
          );
        }}
      />
    </div>
  );
}

export default function AppearanceSettings({ theme, appearance }) {
  const { settings, update, reset } = appearance;

  function resetAppearance() {
    reset();
    theme.setPreference("light");
  }

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Appearance</h3>
          <p>Changes apply immediately and are saved on this device.</p>
        </div>
        <button className="secondary-button" onClick={resetAppearance}>
          Reset appearance
        </button>
      </div>

      <Segmented
        legend="Theme"
        options={THEMES}
        value={theme.preference}
        onChange={theme.setPreference}
      />

      <div className="setting-group">
        <span className="group-label">Accent color</span>
        <RadioGroup
          label="Accent color"
          className="swatches"
          options={ACCENTS}
          value={settings.accent}
          onChange={(accent) => update({ accent })}
          renderOption={({ option, selected, buttonProps }) => (
            <button
              key={option.id}
              {...buttonProps}
              className="swatch"
              style={{ background: option.value }}
              aria-label={option.name}
              title={option.name}
            >
              {selected && <Check size={15} color="#fff" />}
            </button>
          )}
        />
      </div>

      <Segmented
        legend="Layout density"
        options={DENSITIES}
        value={settings.density}
        onChange={(density) => update({ density })}
      />

      <Segmented
        legend="Font size"
        options={FONT_SIZES}
        value={settings.fontSize}
        onChange={(fontSize) => update({ fontSize })}
      />

      <div className="setting-group">
        <span className="group-label">Live preview</span>
        <div className="preview-card">
          <strong>Sample task</strong>
          <span className="priority high">High</span>
          <button className="primary-button" type="button">
            Primary action
          </button>
        </div>
      </div>
    </div>
  );
}
