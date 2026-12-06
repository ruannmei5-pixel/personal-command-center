import { Command, X } from "lucide-react";

const GROUPS = [
  { id: "workspace", label: "WORKSPACE" },
  { id: "engineering", label: "ENGINEERING" },
  { id: "intelligence", label: "INTELLIGENCE" },
  { id: "system", label: "SYSTEM" },
];

function NavButton({ item, active, onNavigate, onDone }) {
  const Icon = item.icon;
  return (
    <button type="button" className={`nav-item ${active ? "active" : ""}`}
      aria-current={active ? "page" : undefined}
      title={item.label || item.id}
      onClick={() => {
        if (item.id === "Command Palette") {
          window.dispatchEvent(new Event("ccfs:open-command-palette"));
        } else {
          onNavigate(item.id);
        }
        onDone();
      }}>
      <Icon size={19} aria-hidden="true" />
      <span>{item.label || item.id}</span>
      {item.badge && <span className="new-tag">{item.badge}</span>}
    </button>
  );
}

export default function Sidebar({ items, activeId, onNavigate, open, setOpen, profileName }) {
  const close = () => setOpen(false);
  return (
    <aside className={`sidebar ccfs-grouped-sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon"><Command size={22} /></div>
        <div><h2>CCFS</h2><span>COMMAND CENTER FOR YOURS SELF</span></div>
        <button type="button" className="mobile-close" aria-label="Close navigation" onClick={close}><X size={20}/></button>
      </div>
      <nav className="navigation ccfs-grouped-nav" aria-label="Main navigation">
        {GROUPS.map(group => (
          <div className="ccfs-nav-group" key={group.id}>
            <div className="nav-label">{group.label}</div>
            {items.filter(item => item.group === group.id).map(item => (
              <NavButton key={item.id} item={item} active={activeId === item.id}
                onNavigate={onNavigate} onDone={close}/>
            ))}
          </div>
        ))}
      </nav>
      <div className="profile">
        <div className="avatar">{(profileName || "Y").charAt(0).toUpperCase()}</div>
        <div><strong>{profileName || "Your Workspace"}</strong><span>Personal Account</span></div>
      </div>
    </aside>
  );
}
