from pathlib import Path
from datetime import datetime
import argparse, shutil, sys

p=argparse.ArgumentParser(description='CCFS Settings & Account UI Hotfix')
p.add_argument('project', help='CCFS project root')
p.add_argument('--check',action='store_true',help='Inspect expected files/anchors without writing')
a=p.parse_args()
root=Path(a.project).expanduser().resolve()

settings=root/'src/Settings.jsx'
header=root/'src/components/layout/Header.jsx'
shell=root/'src/app/AppShell.jsx'
sync=root/'src/features/sync/SyncCenterPage.jsx'
engine=root/'src/features/sync/syncEngine.js'
css=root/'src/features/sync/sync-center.css'
ui_css=root/'src/styles/settings-account-ui.css'

paths=[settings,header,shell,sync,engine,css]
for f in paths:
 if not f.is_file(): sys.exit(f'ERROR: required file not found: {f}')

def replace_once(s,old,new,detail):
 if new in s: return s
 if s.count(old)!=1: raise ValueError(f'{detail}: expected one anchor, found {s.count(old)}')
 return s.replace(old,new,1)

def patch_settings(s):
 s=replace_once(s,'import { useState } from "react";', 'import { useEffect, useState } from "react";\nimport SyncCenterPage from "./features/sync/SyncCenterPage.jsx";', 'settings imports')
 anchor='  const [notice, setNotice] = useState(null);'
 block='''  const tabFromHash = () => {
    const value = new URLSearchParams(window.location.hash.split("?")[1] || "").get("tab");
    return ["general", "workspace", "data", "account"].includes(value) ? value : "general";
  };
  const [activeTab, setActiveTab] = useState(tabFromHash);
  useEffect(() => {
    const onHashChange = () => setActiveTab(tabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  function chooseTab(tab) {
    setActiveTab(tab);
    window.location.hash = `#/settings?tab=${tab}`;
  }
'''
 s=replace_once(s,anchor,anchor+'\n'+block,'settings state')
 anchor='''      {/* PROFILE */}'''
 tabs='''      <nav className="ccfs-settings-tabs" aria-label="Settings categories">
        {[
          ["general", "General", User],
          ["workspace", "Workspace", SlidersHorizontal],
          ["data", "Data & Backup", Database],
          ["account", "Account & Sync", Cloud],
        ].map(([id, label, Icon]) => (
          <button key={id} type="button" className={`ccfs-settings-tab ${activeTab === id ? "is-active" : ""}`}
            aria-current={activeTab === id ? "page" : undefined} onClick={() => chooseTab(id)}>
            <Icon size={16} /><span>{label}</span>
          </button>
        ))}
      </nav>
      {activeTab === "general" && <>
      {/* PROFILE */}'''
 s=replace_once(s,anchor,tabs,'settings tab nav')
 s=replace_once(s,'  Trash2,\n  RotateCcw,','  Trash2,\n  Cloud,\n  RotateCcw,','settings icon')
 s=replace_once(s,'      {/* WORKSPACE */}','      </>}\n      {activeTab === "workspace" && <>\n      {/* WORKSPACE */}','workspace group')
 s=replace_once(s,'      {/* DATA */}','      </>}\n      {activeTab === "data" && <>\n      {/* DATA */}','data group')
 s=replace_once(s,'      <footer className="footer">','      </>}\n      {activeTab === "account" && <SyncCenterPage />}\n      <footer className="footer">','account group')
 return s

def patch_shell(s):
 old='''          <>
          <SettingsPage'''
 s=replace_once(s,old,'          <SettingsPage','shell settings start')
 old='''          />
          <SyncCenterPage />
          </>
        );'''
 s=replace_once(s,old,'          />\n        );','shell settings end')
 s=s.replace('const SyncCenterPage = lazy(() => import("../features/sync/SyncCenterPage.jsx"));\n','')
 return s

def patch_sync(s):
 s=replace_once(s,'<main className="page-content sc-page">','<section className="sc-page">','sync root')
 # Closing nested main tag at function return end.
 if s.rstrip().endswith('</main>\n}'):
  s=s.rstrip()[:-len('</main>\n}')]+ '</section>\n}\n'
 elif '</section>\n}' not in s: raise ValueError('sync root closing tag mismatch')
 s=s.replace('Password (12+ characters)','Password (8+ characters)')
 s=s.replace('minLength={8} type="password"','minLength={mode===\'register\'?8:undefined} type="password"')
 s=s.replace('<h1>Hybrid Sync Center</h1>','<h1>Account & Synchronization</h1>')
 s=s.replace('Local-first storage, optional account backup and versioned synchronization. No cloud account required to use CCFS.','Connect an account when you want to back up and synchronize data. CCFS remains available offline.')
 s=s.replace("{mode==='login'?'Connect account':'Create account'}","{mode==='login'?'Sign in to your account':'Create your account'}")
 s=s.replace('Passwords and session cookies are never stored in localStorage. Use an account you control.','Your password is not saved in localStorage. Signing in enables optional sync.')
 s=s.replace('If this browser was previously linked to a different account, sign-in is blocked to avoid mixing local records. Use a separate browser profile.','Your existing local data stays on this device. Use a different browser profile for a different CCFS account.')
 return s

