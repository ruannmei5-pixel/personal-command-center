import test from 'node:test';import assert from 'node:assert/strict';import {clean,commit,readJournal,addEvent,validDate,reminderStatus} from '../../src/features/engineering/security/securityJournal.mjs';
const store=()=>{let v;return {getItem:()=>v,setItem:(_,x)=>v=x}};
test('empty and corrupt storage',()=>{assert.deepEqual(readJournal({getItem:()=>'{'}),clean(null))});
test('preserves reviews and events',()=>{const s=store();assert.ok(commit(s,j=>({...j,reviews:{a:{updates:{state:'pass'}}}})));assert.ok(commit(s,j=>addEvent(j,'login')));assert.equal(readJournal(s).events.length,1);assert.ok(readJournal(s).reviews.a)});
test('bounded journal and no credential fields',()=>{const j=clean({events:Array.from({length:220},()=>({kind:'login',at:'2026-12-07T00:00:00Z',password:'secret'}))});assert.equal(j.events.length,200);assert.equal(j.events[0].password,undefined)});
test('dates',()=>{assert.equal(validDate('2026-02-30'),false);assert.equal(reminderStatus('2026-12-06','2026-12-07'),'Overdue');assert.equal(reminderStatus('2026-12-07','2026-12-07'),'Due today')});
test('failed write',()=>assert.equal(commit({getItem:()=>null,setItem:()=>{throw Error()}},j=>j),false));
