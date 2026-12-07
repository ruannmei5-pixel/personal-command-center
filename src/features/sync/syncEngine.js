import {recordAuth} from '../engineering/security/securityJournal.mjs';
// Optional account sync, separate from CCFS's existing local repository contract.
// NEVER changes the local data backend automatically. Local data remains authoritative for edits.
import {COLLECTION_NAMES} from '../../services/storage/collections.js';
const BASE='/api/sync';
const DB_NAME='ccfs-sync-journal-v1';
const storeNames=['queue','shadow','meta'];
export const SYNC_ENABLED='ccfs-sync-enabled';
export const SYNC_ACCOUNT='ccfs-sync-account';
const key=(collection,id)=>`${collection}:${id}`;
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function openDb(){return new Promise((resolve,reject)=>{
 const request=indexedDB.open(DB_NAME,1);
 request.onupgradeneeded=()=>{for(const name of storeNames)if(!request.result.objectStoreNames.contains(name))request.result.createObjectStore(name,{keyPath:'key'})};
 request.onerror=()=>reject(request.error);request.onsuccess=()=>resolve(request.result);
});}
async function txRun(db,names,mode,handler){return new Promise((resolve,reject)=>{
 const tx=db.transaction(names,mode);let result;
 tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Journal transaction aborted'));
 try{result=handler(tx)}catch(e){tx.abort();reject(e)};
});}
export async function journalGet(store,k){const db=await openDb();try{return await new Promise((resolve,reject)=>{
 const t=db.transaction(store,'readonly'),r=t.objectStore(store).get(k);
 r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);
 });}finally{db.close()}}
async function journalList(store){const db=await openDb();try{return await new Promise((resolve,reject)=>{
 const r=db.transaction(store,'readonly').objectStore(store).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });}finally{db.close()}}
