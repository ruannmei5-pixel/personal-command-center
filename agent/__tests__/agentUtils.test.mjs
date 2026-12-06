import test from 'node:test';import assert from 'node:assert/strict';
import {parseIPv4,isPrivateOrLoopbackIPv4,normalizeAllowlist,parsePingOutput} from '../agentUtils.mjs';
test('agent refuses public, multicast and invalid targets',()=>{assert.equal(isPrivateOrLoopbackIPv4('192.168.1.1'),true);assert.equal(isPrivateOrLoopbackIPv4('8.8.8.8'),false);assert.equal(isPrivateOrLoopbackIPv4('224.0.0.1'),false);assert.equal(parseIPv4('10.1.1.999'),null);});
test('agent allowlist is deduplicated and scoped',()=>{assert.deepEqual(normalizeAllowlist({allowedIPv4:['127.0.0.1','127.0.0.1','8.8.8.8','192.168.1.1']}),['127.0.0.1','192.168.1.1']);});
test('Windows ping reply parsing uses genuine RTT samples',()=>{const v=parsePingOutput({stdout:'Reply from 127.0.0.1: bytes=32 time<1ms TTL=128\nReply from 127.0.0.1: bytes=32 time=2ms TTL=128\nReply from 127.0.0.1: bytes=32 time=3ms TTL=128',exitCode:0});assert.equal(v.status,'up');assert.equal(v.replies,3);assert.equal(v.latencyMs,2.5);});
test('no ICMP replies is down, not simulated success',()=>{const v=parsePingOutput({stdout:'Request timed out.\nRequest timed out.\nRequest timed out.',exitCode:1});assert.equal(v.status,'down');assert.equal(v.packetLossPct,100);});
test('unknown success output results in error, not fabricated metric',()=>{assert.ok(parsePingOutput({stdout:'Something unexpected',exitCode:0}).error);});