HEADER='''import { Bell, Menu, Moon, Sun, UserRound, LogIn } from "lucide-react";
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
'''

def patch_engine(s):
 old="localStorage.setItem(SYNC_ACCOUNT,who.id);localStorage.setItem(SYNC_ENABLED,'1');return who;"
 new="localStorage.setItem(SYNC_ACCOUNT,who.id);localStorage.setItem(SYNC_ENABLED,'1');window.dispatchEvent(new Event('ccfs:auth-changed'));return who;"
 s=replace_once(s,old,new,'login event')
 old="localStorage.removeItem(SYNC_ENABLED)}"
 new="localStorage.removeItem(SYNC_ENABLED);window.dispatchEvent(new Event('ccfs:auth-changed'))}"
 s=replace_once(s,old,new,'logout event')
 return s

CSS='''/* Phase 4 UI: Settings categories and account entry in the header */
.settings-page {max-width:1100px;}
.ccfs-settings-tabs{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px;margin:0 0 24px;border:1px solid var(--border);border-radius:14px;background:var(--surface);}
.ccfs-settings-tab{appearance:none;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--muted);display:inline-flex;gap:9px;align-items:center;justify-content:center;padding:12px 16px;font:inherit;font-size:12px;font-weight:700;min-height:42px;cursor:pointer;transition:background .15s,border-color .15s;}
.ccfs-settings-tab:hover{color:var(--text);background:var(--surface-soft);}
.ccfs-settings-tab.is-active{background:var(--accent-soft);border-color:var(--accent);color:var(--accent);}
.ccfs-settings-tab:focus-visible,.ccfs-account-header:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
.ccfs-account-header{display:inline-flex;align-items:center;gap:8px;background:var(--accent-soft);border:1px solid var(--border);color:var(--accent);border-radius:10px;padding:9px 13px;font:inherit;font-size:12px;font-weight:750;white-space:nowrap;cursor:pointer;}
.ccfs-account-header:hover{border-color:var(--accent);}
@media(max-width:650px){.ccfs-settings-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px}.ccfs-settings-tab{padding:11px 7px;font-size:11px}.ccfs-account-header{padding:10px}.ccfs-account-header span{display:none}}
'''

SYNC_CSS='''/* Cohesive account sync presentation within Settings tab */
.sc-page{max-width:100%;display:flex;flex-direction:column;gap:16px;min-width:0;}
.sc-page .page-title{margin:0 0 2px;}
.sc-page .page-title h1{font-size:clamp(23px,3vw,29px);letter-spacing:-.5px;}
.sc-page .page-title p{font-size:12px;line-height:1.7;max-width:680px;}
.sc-page .sc-panel{margin:0;padding:24px;border-radius:14px;}
.sc-page .sc-panel h2{font-size:16px;letter-spacing:-.2px;margin-bottom:5px;}
.sc-page .sc-panel>p{font-size:12px;line-height:1.7;margin:6px 0 16px;}
.sc-page .sc-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.sc-page .sc-metrics>div{padding:18px;border-radius:12px;gap:9px;}
.sc-page .sc-metrics strong{font-size:14px;}
.sc-page .sc-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;max-width:100%;align-items:end;}
.sc-page .sc-form label{font-size:12px;font-weight:600;gap:9px;min-width:0;}
.sc-page .sc-form input{width:100%;min-width:0;min-height:45px;border-radius:10px;}
.sc-page .sc-form input:focus{outline:2px solid var(--accent);outline-offset:1px;}
.sc-page .sc-form .sc-actions{grid-column:1/-1;margin-top:5px;}
.sc-page .sc-actions button{min-height:39px;cursor:pointer;}
.sc-page .sc-issues{border-radius:11px;}
.sc-page .sc-hint{font-size:11px!important;line-height:1.7;}
.sc-page .sc-conflict{border-radius:12px;}
.sc-page .sc-notice,.sc-page .sc-error{margin:0;}
@media(max-width:750px){.sc-page .sc-form,.sc-page .sc-metrics,.sc-page .sc-compare{grid-template-columns:1fr}.sc-page .sc-panel{padding:18px}}
'''

original={f:f.read_text(encoding='utf8') for f in paths}
try:
 modified={settings:patch_settings(original[settings]),shell:patch_shell(original[shell]),sync:patch_sync(original[sync]),engine:patch_engine(original[engine]),header:HEADER,css:original[css] if SYNC_CSS in original[css] else original[css]+'\n'+SYNC_CSS,ui_css:CSS}
except Exception as e:
 sys.exit(f'FAILED preflight: {e}')
print('Preflight OK. Files:',len(modified))
for f,new in modified.items():
 print('  '+str(f.relative_to(root))+ (' [unchanged]' if f.exists() and f.read_text(encoding='utf8')==new else ' [update]'))
if a.check: sys.exit(0)
backup=root/f'ccfs-settings-account-ui-backup-{datetime.now():%Y%m%d-%H%M%S}'
for f,new in modified.items():
 backup_file=backup/f.relative_to(root)
 if f.exists(): backup_file.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,backup_file)
for f,new in modified.items():
 f.parent.mkdir(parents=True,exist_ok=True);f.write_text(new,encoding='utf8')
print('INSTALLED. Backups:',backup)
print('Next: npm test && npm run lint && npm run build')
