import { useMemo, useState } from "react";
import { Activity, Clock3, Search, Trash2 } from "lucide-react";
import { DOMAIN_LABELS, filterActivity } from "./activityModel.js";
import "./activity-center.css";

const ACTIONS = ["created", "updated", "completed", "reopened", "deleted"];
const ROUTES = { tasks: "Tasks", notes: "Notes", events: "Calendar" };

export default function ActivityPage({ activity, setActivity, navigate }) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("all");
  const [action, setAction] = useState("all");
  const visible = useMemo(() => filterActivity(activity, { query, domain, action }), [activity, query, domain, action]);
  function clearHistory() {
    if (window.confirm("Clear all recorded activity? This cannot be undone.")) setActivity([]);
  }
  return <main className="page-content acenter-page">
    <div className="page-title acenter-title">
      <div><span className="eyebrow">PRODUCTIVITY · PHASE 2.5</span><h1>Activity Center</h1><p>Timeline of task, note, and calendar changes in your workspace.</p></div>
      <button type="button" className="secondary-button" onClick={clearHistory} disabled={!activity.length}><Trash2 size={16}/> Clear history</button>
    </div>
    <div className="task-summary">
      <div><strong>{activity.length}</strong><span>Recorded actions</span></div>
      <div><strong>{activity.filter((x) => x.domain === "tasks").length}</strong><span>Task activity</span></div>
      <div><strong>{activity.filter((x) => x.domain !== "tasks").length}</strong><span>Notes & events</span></div>
    </div>
    <section className="panel">
      <div className="acenter-filters">
        <label className="acenter-search"><Search size={17}/><input aria-label="Search activity" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search history..."/></label>
        <label>Domain<select aria-label="Filter domain" value={domain} onChange={(e) => setDomain(e.target.value)}><option value="all">All domains</option><option value="tasks">Tasks</option><option value="notes">Notes</option><option value="events">Calendar</option></select></label>
        <label>Action<select aria-label="Filter action" value={action} onChange={(e) => setAction(e.target.value)}><option value="all">All actions</option>{ACTIONS.map((item) => <option key={item}>{item}</option>)}</select></label>
      </div>
      {!visible.length ? <div className="acenter-empty"><Activity size={34}/><h3>{activity.length ? "No matching activity" : "No activity recorded yet"}</h3><p>{activity.length ? "Try another search or filter." : "Create, edit, or delete a task, note, or event to see its history here."}</p></div> :
        <ol className="acenter-timeline">{visible.map((entry) => <li key={entry.id} className="acenter-row">
          <div className={`acenter-dot acenter-${entry.domain}`} aria-hidden="true"/>
          <div className="acenter-row-body"><div><strong>{DOMAIN_LABELS[entry.domain] || entry.domain} {entry.action}</strong><button type="button" onClick={() => navigate(ROUTES[entry.domain])} title="Open related section">{entry.title}</button></div>
          <p>{entry.project ? `Project: ${entry.project} · ` : ""}Ref: {entry.referenceId}</p>
          <small><Clock3 size={13}/><time dateTime={entry.at}>{new Date(entry.at).toLocaleString("id-ID")}</time></small></div>
        </li>)}</ol>}
    </section>
    <footer className="footer"><span>Command Center For Yours Self</span><span>Activity is stored locally via the repository layer · Last 500 actions</span></footer>
  </main>;
}
