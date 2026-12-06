import test from 'node:test';
import assert from 'node:assert/strict';
import {weekStart,isDateKey,buildWeeklyReview,weeklyMarkdown,weeklyAiPrompt} from '../src/features/ai/weeklyReview.mjs';
const now='2026-12-06';
const items=[
 {id:'1',title:'Lab OSPF',done:true,status:'Done',project:'Network',history:[{action:'Created',at:'2026-12-01T05:00:00Z'},{action:'Completed',at:'2026-12-04T05:00:00Z'}]},
 {id:'2',title:'Write docs',done:false,status:'In Progress',priority:'High',project:'Network',deadline:'2026-12-03',dependsOn:['1'],history:[]},
 {id:'3',title:'Check lab',done:false,status:'Todo',project:'RIN',deadline:'2026-12-07',dependsOn:['missing'],history:[]},
];
test('validates calendar keys',()=>{assert.equal(isDateKey('2026-02-30'),false);assert.equal(isDateKey('2026-12-06'),true)});
test('Monday starts current week',()=>assert.equal(weekStart(now), '2026-11-30'));
test('previous week starts Monday',()=>assert.equal(weekStart(now,1),'2026-11-23'));
test('reject invalid week indexes',()=>assert.throws(()=>weekStart(now,20)));
test('current snapshot counts accurately',()=>{const r=buildWeeklyReview(items,now);assert.deepEqual([r.total,r.completed,r.open,r.overdue,r.blocked],[3,1,2,1,1]);});
test('recorded completions only from explicit history',()=>assert.equal(buildWeeklyReview(items,now).recordedCompletions,1));
test('prior week has no fabricated completion',()=>assert.equal(buildWeeklyReview(items,now,1).recordedCompletions,0));
test('history invalid date ignored',()=>assert.equal(buildWeeklyReview([{id:'1',title:'A',history:[{action:'Completed',at:'bad'}]}],now).recordedCompletions,0));
test('empty tasks supported',()=>assert.equal(buildWeeklyReview([],now).total,0));
test('original data stays unchanged',()=>{const snapshot=JSON.stringify(items);buildWeeklyReview(items,now);assert.equal(JSON.stringify(items),snapshot)});
test('markdown makes snapshot distinction explicit',()=>assert.match(weeklyMarkdown(buildWeeklyReview(items,now)),/BUKAN keadaan historis/));
test('weekly AI prompt uses non-writing instruction',()=>assert.match(weeklyAiPrompt(buildWeeklyReview(items,now)),/Jangan mengubah task/));
test('invalid date rejected',()=>assert.throws(()=>buildWeeklyReview([], '2026-99-01')));
test('project output capped',()=>{const r=buildWeeklyReview(Array.from({length:11},(_,i)=>({id:String(i),title:'a',project:'p'+i})),now);assert.equal(r.projectList.length,6)});
