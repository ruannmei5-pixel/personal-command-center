import test from 'node:test';
import assert from 'node:assert/strict';
import {runDeepTest,summarizeDeepRun,DEEP_TEST_WINDOW_MS,DEEP_TEST_ATTEMPTS} from '../../src/features/engineering/monitor/deepTest.mjs';
import {calculateHostRates} from '../../src/features/engineering/monitor/hostTelemetryRates.mjs';
import {normalizeWindowsAdapters,readHostTelemetry} from '../../agent/hostTelemetry.mjs';
const sample=(latencyMs=3)=>({source:'local-agent',sent:3,replies:3,status:'up',packetLossPct:0,latencyMs});

test('deep test has exactly three real probes spaced over 15-second window',async()=>{
  let clock=0;const at=[],probe=async()=>{at.push(clock);return sample();};
  const result=await runDeepTest({address:'192.168.1.1',probe,now:()=>clock,wait:async(ms)=>{clock+=ms;}});
  assert.deepEqual(at,[0,5000,10000]);assert.equal(clock,DEEP_TEST_WINDOW_MS);
  assert.equal(result.measured,DEEP_TEST_ATTEMPTS);assert.equal(result.status,'completed');
});
test('failed probes never produce fabricated data',async()=>{
 let clock=0;let num=0;const fail=[];
 const out=await runDeepTest({address:'10.0.0.1',probe:async()=>{num++;if(num===2)throw Error('Agent unavailable');return sample(4);},now:()=>clock,wait:async(ms)=>{clock+=ms;},onFailure:m=>fail.push(m)});
 assert.equal(out.measured,2);assert.equal(out.failures,1);assert.equal(out.status,'partial');assert.deepEqual(fail,['Agent unavailable']);
});
test('aborted test does not keep probing',async()=>{
 let clock=0,n=0;const controller=new AbortController();
 await assert.rejects(()=>runDeepTest({address:'10.0.0.2',signal:controller.signal,probe:async()=>{n++;controller.abort();return sample();},now:()=>clock,wait:async(ms)=>{clock+=ms;}}),e=>e.name==='AbortError');assert.equal(n,1);
});
test('deep model correctly handles no samples',()=>{const out=summarizeDeepRun([],3,15000);assert.equal(out.avgLossPct,null);assert.equal(out.avgRttMs,null);assert.equal(out.status,'unavailable');});
test('adapter parser only accepts valid counter pairs',()=>{assert.deepEqual(normalizeWindowsAdapters('[{"Name":"Wi-Fi","ReceivedBytes":100,"SentBytes":200},{"Name":"bad","ReceivedBytes":-1,"SentBytes":3}]'),[{name:'Wi-Fi',rxBytes:100,txBytes:200}]);});
test('host RX/TX Mbps uses observed byte delta and seconds',()=>{
 const before={observedAt:'2026-12-01T00:00:00Z',interfaces:[{name:'Wi-Fi',rxBytes:1000,txBytes:2000}]};
 const after={observedAt:'2026-12-01T00:00:05Z',interfaces:[{name:'Wi-Fi',rxBytes:1001000,txBytes:502000}]};
 assert.deepEqual(calculateHostRates(before,after),{'Wi-Fi':{rxMbps:1.6,txMbps:.8}});
});
test('reset or stale adapter counters never invent rates',()=>{
 const before={observedAt:'2026-12-01T00:00:00Z',interfaces:[{name:'Wi-Fi',rxBytes:1000,txBytes:2000}]};
 assert.deepEqual(calculateHostRates(before,{observedAt:'2026-12-01T00:00:05Z',interfaces:[{name:'Wi-Fi',rxBytes:0,txBytes:2010}]}),{});
 assert.deepEqual(calculateHostRates(before,{observedAt:'2026-12-01T00:05:00Z',interfaces:[{name:'Wi-Fi',rxBytes:10000,txBytes:10000}]}),{});
});
test('non-Windows host telemetry fails closed',async()=>{
 assert.deepEqual(await readHostTelemetry({platform:'linux'}),{available:false,reason:'Host RX/TX telemetry is supported on Windows only in this release'});
});

test('slow probes retain required 4-second agent cooldown',async()=>{
  let clock=0;const starts=[];
  const probe=async()=>{starts.push(clock);clock+=7000;return sample();};
  const report=await runDeepTest({address:'192.168.1.1',probe,now:()=>clock,wait:async(ms)=>{clock+=ms;}});
  assert.deepEqual(starts,[0,7000,14000]);assert.equal(report.measured,3);
  assert.equal(report.durationMs,21000);
});
test('null and malformed host counters are not treated as zero',()=>{
  assert.deepEqual(normalizeWindowsAdapters({Name:'Wi-Fi',ReceivedBytes:null,SentBytes:12}),[]);
});
