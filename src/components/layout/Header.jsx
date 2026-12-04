import { Bell, Menu, Moon, Sun } from "lucide-react";

export default function Header({ title, theme, toggleTheme, setOpen }) {
  return (
    <header className="header">
      <div className="header-left">
        <button className="mobile-menu" aria-label="Open navigation" onClick={() => setOpen(true)}>
          <Menu size={21} />
        </button>

        <div>
          <span className="breadcrumb">Workspace /</span>
          <strong>{title}</strong>
        </div>
      </div>

      <div className="header-actions">
        <div className="status-indicator">
          <span className="status-dot"></span>
          All systems normal
        </div>

        <button className="icon-button" aria-label="Notifications">
          <Bell size={19} />
        </button>

        <button className="icon-button theme-button" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
    </header>
  );
}
