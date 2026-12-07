import test from 'node:test';import assert from 'node:assert/strict';import {simulate} from '../../src/features/engineering/topology/failoverModel.mjs';
const base={nodes:[{id:'c',type:'pc'},{id:'s',type:'switch'},{id:'a',type:'router'},{id:'b',type:'router'}],links:[{id:'cs',from:'c',to:'s'},{id:'sa',from:'s',to:'a'},{id:'sb',from:'s',to:'b'}],client:'c',routers:[{id:'a',priority:150},{id:'b',priority:100}]};
test('higher priority',()=>assert.equal(simulate(base).master.id,'a'));
test('router failure',()=>assert.equal(simulate({...base,failedNodes:['a']}).master.id,'b'));
test('link failure',()=>assert.equal(simulate({...base,failedLinks:['sa']}).master.id,'b'));
test('client isolated',()=>assert.equal(simulate({...base,failedLinks:['cs']}).master,null));
test('tie unresolved',()=>assert.equal(simulate({...base,routers:[{id:'a',priority:100},{id:'b',priority:100}]}).tie,true));
test('restore',()=>{simulate({...base,failedNodes:['a']});assert.equal(simulate(base).master.id,'a')});
