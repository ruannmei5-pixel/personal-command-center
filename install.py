from pathlib import Path
from datetime import datetime
import argparse, shutil, sys

parser=argparse.ArgumentParser(description='CCFS Account Modal + Sync Center UI patch')
parser.add_argument('project',help='CCFS project root')
parser.add_argument('--check',action='store_true',help='Preflight without editing files')
args=parser.parse_args()
root=Path(args.project).expanduser().resolve()
assets=Path(__file__).parent/'files'
shell=root/'src/app/AppShell.jsx'
header=root/'src/components/layout/Header.jsx'
sync=root/'src/features/sync/SyncCenterPage.jsx'
modal=root/'src/features/auth/AccountModal.jsx'
modal_css=root/'src/features/auth/account-modal.css'
sync_css=root/'src/features/sync/sync-center.css'
expected=[shell,header,sync,sync_css,root/'src/features/sync/syncEngine.js']
for file in expected:
    if not file.exists():sys.exit('Missing file: '+str(file))

class PatchError(Exception):pass

def replace_once(s,old,new,description):
    if old not in s:raise PatchError(f'{description}: cannot locate source anchor')
    return s.replace(old,new,1)

def patch_shell(s):
    if 'AccountModal' in s and 'ccfs:open-account' in s:
        return s
    s=replace_once(s,'import { Suspense, lazy, useEffect, useState } from "react";','import { Suspense, lazy, useCallback, useEffect, useState } from "react";\nimport AccountModal from "../features/auth/AccountModal.jsx";','AppShell imports')
    s=replace_once(s,'  const [menuOpen, setMenuOpen] = useState(false);','''  const [menuOpen, setMenuOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState("login");
  const closeAccountModal = useCallback(() => setAccountModalOpen(false), []);
  useEffect(() => {
    const openAccount = (event) => {
      setAccountModalMode(event.detail?.mode === "register" ? "register" : "login");
      setAccountModalOpen(true);
    };
    window.addEventListener("ccfs:open-account", openAccount);
    return () => window.removeEventListener("ccfs:open-account", openAccount);
  }, []);''','AppShell state')
    # Existing hotfix passes onAccountClick; use that rather than adding new routing.
    s=replace_once(s,'onAccountClick={() => { window.location.hash = "#/settings?tab=account"; }}','onAccountClick={() => { setAccountModalMode("login"); setAccountModalOpen(true); }}','AppShell header prop')
    s=replace_once(s,'      <ActivityTracker data={data} />','''      <AccountModal
        open={accountModalOpen}
        initialMode={accountModalMode}
        onClose={closeAccountModal}
        onOpenSync={() => {
          setAccountModalOpen(false);
          window.location.hash = "#/settings?tab=account";
        }}
      />
      <ActivityTracker data={data} />''','AppShell modal')
    return s

def patch_header(s):
    if 'onAccountClick' in s: return s
    s=replace_once(s,'export default function Header({ title, theme, toggleTheme, setOpen })','export default function Header({ title, theme, toggleTheme, setOpen, onAccountClick })','Header signature')
    s=replace_once(s,'onClick={() => { window.location.hash = "#/settings?tab=account"; }}','onClick={onAccountClick}','Header account button')
    return s

def patch_sync(s):
    if 'ccfs:open-account' in s and 'sc-auth-cta' in s:return s
    s=replace_once(s,",[email,setEmail]=useState(''),[password,setPassword]=useState(''),[mode,setMode]=useState('login')",'', 'SyncCenter form states')
    first=s.index(' async function signup(e){') if ' async function signup(e){' in s else -1
    if first<0:raise PatchError('SyncCenter signup function not found')
    end=s.index('\n async function doSync()',first)
    s=s[:first]+s[end:]
    start=s.index('  {!account?<section className="panel sc-panel">')
    suffix='</section>:<>'
    stop=s.index(suffix,start)+len(suffix)
    replacement='''  {!account?<section className="panel sc-panel sc-auth-cta">
   <div className="sc-auth-icon"><Cloud size={23}/></div>
   <h2>Connect your account</h2>
   <p>Your CCFS workspace works offline. Sign in only when you want cloud backup and multi-device sync.</p>
   <div className="sc-actions">
     <button type="button" className="primary-button" onClick={()=>window.dispatchEvent(new CustomEvent('ccfs:open-account'))}>Sign in</button>
     <button type="button" className="secondary-button" onClick={()=>window.dispatchEvent(new CustomEvent('ccfs:open-account',{detail:{mode:'register'}}))}>Create account</button>
   </div>
  </section>:<>'''
    s=s[:start]+replacement+s[stop:]
    s=replace_once(s,"import {useCallback,useEffect,useRef,useState} from 'react';", "import {useCallback,useEffect,useRef,useState} from 'react';\nimport {Cloud} from 'lucide-react';",'SyncCenter icon')
    s=replace_once(s,'register,login,logout,whoAmI','logout,whoAmI','SyncCenter import cleanup')
    s=replace_once(s,'catch{setAccount(null)}}},[]);','catch{setAccount(null)}}else{setAccount(null);setItems([])}},[]);','SyncCenter logged out state')
    # Make Sync Center immediately pick up login/logout events from modal.
    s=replace_once(s," useEffect(()=>{refresh().catch(()=>{});const timer=setInterval", " useEffect(()=>{refresh().catch(()=>{});window.addEventListener('ccfs:auth-changed',refresh);const timer=setInterval",'SyncCenter auth refresh')
    s=replace_once(s,'return()=>clearInterval(timer)},[refresh,layer]);',"return()=>{clearInterval(timer);window.removeEventListener('ccfs:auth-changed',refresh)}},[refresh,layer]);",'SyncCenter auth cleanup')
    return s

def patch_css(s):
    marker='/* CCFS modal authentication CTA */'
    if marker in s:return s
    return s+'''\n'''+marker+'''
.sc-auth-cta{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.sc-auth-cta .sc-auth-icon{display:grid;place-items:center;width:49px;height:49px;border-radius:13px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--border)}
.sc-auth-cta h2{margin:4px 0 0}
.sc-auth-cta p{max-width:600px;margin:0!important}
.sc-auth-cta .sc-actions{margin-top:9px}
'''

try:
    updated={shell:patch_shell(shell.read_text(encoding='utf-8')),
             header:patch_header(header.read_text(encoding='utf-8')),
             sync:patch_sync(sync.read_text(encoding='utf-8')),
             sync_css:patch_css(sync_css.read_text(encoding='utf-8')),
             modal:(assets/'src/features/auth/AccountModal.jsx').read_text(encoding='utf-8'),
             modal_css:(assets/'src/features/auth/account-modal.css').read_text(encoding='utf-8')}
except (PatchError,ValueError) as error:
    sys.exit(f'Preflight failed: {error}\nNo files changed.')
print('Preflight OK:')
for p,v in updated.items():print(' ',p.relative_to(root),'[unchanged]' if p.exists() and p.read_text(encoding='utf8')==v else '[update]')
if args.check:sys.exit(0)
backup=root/f'ccfs-account-modal-backup-{datetime.now():%Y%m%d-%H%M%S}'
for p in updated:
    if p.exists():
        dest=backup/p.relative_to(root)
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(p,dest)
for p,v in updated.items():
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(v,encoding='utf8')
print('INSTALLED; backup:',backup)
print('Run: npm test ; npm run lint ; npm run build')
