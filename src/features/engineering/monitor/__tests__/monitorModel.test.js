import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIPv4, isAllowedLocalIPv4, createMonitorDevice, normalizeMonitorDevice, normalizeSample, addObservation, deviceStatus, overviewStats, HISTORY_LIMIT } from '../monitorModel.js';
const sample=(at='2026-12-06T08:00:00Z',replies=3)=>({at,status:replies?'up':'down',sent:3,replies,packetLossPct:(3-replies)*100/3,latencyMs:replies?2.5:null,source:'local-agent'});
test('IPv4 strict parser rejects malformed, multicast and public destinations', () => {
  assert.deepEqual(parseIPv4('10.0.0.1'),[10,0,0,1]);
  for(const ip of ['01.2.3.4','256.1.1.1','example.org','2001:db8::1','192.168.1.0/24']) assert.equal(parseIPv4(ip),null);
  for(const ip of ['1.1.1.1','172.15.0.1','172.32.0.1','224.0.0.1','0.0.0.0']) assert.equal(isAllowedLocalIPv4(ip),false);
  for(const ip of ['10.1.2.3','172.16.1.2','172.31.1.2','192.168.1.1','127.0.0.1']) assert.equal(isAllowedLocalIPv4(ip),true);
});
test('device inventory validates input and does not invent observations', () => {
  const d=createMonitorDevice({name:'  Router R1  ',address:'192.168.1.1',type:'Router'},'id1');
  assert.equal(d.name,'Router R1');assert.equal(d.history.length,0);
  assert.throws(()=>createMonitorDevice({name:'Internet',address:'8.8.8.8'}));
  assert.equal(normalizeMonitorDevice({...d,address:'localhost'}),null);
});
test('real observation normalization validates packets and bounds',()=>{
  assert.equal(normalizeSample(sample()).status,'up');
  assert.equal(normalizeSample(sample(undefined,0)).packetLossPct,100);
  assert.equal(normalizeSample({...sample(),sent:20}),null);
  assert.equal(normalizeSample({...sample(),status:'down'}),null);
  assert.equal(normalizeSample({...sample(),latencyMs:-1}),null);
});
test('observation requires matching allowlisted address and limits history',()=>{
  let d=createMonitorDevice({name:'Local',address:'127.0.0.1'},'local');
  assert.throws(()=>addObservation(d,{...sample(),address:'192.168.1.1'}));
  for(let i=0;i<70;i++) d=addObservation(d,{...sample(new Date(1765008000000+i*1000).toISOString()),address:d.address});
  assert.equal(d.history.length,HISTORY_LIMIT);assert.equal(normalizeMonitorDevice(d).history.length,HISTORY_LIMIT);
});
test('offline/stale/unauthorized statuses never claim a live device',()=>{
  const d=createMonitorDevice({name:'R1',address:'192.168.1.1'},'r');
  const t=Date.parse('2026-12-06T08:00:30Z');
  const active={connected:true,allowedIPv4:['192.168.1.1']};
  assert.equal(deviceStatus(d,active,t).state,'not-monitored');
  const tested=addObservation(d,{...sample(),address:d.address});
  assert.equal(deviceStatus(tested,active,t).state,'up');
  assert.equal(deviceStatus(tested,active,t+180000).state,'stale');
  assert.equal(deviceStatus(tested,{connected:false},t).state,'not-monitored');
  assert.equal(deviceStatus(tested,{connected:true,allowedIPv4:[]},t).state,'not-monitored');
  assert.equal(overviewStats([tested],active,t).up,1);
});
