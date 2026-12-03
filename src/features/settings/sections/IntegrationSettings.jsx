import { Bot, CalendarDays, Link2, ShieldCheck } from "lucide-react";

const ITEMS = [
  {
    icon: Bot,
    name: "AI API",
    text: "Connect an AI model to power the AI Assistant page.",
    plan: "Planned. Requests will go through a small backend that holds the API key, so the key never reaches this app.",
  },
  {
    icon: CalendarDays,
    name: "Calendar services",
    text: "Two-way sync with Google Calendar or Outlook.",
    plan: "Planned. Needs a backend to sign you in and refresh access tokens safely.",
  },
  {
    icon: Link2,
    name: "External applications",
    text: "Send tasks and notes to other tools through webhooks or their APIs.",
    plan: "Planned. Not designed yet.",
  },
];

export default function IntegrationSettings() {
  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Integrations</h3>
          <p>None of these are available yet, and nothing here is connected.</p>
        </div>
      </div>

      <div className="integration-list">
        {ITEMS.map(({ icon: Icon, name, text, plan }) => (
          <article key={name} className="integration-card">
            <div className="tool-icon"><Icon size={20} /></div>
            <div>
              <div className="integration-head">
                <strong>{name}</strong>
                <span className="soon-badge">Not available yet</span>
              </div>
              <p>{text}</p>
              <small>{plan}</small>
            </div>
          </article>
        ))}
      </div>

      <div className="notice-card ok">
        <ShieldCheck size={18} />
        <div>
          <strong>No keys or tokens on this page</strong>
          <span>
            Integrations will need a backend you control. API keys and access tokens must never be typed into this
            app, bundled into its code, or stored in the browser.
          </span>
        </div>
      </div>
    </div>
  );
}
