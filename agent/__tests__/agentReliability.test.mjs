import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePingOutput } from '../agentUtils.mjs';
test('unknown failed ping output is not treated as offline measurement',()=>{
 assert.match(parsePingOutput({stdout:'Unexpected ping utility message',exitCode:1}).error,/could not be parsed/);
});
test('explicit timeouts never generate a synthetic down observation',()=>{
 assert.match(parsePingOutput({stdout:'Reply from 192.168.1.1: bytes=32 time=1ms TTL=64',exitCode:null,timedOut:true}).error,/timed out/);
});
test('real three Windows reply lines can be measured',()=>{
 const v=parsePingOutput({stdout:Array(3).fill('Reply from 192.168.101.1: bytes=32 time=2ms TTL=64').join('\n'),exitCode:0});
 assert.equal(v.replies,3);assert.equal(v.latencyMs,2);
});
