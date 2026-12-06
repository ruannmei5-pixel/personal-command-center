import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTaskPlanningPrompt } from '../src/features/ai/taskPlanningPrompt.mjs';

test('generates scoped task plan without auto-actions',()=>{
 const p=buildTaskPlanningPrompt({goal:'Praktik OSPF dan dokumentasi'});
 assert.match(p,/JANGAN membuat, mengubah/);
 assert.match(p,/Praktik OSPF/);
 assert.match(p,/\[Source N\]/);
});
test('rejects missing or invalid goals',()=>{
 assert.throws(()=>buildTaskPlanningPrompt({goal:'a'}));
 assert.throws(()=>buildTaskPlanningPrompt({goal:'x'.repeat(501)}));
});
test('validates timeframe, priority and count',()=>{
 assert.throws(()=>buildTaskPlanningPrompt({goal:'Belajar OSPF',timeframe:'never'}));
 assert.throws(()=>buildTaskPlanningPrompt({goal:'Belajar OSPF',priority:'unknown'}));
 assert.throws(()=>buildTaskPlanningPrompt({goal:'Belajar OSPF',maxTasks:11}));
});
test('normalizes invisible control characters',()=>{
 const p=buildTaskPlanningPrompt({goal:'Lab\n\tOSPF'});
 assert.match(p,/Tujuan: Lab OSPF/);
});
test('does not pretend sources are already present',()=>{
 const p=buildTaskPlanningPrompt({goal:'Latihan VLAN'});
 assert.match(p,/Jika tidak ada sumber, sebutkan bahwa rencana bersifat umum/);
});
