import test from 'node:test';import assert from 'node:assert/strict';
import {compareVersions,safeOp,resolveChoice,backoffMs} from '../src/logic.js';
test('CAS rejects concurrent and stale writes, no clock comparison',()=>{assert.equal(compareVersions(5,5),'apply');assert.equal(compareVersions(4,5),'conflict');assert.equal(compareVersions(6,5),'conflict')});
test('payload validation rejects id mismatch or huge payload',()=>{
 const base={action:'put',collection:'tasks',recordId:'a',baseVersion:0,payload:{id:'a',title:'ok'}};
 assert.equal(safeOp(base),true);assert.equal(safeOp({...base,payload:{id:'b'}}),false);assert.equal(safeOp({...base,baseVersion:-1}),false);
 assert.equal(safeOp({...base,payload:{id:'a',notes:'x'.repeat(200000)}}),false);
});
test('conflict decisions always explicit',()=>{assert.throws(()=>resolveChoice('auto',{},{}));assert.deepEqual(resolveChoice('keep_remote',1,2),{action:'noop',payload:2});assert.equal(resolveChoice('delete',{},{}).action,'delete')});
test('retry bounded exponential',()=>{assert.equal(backoffMs(0),1000);assert.equal(backoffMs(50),60000)});
