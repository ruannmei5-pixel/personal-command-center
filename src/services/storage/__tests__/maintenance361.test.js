import test from 'node:test';
import assert from 'node:assert/strict';
import { normEvent, normWidget, cleanList } from '../schemas.js';
import { BACKUP_ITEMS, buildBackup, validateBackup } from '../../backup.js';

const event={id:'e1',title:'Uji lab',date:'2026-12-06',time:'09:30',type:'Work',description:'OSPF lab',project:'RIN',repeat:'weekly',repeatUntil:'2027-03-06',reminder:15};
test('Calendar extended fields survive normalization and JSON round-trip',()=>{
 const norm=normEvent(event);assert.deepEqual(norm,event);
 assert.deepEqual(normEvent(JSON.parse(JSON.stringify(norm))),event);
});
test('Old calendar records get backward-compatible defaults',()=>{
 const x=normEvent({id:'old',title:'Meeting',date:'2026-12-06',time:'',type:'Work'});
 assert.equal(x.repeat,'none');assert.equal(x.reminder,null);assert.equal(x.repeatUntil,'');assert.equal(x.project,'');
});
test('Calendar rejects invalid recurrence and reminder dates',()=>{
 assert.equal(normEvent({...event,repeatUntil:'2026-12-05'}),null);
 assert.equal(normEvent({...event,reminder:999}),null);
 assert.equal(normEvent({...event,time:'25:00'}),null);
});
test('Widget layout is supported by backup validator',()=>{
 const w=normWidget({id:'dashboard',order:['agenda','tasks'],enabled:{agenda:false},config:{tasks:{limit:8}}});
 assert.ok(BACKUP_ITEMS.some(e=>e.key==='cc-widgets'));
 const data=buildBackup(k=>k==='cc-widgets'?[w]:k==='cc-events'?[event]:undefined);
 const result=validateBackup(JSON.stringify(data));assert.equal(result.ok,true);
 assert.equal(result.payload['cc-widgets'][0].enabled.agenda,false);
 assert.deepEqual(result.payload['cc-events'][0],event);
});
test('Invalid event records cannot silently masquerade as valid backups',()=>{
 const c=cleanList([event,{...event,id:'bad',date:'2026-99-99'}],normEvent);
 assert.equal(c.dropped,1);assert.equal(c.value.length,1);
});
