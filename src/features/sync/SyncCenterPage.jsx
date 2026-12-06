import {useCallback,useEffect,useRef,useState} from 'react';
import {Cloud} from 'lucide-react';
import {useDataLayer} from '../../hooks/useDataLayer.js';
import {logout,whoAmI,syncNow,syncStatus,conflicts,resolveConflict,exportAccountBackup,restoreAccountBackup,enabled} from './syncEngine.js';
import './sync-center.css';
function downloadJson(data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`ccfs-account-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export default function SyncCenterPage(){
 const {layer,backend}=useDataLayer(),[account,setAccount]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),[status,setStatus]=useState(null),[items,setItems]=useState([]),[preview,setPreview]=useState(null),fileRef=useRef(null);
 const refresh=useCallback(async()=>{setStatus(await syncStatus());if(enabled()){try{setAccount(await whoAmI());setItems((await conflicts()).conflicts)}catch{setAccount(null)}}else{setAccount(null);setItems([])}},[]);
 useEffect(()=>{refresh().catch(()=>{});window.addEventListener('ccfs:auth-changed',refresh);const timer=setInterval(()=>{if(enabled()&&navigator.onLine)syncNow(layer).then(r=>{if(r?.imported)setNotice(`Imported ${r.imported} records. Reload CCFS before editing these collections.`);return refresh()}).catch(()=>{})},30000);return()=>{clearInterval(timer);window.removeEventListener('ccfs:auth-changed',refresh)}},[refresh,layer]);
 async function perform(fn){setBusy(true);setError('');setNotice('');try{await fn();await refresh()}catch(e){setError(e.message)}finally{setBusy(false)}}

 async function doSync(){await perform(async()=>{const result=await syncNow(layer);setNotice(`Sync: ${result.pushed||0} sent, ${result.imported||0} pulled, ${result.conflicted||0} conflicts, ${result.pending||0} queued.${result.imported?' Reload before continuing edits.':''}`)})}
 async function doResolve(item,choice){if(!window.confirm(`Resolve ${item.collection}/${item.record_id} using '${choice}'? This affects the remote account record.`))return;await perform(async()=>{await resolveConflict(layer,item,choice);setNotice('Conflict resolved. Reload CCFS before editing again.')})}
 async function importBackup(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>5*1024*1024){setError('Backup exceeds 5MB');return}try{const value=JSON.parse(await file.text());if(value.format!=='ccfs-account-backup-v1'||!Array.isArray(value.records))throw new Error('Invalid account backup');setPreview(value)}catch(err){setError(err.message)}}
 return <section className="sc-page">
  <header className="page-title"><span className="eyebrow">PHASE 4 Â· OPT-IN</span><h1>Account & Synchronization</h1><p>Connect an account when you want to back up and synchronize data. CCFS remains available offline.</p></header>
  <div className="panel sc-panel"><h2>Local storage & sync status</h2><p>Active local backend: <strong>{backend}</strong>. Queue and sync metadata: IndexedDB, separate from existing CCFS data.</p>
   <div className="sc-metrics"><div><small>Mode</small><strong>{status?.enabled?'Account sync enabled':'Local only'}</strong></div><div><small>Queued</small><strong>{status?.pending??'â€”'}</strong></div><div><small>Last successful sync</small><strong>{status?.lastSuccess?new Date(status.lastSuccess).toLocaleString('id-ID'):'Never'}</strong></div></div>
   {status?.errors?.length>0&&<div className="sc-issues"><strong>Pending issues</strong>{status.errors.map((e,i)=><p key={`${e.record}:${i}`}>{e.record}: {e.error}</p>)}</div>}
  </div>
  {!account?<section className="panel sc-panel sc-auth-cta">
   <div className="sc-auth-icon"><Cloud size={23}/></div>
   <h2>Connect your account</h2>
   <p>Your CCFS workspace works offline. Sign in only when you want cloud backup and multi-device sync.</p>
   <div className="sc-actions">
     <button type="button" className="primary-button" onClick={()=>window.dispatchEvent(new CustomEvent('ccfs:open-account'))}>Sign in</button>
     <button type="button" className="secondary-button" onClick={()=>window.dispatchEvent(new CustomEvent('ccfs:open-account',{detail:{mode:'register'}}))}>Create account</button>
   </div>
  </section>:<>
   <section className="panel sc-panel"><h2>Signed in as {account.email}</h2><div className="sc-actions"><button className="primary-button" disabled={busy} onClick={doSync}>Sync now</button><button className="secondary-button" disabled={busy} onClick={()=>perform(async()=>{downloadJson(await exportAccountBackup());setNotice('Account backup downloaded')})}>Download account backup</button><button className="secondary-button" disabled={busy} onClick={()=>perform(async()=>{await logout();setAccount(null)})}>Disconnect</button></div>
    <p className="sc-hint">Sync does not automatically override conflicts. A successful import changes local repositories; reload the page before further edits. Disconnect preserves local records and journal association.</p></section>
   <section className="panel sc-panel"><h2>Conflicts ({items.length})</h2><p>Always compare both versions. Newer timestamps do not decide which version wins.</p>
    {!items.length?<p className="sc-hint">No unresolved conflicts reported by the server.</p>:items.map(item=><article className="sc-conflict" key={item.conflict_id}><strong>{item.collection} / {item.record_id}</strong><p>Base version {item.base_version} Â· Remote version {item.remote_version}</p>
      <div className="sc-compare"><div><strong>Local / proposed</strong><pre>{JSON.stringify(item.local_deleted?{deleted:true}:item.local_payload,null,2)}</pre></div><div><strong>Remote / existing</strong><pre>{JSON.stringify(item.remote_deleted?{deleted:true}:item.remote_payload,null,2)}</pre></div></div>
      <div className="sc-actions"><button disabled={busy} className="secondary-button" onClick={()=>doResolve(item,'keep_remote')}>Keep remote</button><button disabled={busy} className="secondary-button" onClick={()=>doResolve(item,'keep_local')}>Keep local</button><button disabled={busy} className="secondary-button" onClick={()=>doResolve(item,'delete')}>Delete both</button></div></article>)}
   </section>
   <section className="panel sc-panel"><h2>Restore account backup</h2><p>Existing differing records are converted to conflicts, never silently overwritten. Max 500 records per request.</p>
    <button className="secondary-button" type="button" onClick={()=>fileRef.current?.click()}>Select account backup JSON</button><input ref={fileRef} hidden type="file" accept=".json,application/json" onChange={importBackup}/>
    {preview&&<div className="sc-actions"><span>{preview.records.length} records ready to review</span><button className="primary-button" disabled={busy||preview.records.length>500} onClick={()=>perform(async()=>{if(!window.confirm('Restore this account backup? Different records will become conflicts.'))return;const outcome=await restoreAccountBackup(preview);setPreview(null);setNotice(`Restore: ${outcome.created} created, ${outcome.unchanged} unchanged, ${outcome.conflicted} conflicts`)})}>Restore safely</button><button className="secondary-button" onClick={()=>setPreview(null)}>Cancel</button></div>}</section>
  </>}
  {notice&&<p role="status" className="sc-notice">{notice}</p>}{error&&<p role="alert" className="sc-error">{error}</p>}
 </section>
}

