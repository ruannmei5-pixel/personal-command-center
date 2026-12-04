import { Command, X } from "lucide-react";

function NavButton({ item, active, onNavigate, onDone }) {
  const Icon = item.icon;
  return (
    <button
      className={`nav-item ${active ? "active" : ""}`}
      aria-current={active ? "page" : undefined}
      onClick={() => {
        onNavigate(item.id);
        onDone();
      }}
    >
      <Icon size={19} />
      <span>{item.id}</span>
      {item.badge && <span className="new-tag">{item.badge}</span>}
    </button>
  );
}

// Navigation comes from the route table (items), grouped as "workspace" and "preferences".
export default function Sidebar({ items, activeId, onNavigate, open, setOpen, profileName }) {
  const close = () => setOpen(false);

  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon">
          <Command size={22} />
        </div>

        <div>
          <h2>Command Center</h2>
          <span>YOUR PERSONAL SPACE</span>
        </div>

        <button className="mobile-close" aria-label="Close navigation" onClick={close}>
          <X size={20} />
        </button>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <nav className="navigation" aria-label="Workspace">
        {items
          .filter((item) => item.group === "workspace")
          .map((item) => (
            <NavButton key={item.id} item={item} active={activeId === item.id} onNavigate={onNavigate} onDone={close} />
          ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="nav-label">PREFERENCES</div>

        {items
          .filter((item) => item.group === "preferences")
          .map((item) => (
            <NavButton key={item.id} item={item} active={activeId === item.id} onNavigate={onNavigate} onDone={close} />
          ))}

        <div className="profile">
          <div className="avatar">{(profileName || "Y").charAt(0).toUpperCase()}</div>

          <div>
            <strong>{profileName || "Your Workspace"}</strong>
            <span>Personal Account</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
