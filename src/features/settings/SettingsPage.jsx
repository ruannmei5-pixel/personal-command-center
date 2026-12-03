import { useState } from "react";
import { Palette, User, Bell, LayoutGrid, Database, Shield, Plug } from "lucide-react";
import AppearanceSettings from "./sections/AppearanceSettings";
import "../../styles/settings.css";

const SECTIONS = [
  { id: "appearance", label: "Appearance", icon: Palette, ready: true },
  { id: "profile", label: "Profile", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "data", label: "Data & Backup", icon: Database },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "integrations", label: "Integrations", icon: Plug },
];

export default function SettingsPage({ theme, appearance }) {
  const [section, setSection] = useState("appearance");
  const current = SECTIONS.find((s) => s.id === section);

  return (
    <main className="page-content">
      <div className="page-title">
        <span className="eyebrow">PREFERENCES</span>
        <h1>Settings</h1>
        <p>Customize your personal workspace.</p>
      </div>

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map(({ id, label, icon: Icon, ready }) => (
            <button
              key={id}
              className={`settings-nav-item ${section === id ? "active" : ""}`}
              aria-current={section === id ? "page" : undefined}
              onClick={() => setSection(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
              {!ready && <small className="not-built">Not built yet</small>}
            </button>
          ))}
        </nav>

        <section className="panel settings-content">
          {section === "appearance" ? (
            <AppearanceSettings theme={theme} appearance={appearance} />
          ) : (
            <p className="empty-message">
              {current.label} settings are planned for a later stage and are not available yet.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}