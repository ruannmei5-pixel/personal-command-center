export const KEY='ccfs-security-journal-v1';
const kinds=['login','logout','review','reminder'];
export function clean(raw){const v=raw&&typeof raw==='object'?raw:{};return {reviews:v.reviews&&typeof v.reviews==='object'&&!Array.isArray(v.reviews)?v.reviews:{}, reminders:v.reminders&&typeof v.reminders==='object'&&!Array.isArray(v.reminders)?v.reminders:{},events:Array.isArray(v.events)?v.events.filter(e=>e&&kinds.includes(e.kind)&&typeof e.at==='string'&&Number.isFinite(Date.parse(e.at))).slice(-200).map(e=>({kind:e.kind,at:e.at})):[]};}
export function readJournal(storage){try{return clean(JSON.parse(storage.getItem(KEY)||'{}'))}catch{return clean(null)}}
export function commit(storage,fn){try{const next=clean(fn(readJournal(storage)));storage.setItem(KEY,JSON.stringify(next));return true}catch{return false}}
export function addEvent(j,kind,at=new Date().toISOString()){return clean({...j,events:[...j.events,{kind,at}]});}
export function recordAuth(kind){try{commit(window.localStorage,j=>addEvent(j,kind));}catch{/* storage unavailable */}}
export function validDate(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;}
export function reminderStatus(date,today){return !validDate(date)||!validDate(today)?'Not scheduled':date<today?'Overdue':date===today?'Due today':'Scheduled';}
