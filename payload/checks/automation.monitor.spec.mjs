import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticSnapshot, evaluateAutomationMonitor, loadAutomationMonitor, parseStoredCollection } from '../src/features/automation/automationMonitor.mjs';
import { normalizeSchedule, SCHEDULE_KEY } from '../src/features/automation/scheduleRules.mjs';
import { normalizeRule } from '../src/features/automation/ruleBuilder.mjs';

const at = new Date('2026-12-07T10:00:00+07:00');
const rule = {id:'r1',name:'Deadline',from:'Low',to:'High',days:3,project:'',includeOverdue:true,enabled:true};
const schedule = {id:'s1',ruleId:'r1',frequency:'daily',time:'09:00',weekday:1,enabled:true,createdAt:'2026-12-06T08:00:00+07:00',lastReviewedSlot:null};
function report(items){return {items,total:items.length,invalid:0,duplicates:0,error:null};}
function analyze(r=[rule],s=[schedule],tasks=[]){return evaluateAutomationMonitor(report(r),report(s),tasks,at);}
const store = x => ({getItem:k => x[k]??null});

test('valid scheduled review may be due',()=>{const r=analyze();assert.equal(r.counts.due,1);assert.equal(r.counts.total,1);});
test('missing rule is reported without deleting',()=>{const r=analyze([], [schedule]);assert.equal(r.counts.missing,1);assert.equal(r.issues[0].kind,'missing-rule');});
test('disabled rule is paused',()=>{const r=analyze([{...rule,enabled:false}]);assert.equal(r.counts.paused,1);});
test('disabled schedule is paused',()=>{const r=analyze([rule],[{...schedule,enabled:false}]);assert.equal(r.counts.paused,1);});
test('new schedules are not marked overdue before initial occurrence',()=>{const r=analyze([rule],[{...schedule,createdAt:'2026-12-07T09:30:00+07:00'}]);assert.equal(r.counts.due,0);});
test('mark reviewed does not mean workflow succeeded',()=>{const r=analyze([rule],[{...schedule,lastReviewedSlot:'2026-12-07T02:00:00.000Z'}]);assert.equal(r.counts.reviewed,1);assert.equal(r.counts.due,0);});
test('invalid JSON is identified',()=>{const x=parseStoredCollection('{',normalizeRule);assert.match(x.error,/JSON/);});
test('not-array JSON is identified',()=>{const x=parseStoredCollection('{}',normalizeRule);assert.ok(x.error);});
test('duplicate ids detected',()=>{const x=parseStoredCollection(JSON.stringify([rule,rule]),normalizeRule);assert.equal(x.items.length,1);assert.equal(x.duplicates,1);});
test('invalid records identified',()=>{const x=parseStoredCollection(JSON.stringify([{},rule]),normalizeRule);assert.equal(x.invalid,1);});
test('over-limit data gets warning',()=>{const rules=Array.from({length:16},(_,i)=>({...rule,id:`r${i}`}));const x=parseStoredCollection(JSON.stringify(rules),normalizeRule);assert.ok(x.error);assert.equal(x.items.length,15);});
test('absent browser data means empty and valid',()=>{const r=loadAutomationMonitor(store({}),[],at);assert.equal(r.counts.total,0);assert.equal(r.issues.length,0);});
test('storage access failures fail closed',()=>{const r=loadAutomationMonitor({getItem(){throw new Error('blocked')}},[],at);assert.equal(r.ready,false);assert.ok(r.storageError);});
test('nonexistent storage fails closed',()=>{assert.equal(loadAutomationMonitor(null,[],at).ready,false);});
test('corrupt schedules yield configuration issue',()=>{const r=loadAutomationMonitor(store({[SCHEDULE_KEY]:'bad-json'}),[],at);assert.equal(r.issues[0].kind,'schedule-data');});
test('corrupt rules yield configuration issue',()=>{const r=loadAutomationMonitor(store({'ccfs:auto:rules:562':'bad-json'}),[],at);assert.equal(r.issues[0].kind,'rules-data');});
test('metadata export excludes task titles, names, IDs',()=>{const x=diagnosticSnapshot(analyze(),at.toISOString());const y=JSON.stringify(x);assert.equal(y.includes('Deadline'),false);assert.equal(y.includes('s1'),false);});
test('all inputs remain unchanged',()=>{const frozen=Object.freeze({...schedule});const input=Object.freeze([frozen]);const r=analyze([rule],input);assert.equal(r.rows.length,1);assert.equal(frozen.enabled,true);});
test('workflow audit events are historical observations only',()=>{const task={id:'task',title:'Sample',priority:'High',history:[{id:'h',action:'Rule Builder: priority to High (manually approved)',at:'2026-12-06T12:00:00Z'}]};assert.equal(analyze([rule],[schedule],[task]).recentAudit,1);});
test('invalid clock avoids misleading status',()=>{assert.equal(evaluateAutomationMonitor(report([rule]),report([schedule]),[],new Date('invalid')).ready,false);});
