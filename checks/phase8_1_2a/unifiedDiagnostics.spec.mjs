import test from 'node:test';import assert from 'node:assert/strict';import {nextStart,roundStatus,reachedLimit,aggregate} from '../../src/features/engineering/monitor/unifiedDiagnostics.mjs';
test('normal interval',()=>assert.equal(nextStart(0,15000,30),30000));
test('slow test leaves cooldown',()=>assert.equal(nextStart(0,29000,30),34000));
test('two rounds stop, manual does not',()=>{assert.equal(reachedLimit(1,'2'),false);assert.equal(reachedLimit(2,'2'),true);assert.equal(reachedLimit(100,'manual'),false);});
test('partial results unknown',()=>assert.equal(roundStatus({status:'partial',measured:1,attempts:3,noReply:1}),'unknown'));
test('valid results',()=>{assert.equal(roundStatus({status:'completed',measured:3,attempts:3,noReply:3}),'down');assert.equal(roundStatus({status:'completed',measured:3,attempts:3,noReply:0}),'up');});
test('no fake averages',()=>assert.deepEqual(aggregate([]),{rtt:null,loss:null}));
