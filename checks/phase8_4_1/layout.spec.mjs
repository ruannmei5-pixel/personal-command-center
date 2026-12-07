import test from 'node:test';import assert from 'node:assert/strict';import {moveVisible,adjacentVisible} from '../../src/features/dashboard/layoutModel.mjs';
const r={id:'dashboard',order:['welcome','stats','tasks','agenda','quick'],enabled:{welcome:true,stats:true,tasks:true,agenda:false,quick:true},config:{tasks:{limit:5}}};
test('move down and preserve hidden slot',()=>assert.deepEqual(moveVisible(r,'stats','quick').order,['welcome','tasks','quick','agenda','stats']));
test('move up',()=>assert.deepEqual(moveVisible(r,'quick','stats').order,['welcome','quick','stats','agenda','tasks']));
test('pin welcome',()=>assert.equal(moveVisible(r,'welcome','stats'),r));
test('ignore hidden and unknown',()=>{assert.equal(moveVisible(r,'stats','agenda'),r);assert.equal(moveVisible(r,'fake','quick'),r)});
test('retain config and input',()=>{assert.equal(moveVisible(r,'stats','tasks').config,r.config);assert.equal(r.order[1],'stats')});
test('adjacent visible ignores hidden',()=>{assert.equal(adjacentVisible(r,'tasks',1),'quick');assert.equal(adjacentVisible(r,'stats',-1),null)});
