import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProductivityDashboard } from '../src/features/ai/productivityDashboard.mjs';
const today = '2026-12-06';
const tasks = [
  {id:'a', title:'Done',project:'Lab', done:true,status:'Done',priority:'Low'},
  {id:'b', title:'Late',project:'Lab',done:false,status:'In Progress',deadline:'2026-12-05'},
  {id:'c', title:'Soon',project:'RIN',done:false,status:'Todo',deadline:'2026-12-13'},
  {id:'d', title:'Later',project:'RIN',done:false,status:'Todo',deadline:'2026-12-14'},
  {id:'e', title:'No date',done:false,status:'Todo',deadline:''},
];
test('empty data returns zero safe metrics and a user-friendly message', () => {
  const x=buildProductivityDashboard([],today);
  assert.equal(x.total,0);assert.equal(x.completionRate,0);assert.equal(x.projects.length,0);assert.ok(x.recommendations.length);
});
test('accurate overall completion and progress values', () => {
  const x=buildProductivityDashboard(tasks,today);
  assert.equal(x.total,5);assert.equal(x.completed,1);assert.equal(x.open,4);assert.equal(x.inProgress,1);assert.equal(x.completionRate,20);
});
test('deadline classifications are disjoint and exhaustive for active tasks', () => {
  const x=buildProductivityDashboard(tasks,today);
  assert.equal(x.overdue,1);assert.equal(x.approaching,1);assert.equal(x.later,1);assert.equal(x.noDeadline,1);
  assert.equal(x.open,x.overdue+x.approaching+x.later+x.noDeadline);
});
test('7-day deadline boundary inclusive',()=>{
  const x=buildProductivityDashboard([{id:'a',title:'Today',done:false,deadline:today},{id:'b',title:'End',done:false,deadline:'2026-12-13'}],today);
  assert.equal(x.approaching,2);
});
test('completed tasks are not considered overdue',()=>{
  const x=buildProductivityDashboard([{id:'a',title:'Old',done:true,deadline:'2020-01-01'}],today);
  assert.equal(x.overdue,0);assert.equal(x.completed,1);
});
test('projects sort by active tasks and report progress',()=>{
  const x=buildProductivityDashboard(tasks,today);
  assert.equal(x.projects[0].name,'RIN');assert.equal(x.projects[0].active,2);
  assert.equal(x.projects.find(p=>p.name==='Lab').rate,50);
});
test('missing project uses Inbox',()=>assert.equal(buildProductivityDashboard(tasks,today).projects.some(x=>x.name==='Inbox / Tanpa project'),true));
test('project display is bounded and labels are cleaned',()=>{
  const source=Array.from({length:12},(_,i)=>({id:String(i),title:'T',project:'p'+i,done:false}));
  const x=buildProductivityDashboard(source,today,5);
  assert.equal(x.projects.length,5);assert.equal(x.projectCount,12);
});
test('bad dates do not crash and are treated as undated',()=>{
  const x=buildProductivityDashboard([{id:'a',title:'T',done:false,deadline:'2026-02-30'}],today);
  assert.equal(x.noDeadline,1);
});
test('bad inputs fail closed',()=>{
  assert.throws(()=>buildProductivityDashboard({},today),TypeError);
  assert.throws(()=>buildProductivityDashboard([], '2026-02-30'),TypeError);
  assert.throws(()=>buildProductivityDashboard([],today,20),TypeError);
});
test('does not mutate tasks or their fields',()=>{
  const frozen=Object.freeze(tasks.map(t=>Object.freeze({...t})));
  const snap=JSON.stringify(frozen);
  buildProductivityDashboard(frozen,today);
  assert.equal(JSON.stringify(frozen),snap);
});
test('duplicate task IDs do not crash report',()=>{
  const x=buildProductivityDashboard([{id:'a',title:'A',done:false},{id:'a',title:'B',done:true}],today);
  assert.equal(x.total,2);
});
