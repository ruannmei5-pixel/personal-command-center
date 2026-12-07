import test from 'node:test';import assert from 'node:assert/strict';import {appendRound,availability,transitionAlert,LIMIT} from '../../src/features/engineering/monitor/nocSchedule.mjs';
const r=(at,status)=>({at,status});
test('empty or one sample has no estimate',()=>{assert.equal(availability([],60).percent,null);assert.equal(availability([r(0,'up')],60).percent,null)});
test('known intervals and unknown transitions',()=>{const a=availability([r(0,'up'),r(60000,'up'),r(120000,'down'),r(180000,'down')],60);assert.equal(a.percent,50);assert.equal(a.coveredMs,120000);assert.equal(a.unknownMs,60000)});
test('gaps and unknown samples excluded',()=>{assert.equal(availability([r(0,'up'),r(200000,'up')],60).percent,null);assert.equal(availability([r(0,'unknown'),r(60000,'unknown')],60).coverage,0)});
test('bounded history',()=>{let a=[];for(let i=0;i<200;i++)a=appendRound(a,r(i,'up'));assert.equal(a.length,LIMIT);assert.equal(appendRound(a,r(1,'fake')),a)});
test('alert after repeated failure and recovery',()=>{assert.equal(transitionAlert([r(0,'down')]),null);assert.ok(transitionAlert([r(0,'down'),r(1,'down')]));assert.equal(transitionAlert([r(0,'down'),r(1,'down'),r(2,'down')]),null);assert.ok(transitionAlert([r(0,'down'),r(1,'up')]))});
