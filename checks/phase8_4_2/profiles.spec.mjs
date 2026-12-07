import test from 'node:test';import assert from 'node:assert/strict';import {readProfile,readLayouts,initialLayout} from '../../src/features/dashboard/profileModel.mjs';
test('invalid profile defaults',()=>assert.equal(readProfile('bad'),'personal'));
test('known profile',()=>assert.equal(readProfile('coding'),'coding'));
test('malformed storage',()=>assert.deepEqual(readLayouts('{'),{}));
test('only known independent profiles',()=>assert.deepEqual(readLayouts('{"study":{"order":[]},"personal":{},"bad":{}}'),{study:{order:[]}}));
test('default order keeps input intact',()=>{const base={order:['welcome','stats'],enabled:{stats:true}};assert.equal(initialLayout('engineering',base).order[1],'quick');assert.deepEqual(base.order,['welcome','stats']);});
