import { useState } from "react";
import { storageService } from "../../../services/storage/storageService";
import ResetDataPanel from "../ResetDataPanel";

const LABELS = {
  "cc-tasks": "Tasks",
  "cc-notes": "Notes",
  "cc-events": "Calendar events",
  "cc-theme": "Theme choice",
  "cc-settings": "Appearance settings",
  "cc-profile": "Profile",
  "cc-notifications": "Notification preferences",
  "cc-dashboard": "Dashboard layout",
  "cc-tools": "Quick Tools favorites and recents",
  "cc-timer": "Focus timer state",
  "cc-calc-history": "Calculator history",
  "cc-notified": "Reminders already shown",
  "cc-meta": "Storage version",
};

const labelFor = (key) => (key.startsWith("cc-corrupt-") ? "Saved copy of damaged data" : LABELS[key] || "Other");
const size = (n) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

export default function PrivacySettings() {
  const [persistent] = useState(() => storageService.isPersistent());
  const rows = storageService.keys().sort().map((key) => ({ key, label: labelFor(key), bytes: (storageService.raw(key) || "").length }));
  const total = rows.reduce((sum, r) => sum + r.bytes, 0);

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Privacy</h3>
          <p>Where your data lives and how to remove it.</p>
        </div>
      </div>

      <div className="info-grid">
        <div>
          <span>Storage</span>
          <strong>Browser LocalStorage</strong>
          <small>{persistent ? "Available and saving normally" : "Blocked by your browser: changes are kept for this visit only"}</small>
        </div>
        <div>
          <span>Remote storage</span>
          <strong>Not configured</strong>
          <small>There is no server or cloud sync. Your data is not sent anywhere.</small>
        </div>
      </div>

      <div className="prose">
        <h4>How storage works</h4>
        <ul>
          <li>Data is saved in this browser, for this website address only. Other browsers and devices do not see it.</li>
          <li>It is not encrypted. Anyone who can use this browser profile can read it.</li>
          <li>Clearing your browser's site data deletes it. Use Data & Backup to keep a copy.</li>
          <li>Passwords and API keys are never saved here, and no field in this app asks for them.</li>
          <li>The interface font is loaded from Google Fonts, so your browser contacts Google when the app opens. None of your data is part of that request.</li>
        </ul>
      </div>

      <div>
        <h4 className="table-title">What is stored ({size(total)} in total)</h4>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Data</th><th>Key</th><th>Size</th></tr></thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={3}>Nothing is stored yet.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.key}><td>{r.label}</td><td><code>{r.key}</code></td><td>{size(r.bytes)}</td></tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="hint">Browsers usually allow about 5 MB of LocalStorage per site.</p>
      </div>

      <ResetDataPanel />
    </div>
  );
}
