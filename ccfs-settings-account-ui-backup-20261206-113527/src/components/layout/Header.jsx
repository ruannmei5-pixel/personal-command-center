import { Bell, Menu, Moon, Sun, UserRound, LogIn } from "lucide-react";
import { useEffect, useState } from "react";
import { enabled, whoAmI } from "../../features/sync/syncEngine.js";
import "../../styles/settings-account-ui.css";

export default function Header({ title, theme, toggleTheme, setOpen }) {
  const [account, setAccount] = useState(null);
  useEffect(() => {
    let alive = true;
    async function refresh() {
      if (!enabled()) { if (alive) setAccount(null); return; }
      try {
        const current = await whoAmI();
        if (alive) setAccount(current);
      } catch {
        if (alive) setAccount(null);
      }
    }
    refresh();
    window.addEventListener("ccfs:auth-changed", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("ccfs:auth-changed", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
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
        <div className="status-indicator"><span className="status-dot" />All systems normal</div>
        <button className="ccfs-account-header" type="button" aria-label={account ? "Open account and synchronization settings" : "Sign in to CCFS account"}
          title={account ? account.email : "Sign in / Create account"} onClick={() => { window.location.hash = "#/settings?tab=account"; }}>
          {account ? <UserRound size={17} /> : <LogIn size={17} />}
          <span>{account ? "Account" : "Sign in"}</span>
        </button>
        <button className="icon-button" aria-label="Notifications"><Bell size={19} /></button>
        <button className="icon-button theme-button" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
    </header>
  );
}
