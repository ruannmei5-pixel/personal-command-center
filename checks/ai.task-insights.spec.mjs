import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeTasks,validDateKey,buildInsightsPrompt} from '../src/features/ai/taskInsights.mjs';
const tasks=[
 {id:'a',title:'Deploy',done:false,status:'Todo',priority:'High',deadline:'2026-12-05',dependsOn:[]},
 {id:'b',title:'Test',done:false,status:'In Progress',priority:'Medium',deadline:'2026-12-09',dependsOn:['c']},
 {id:'c',title:'Prep',done:true,status:'Done',priority:'Low',deadline:''},
 {id:'d',title:'Docs',done:false,status:'Todo',priority:'Low',deadline:'',dependsOn:['missing']}
];
test('validates date key including leap dates',()=>{assert.equal(validDateKey('2026-02-30'),false);assert.equal(validDateKey('2024-02-29'),true)});
test('totals and completion computed deterministically',()=>{const s=summarizeTasks(tasks,'2026-12-06');assert.equal(s.total,4);assert.equal(s.completed,1);assert.equal(s.open,3);assert.equal(s.completionRate,25)});
test('deadlines are exclusive for overdue and inclusive for upcoming',()=>{const s=summarizeTasks(tasks,'2026-12-06',3);assert.equal(s.overdue,1);assert.equal(s.upcoming,1)});
test('unresolved dependencies counted',()=>{const s=summarizeTasks(tasks,'2026-12-06');assert.equal(s.blocked,1);assert.equal(s.missingDependencies,1)});
test('priority count uses only unfinished',()=>{assert.deepEqual(summarizeTasks(tasks,'2026-12-06').priority,{High:1,Medium:1,Low:1})});
test('empty list handled without division by zero',()=>{assert.equal(summarizeTasks([],'2026-12-06').completionRate,0)});
test('invalid dates refused',()=>{assert.throws(()=>summarizeTasks(tasks,'no date'))});
test('does not mutate original tasks',()=>{const before=JSON.stringify(tasks);summarizeTasks(tasks,'2026-12-06');assert.equal(JSON.stringify(tasks),before)});
test('provider prompt is bounded and excludes descriptions',()=>{const s=summarizeTasks([...tasks,{id:'e',title:'Secret demo',description:'DO NOT LEAK PASSWORD',done:false}],'2026-12-06');const p=buildInsightsPrompt(s);assert.ok(p.length<=3900);assert.ok(!p.includes('DO NOT LEAK PASSWORD'));assert.match(p,/Secret demo/)});
test('invalid window is rejected',()=>assert.throws(()=>summarizeTasks(tasks,'2026-12-06',90)));