async function journalPut(store,entry){const db=await openDb();try{await txRun(db,[store],'readwrite',t=>t.objectStore(store).put(entry))}finally{db.close()}}
async function journalDelete(store,k){const db=await openDb();try{await txRun(db,[store],'readwrite',t=>t.objectStore(store).delete(k))}finally{db.close()}}
async function journalClear(){const db=await openDb();try{await txRun(db,storeNames,'readwrite',t=>{for(const s of storeNames)t.objectStore(s).clear()})}finally{db.close()}}
export async function api(path,method='GET',body){
 const response=await fetch(BASE+path,{method,credentials:'same-origin',cache:'no-store',headers:{'X-CCFS-Client':'1',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 let data;try{data=await response.json()}catch{throw new Error('Sync server did not return JSON')}
 if(!response.ok){const e=new Error(data.error||`Sync server HTTP ${response.status}`);e.status=response.status;throw e}
 return data;
}
export async function register(email,password){return api('/register','POST',{email,password})}
export async function login(email,password){const who=await api('/login','POST',{email,password});recordAuth('login');
 const pinned=localStorage.getItem(SYNC_ACCOUNT);if(pinned&&pinned!==who.id){await api('/logout','POST').catch(()=>{});throw new Error('Local sync journal is already linked to another account. Use a separate browser profile to prevent data mixing.')}
 localStorage.setItem(SYNC_ACCOUNT,who.id);localStorage.setItem(SYNC_ENABLED,'1');window.dispatchEvent(new Event('ccfs:auth-changed'));return who;}
export async function logout(){await api('/logout','POST').then(()=>recordAuth('logout')).catch(()=>{});localStorage.removeItem(SYNC_ENABLED);window.dispatchEvent(new Event('ccfs:auth-changed'))}
export async function whoAmI(){const who=await api('/me');const pinned=localStorage.getItem(SYNC_ACCOUNT);
 if(pinned&&pinned!==who.id)throw new Error('Account mismatch: sync was blocked to protect local data');return who;}
export function enabled(){return localStorage.getItem(SYNC_ENABLED)==='1'}
export async function unlinkAccount({confirmLocal=false}={}){
 if(!confirmLocal)throw new Error('Explicit journal reset confirmation required');
 await journalClear();localStorage.removeItem(SYNC_ENABLED);localStorage.removeItem(SYNC_ACCOUNT);
}
export async function stageLocalChanges(layer){
 const saved=await journalList('shadow');const shadow=new Map(saved.map(e=>[e.key,e]));
 const queued=new Map((await journalList('queue')).map(e=>[e.key,e]));
 const ops=[];
 for(const collection of COLLECTION_NAMES){
  const {items}=await layer.repositories[collection].load();const current=new Map(items.map(item=>[key(collection,item.id),item]));
  for(const [k,payload] of current){const known=shadow.get(k),pending=queued.get(k);
   if(known&&equal(known.payload,payload)&&!known.deleted){if(pending&&!pending.blocked)await journalDelete('queue',k);continue}
   if(pending&&equal(pending.payload,payload)&&pending.action==='put')continue;
   ops.push({key:k,opId:crypto.randomUUID(),collection,recordId:payload.id,action:'put',payload,baseVersion:known?.version||0,attempts:0,nextAt:0});
  }
  for(const [k,known] of shadow){if(known.collection!==collection||known.deleted||current.has(k))continue;
   const pending=queued.get(k);if(pending&&pending.action==='delete')continue;
   ops.push({key:k,opId:crypto.randomUUID(),collection,recordId:known.recordId,action:'delete',payload:null,baseVersion:known.version,attempts:0,nextAt:0});
  }
 }
 for(const op of ops)await journalPut('queue',op);return ops.length;
}
const backoff=attempt=>Math.min(60000,1000*2**Math.min(attempt,6));
// A single browser tab syncs at a time. Even duplicate POSTs are idempotent by UUID on the server.
let inProgress=null;
export async function syncNow(layer){
 if(inProgress)return inProgress;
 inProgress=(async()=>{
  if(!enabled())return {state:'disabled'};
  await stageLocalChanges(layer);
  if(!navigator.onLine)return {state:'offline',pending:(await journalList('queue')).length};
  await whoAmI();
  let pushed=0,conflicted=0,imported=0,hasLocalUpdates=false;
  const ops=await journalList('queue');
  for(const op of ops){if(op.blocked||op.nextAt>Date.now())continue;
   try{
    const {results}=await api('/push','POST',{operations:[{opId:op.opId,action:op.action,collection:op.collection,recordId:op.recordId,baseVersion:op.baseVersion,payload:op.payload}]});
    const result=results[0];
    if(result.status==='applied'){
     // If a newer local edit replaced this queued op, do not destroy it.
     const latest=await journalGet('queue',op.key);
     if(latest?.opId===op.opId){await journalPut('shadow',{key:op.key,collection:op.collection,recordId:op.recordId,version:result.version,payload:op.payload,deleted:op.action==='delete'});await journalDelete('queue',op.key)}
     pushed++;
    }else if(result.status==='conflict'){
     const current=await journalGet('queue',op.key);
     if(current?.opId===op.opId)await journalPut('queue',{...current,blocked:true,conflictId:result.conflictId});conflicted++;
    }
   }catch(err){const current=await journalGet('queue',op.key);if(current?.opId===op.opId)await journalPut('queue',{...current,attempts:current.attempts+1,nextAt:Date.now()+backoff(current.attempts),blocked:err.status===400,lastError:String(err.message).slice(0,200)});if(err.status===401||err.status===403)throw err}
  }
  // Pull all pages from an immutable cursor; never overwrite a dirty local record.
  let cursor=(await journalGet('meta','cursor'))?.value||'0';
  for(let pages=0;pages<100;pages++){
   const page=await api(`/pull?cursor=${encodeURIComponent(cursor)}`);
   for(const remote of page.changes){
    const k=key(remote.collection,remote.record_id),pending=await journalGet('queue',k);
    if(pending){cursor=remote.seq;continue}
    const shadow=await journalGet('shadow',k);
    const repo=layer.repositories[remote.collection];
    if(!repo){cursor=remote.seq;continue}
    const local=await repo.getById(remote.record_id);
    // No shadow means an unsynced local record, even if it was not queued yet.
    if(local&&(!shadow||!equal(shadow.payload,local))){
     const created={key:k,opId:crypto.randomUUID(),collection:remote.collection,recordId:remote.record_id,action:'put',payload:local,baseVersion:shadow?.version||0,attempts:0,nextAt:0};
     await journalPut('queue',created);cursor=remote.seq;continue;
    }
    if(remote.deleted_at){if(local)await repo.remove(remote.record_id)}
    else if(remote.payload){await repo.put(remote.payload)}
    await journalPut('shadow',{key:k,collection:remote.collection,recordId:remote.record_id,version:remote.version,payload:remote.payload,deleted:Boolean(remote.deleted_at)});
    imported++;hasLocalUpdates=true;cursor=remote.seq;
   }
   cursor=page.cursor;await journalPut('meta',{key:'cursor',value:cursor});
   if(!page.hasMore)break;
   if(pages===99)throw new Error('Too many sync pages; retry to continue');
  }
  await journalPut('meta',{key:'lastSuccess',value:new Date().toISOString()});
  return {state:'connected',pushed,conflicted,imported,hasLocalUpdates,pending:(await journalList('queue')).length};
 })();try{return await inProgress}finally{inProgress=null}
}
export async function syncStatus(){const ops=await journalList('queue');return {enabled:enabled(),linked:localStorage.getItem(SYNC_ACCOUNT),pending:ops.length,errors:ops.filter(o=>o.lastError||o.blocked).slice(0,10).map(o=>({record:`${o.collection}/${o.recordId}`,error:o.lastError||(o.conflictId?'Conflict awaiting review':'Blocked')})),lastSuccess:(await journalGet('meta','lastSuccess'))?.value||null}}
export async function conflicts(){return api('/conflicts')}
export async function resolveConflict(layer,conflict,choice){
 const current=await layer.repositories[conflict.collection].getById(conflict.record_id);
 if(!equal(current,conflict.local_deleted?null:conflict.local_payload))throw new Error('Local record changed after this conflict was created. Review and sync the newest edit before resolving.');
 const output=await api(`/conflicts/${conflict.conflict_id}/resolve`,'POST',{choice});
 const k=key(conflict.collection,conflict.record_id),repo=layer.repositories[conflict.collection];
 const desired=choice==='keep_remote'?conflict.remote_payload:choice==='delete'?null:conflict.local_payload;
 if(desired)await repo.put(desired);else await repo.remove(conflict.record_id);
 await journalDelete('queue',k);
 const nextVersion=choice==='keep_remote'?Number(conflict.remote_version):Number(output.version);
 await journalPut('shadow',{key:k,collection:conflict.collection,recordId:conflict.record_id,version:nextVersion,payload:desired,deleted:desired===null});
 return output;
}
export async function exportAccountBackup(){return api('/backup')}
export async function restoreAccountBackup(backup){return api('/backup/restore','POST',backup)}
