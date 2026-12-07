import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAnalytics, analyticsCsv, localDate, PERIODS, FILTERS } from '../src/features/analytics/analyticsModel.mjs';
const now='2026-12-07';
const T=[
 {id:'t1',title:'Proposal',done:false,status:'Todo',priority:'High',deadline:'2026-12-06',project:'CCFS'},
 {id:'t2',title:'Manual',done:true,priority:'Low',deadline:'2026-12-07',project:'CCFS'},
 {id:'t3',title:'Tes',status:'In Progress',priority:'Medium',deadline:'2026-12-10',project:'Network'},
 {id:'t4',title:'Tugas lain',priority:'Low',deadline:'2026-12-17'},
 {id:'t5',title:'Tidak ada deadline',status:'Done',priority:'Medium'},
];
const ev=[{id:'e1',date:now},{id:'e2',date:'2027-01-20'}];
const run=(opts={})=>calculateAnalytics(T,ev,{today:now,...opts});
test('zero rows show correct zero metrics',()=>assert.equal(calculateAnalytics([],[],{today:now}).summary.total,0));
test('date is deterministic with supplied today',()=>assert.match(localDate(new Date(2026,11,7)),/^2026-12-07$/));
test('counts completion via status Done or done flag',()=>assert.equal(run().summary.complete,2));
test('open count ignores complete tasks',()=>assert.equal(run().summary.open,3));
test('overdue is open task only',()=>assert.equal(run().summary.overdue,1));
test('next 7 day counts exact deadlines',()=>assert.equal(run().summary.dueSoon,1));
test('period 30 captures later deadlines',()=>assert.equal(run({period:30}).summary.dueSoon,2));
test('status groups show in progress',()=>assert.equal(run().status['In Progress'],1));
test('priority groups show High only once',()=>assert.equal(run().priorities.High,1));
test('project buckets aggregate actual rows',()=>assert.equal(run().projects.find(p=>p.name==='CCFS').total,2));
test('future calendar event counted once',()=>assert.equal(run().summary.events,1));
test('done filter returns only completed rows',()=>assert.equal(run({filter:'done'}).summary.total,2));
test('open filter returns only incomplete rows',()=>assert.equal(run({filter:'open'}).summary.total,3));
test('invalid period and filter rejected',()=>{assert.equal(run({period:1}),null);assert.equal(run({filter:'bad'}),null)});
test('invalid date rejected',()=>assert.equal(run({today:'2026-02-30'}),null));
test('input data not mutated',()=>{const s=JSON.stringify(T);run();assert.equal(JSON.stringify(T),s)});
test('CSV formula injection on title prevented',()=>{let data=calculateAnalytics([{id:'1',title:'=SUM(2,2)',done:false}],[],{today:now});assert.match(analyticsCsv(data),/"'=SUM\(2,2\)"/)});
test('CSV escapes quoted field',()=>{let data=calculateAnalytics([{id:'1',title:'"test"',done:false}],[],{today:now});assert.match(analyticsCsv(data),/"""test"""/)});
test('exports filter only',()=>assert.equal(analyticsCsv(run({filter:'done'})).split('\r\n').filter(Boolean).length,3));
test('invalid inputs return null',()=>assert.equal(calculateAnalytics(null,[],{today:now}),null));
test('period choices constrained',()=>assert.deepEqual(PERIODS,[7,30,90]));
test('filter choices constrained',()=>assert.deepEqual(FILTERS,['all','open','done']));
