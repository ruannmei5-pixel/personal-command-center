import { useState } from "react";
import { Palette, User, Bell, LayoutGrid, Database, Shield, Plug } from "lucide-react";
import AppearanceSettings from "./sections/AppearanceSettings";
import ProfileSettings from "./sections/ProfileSettings";
import NotificationSettings from "./sections/NotificationSettings";
import DashboardSettings from "./sections/DashboardSettings";
import DataSettings from "./sections/DataSettings";
import PrivacySettings from "./sections/PrivacySettings";
import IntegrationSettings from "./sections/IntegrationSettings";

const SECTIONS = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "profile", label: "Profile", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "data", label: "Data & Backup", icon: Database },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "integrations", label: "Integrations", icon: Plug },
];

export default function SettingsPage({ theme, appearance, profile, notifications, dashboard, permission, requestPermission }) {
  const [section, setSection] = useState("appearance");

  return (
    <main className="page-content">
      <div className="page-title">
        <span className="eyebrow">PREFERENCES</span>
        <h1>Settings</h1>
        <p>Customize your personal workspace.</p>
      </div>

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`settings-nav-item ${section === id ? "active" : ""}`}
              aria-current={section === id ? "page" : undefined}
              onClick={() => setSection(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <section className="panel settings-content">
          {section === "appearance" && <AppearanceSettings theme={theme} appearance={appearance} />}
          {section === "profile" && <ProfileSettings profile={profile} />}
          {section === "notifications" && (
            <NotificationSettings notifications={notifications} permission={permission} requestPermission={requestPermission} />
          )}
          {section === "dashboard" && <DashboardSettings dashboard={dashboard} />}
          {section === "data" && <DataSettings />}
          {section === "privacy" && <PrivacySettings />}
          {section === "integrations" && <IntegrationSettings />}
        </section>
      </div>
    </main>
  );
}
