import test from 'node:test';
import assert from 'node:assert/strict';
import {orbState,ORB_LABELS,scrollBehaviorFor,chatScrollBehavior} from '../../src/features/motion/intelligenceMotion.mjs';
test('idle and history load',()=>{assert.equal(orbState(),'idle');assert.equal(orbState({loading:true}),'loading');});
test('real busy and error states',()=>{assert.equal(orbState({busy:true,error:true}),'processing');assert.equal(orbState({error:true}),'error');assert.equal(ORB_LABELS.processing,'Processing request');});
test('normal and off use instant scroll',()=>{for(const mode of ['off','normal',undefined])assert.equal(scrollBehaviorFor({mode}),'instant');});
test('smooth and modern, with overrides',()=>{for(const mode of ['smooth','modern']){assert.equal(scrollBehaviorFor({mode}),'smooth');for(const opt of [{globalMode:'off'},{reduced:true},{systemReduce:true},{hidden:true}])assert.equal(scrollBehaviorFor({mode,...opt}),'instant');}});
test('DOM wrapper mode and root settings',()=>{const doc={documentElement:{dataset:{ccfsMotionGlobal:'modern'},classList:{contains:()=>false}},defaultView:{matchMedia:()=>({matches:false})},hidden:false};const el={ownerDocument:doc,closest:()=>({dataset:{motionMode:'smooth'}})};assert.equal(chatScrollBehavior(el),'smooth');doc.documentElement.dataset.ccfsMotionGlobal='off';assert.equal(chatScrollBehavior(el),'instant');});
