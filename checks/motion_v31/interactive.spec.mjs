import test from 'node:test';
import assert from 'node:assert/strict';
import {motionPolicy,pointerPercent} from '../../src/features/motion/interactiveMotion.mjs';
test('all four modes',()=>{assert.deepEqual(motionPolicy('off'),{mode:'off',ripple:false,lift:false,spotlight:false});assert.equal(motionPolicy('normal').ripple,true);assert.equal(motionPolicy('normal').lift,false);assert.equal(motionPolicy('smooth').lift,true);assert.equal(motionPolicy('smooth').spotlight,false);assert.equal(motionPolicy('modern').spotlight,true)});
test('accessibility and hidden tab override modern',()=>assert.equal(motionPolicy('modern',true).mode,'off'));
test('unknown mode is disabled',()=>assert.equal(motionPolicy('unknown').mode,'off'));
test('pointer position normalized and clamped',()=>{assert.deepEqual(pointerPercent(75,30,{left:25,top:10,width:100,height:40}),{x:50,y:50});assert.deepEqual(pointerPercent(-5,900,{left:25,top:10,width:100,height:40}),{x:0,y:100})});
test('invalid geometry falls back to center',()=>assert.deepEqual(pointerPercent(NaN,0,{left:0,top:0,width:0,height:1}),{x:50,y:50}));
