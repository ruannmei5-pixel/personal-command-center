import {useState,useEffect} from 'react';
import {normalizeWidgets,restoreWidgets} from './widgetModel.js';
import {PROFILES,readProfile,readLayouts,initialLayout} from './profileModel.mjs';
import './workspace-profiles.css';
import {nextFocus} from './focusModel.mjs';
const KEY='ccfs.workspace.profiles.v1', ACTIVE='ccfs.workspace.active.v1';
function read(key){try{return localStorage.getItem(key)}catch{return null}}
export function useWorkspaceProfiles(widgets,setWidgets){
 const [profile,setProfile]=useState(()=>readProfile(read(ACTIVE)));
 const [layouts,setLayouts]=useState(()=>readLayouts(read(KEY)));
 const [focus,setFocus]=useState(false),[error,setError]=useState('');
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(layouts));localStorage.setItem(ACTIVE,profile);setError('')}catch{setError('Local profile storage unavailable; changes may be lost.')}},[layouts,profile]);
 useEffect(()=>{if(!focus)return;const exit=e=>{if(e.key==='Escape')setFocus(v=>nextFocus(v,'escape'))};window.addEventListener('keydown',exit);return()=>window.removeEventListener('keydown',exit)},[focus]);
 const record=profile==='personal'?widgets?.find(x=>x.id==='dashboard'):normalizeWidgets(layouts[profile]||initialLayout(profile,restoreWidgets()));
 const update=profile==='personal'?setWidgets:fn=>setLayouts(old=>{const current=normalizeWidgets(old[profile]||initialLayout(profile,restoreWidgets()));const next=typeof fn==='function'?fn([current]):fn;return {...old,[profile]:normalizeWidgets(next.find(x=>x.id==='dashboard'))}});
 const reset=()=>{if(profile!=='personal'&&window.confirm('Reset this profile layout?'))setLayouts(old=>{const next={...old};delete next[profile];return next})};
 return {profile,setProfile,record,update,focus,setFocus,error,reset};
}
export function WorkspaceControls({workspace:w}){return <section className="wp-controls panel"><div><strong>Workspace profile</strong><small>Independent layouts · local browser profiles</small></div><div className="wp-options">{PROFILES.map(p=><button key={p} type="button" className={w.profile===p?'primary-button':'secondary-button'} aria-pressed={w.profile===p} onClick={()=>w.setProfile(p)}>{p}</button>)}<button type="button" className="secondary-button" onClick={()=>w.setFocus(v=>nextFocus(v,'toggle'))} aria-pressed={w.focus}>{w.focus?'Exit focus (Esc)':'Focus mode'}</button><button type="button" className="secondary-button" onClick={async e=>{const element=e.currentTarget.closest('main');try{if(document.fullscreenElement){await document.exitFullscreen()}else if(element?.requestFullscreen){await element.requestFullscreen()}else{w.setFocus(true)}}catch{w.setFocus(true)}}}>Fullscreen / Exit</button>{w.profile!=='personal'&&<button type="button" className="secondary-button" onClick={w.reset}>Reset profile</button>}</div>{w.error&&<p role="alert">{w.error}</p>}</section>}
