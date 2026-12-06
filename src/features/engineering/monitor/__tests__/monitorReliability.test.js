import test from 'node:test';
import assert from 'node:assert/strict';
import { historySummary, monitorCsv } from '../monitorReliability.js';
const entries = [
  {at:'2026-12-06T02:00:00Z',status:'up',sent:3,replies:3,latencyMs:2,packetLossPct:0,source:'local-agent'},
  {at:'2026-12-06T02:01:00Z',status:'down',sent:3,replies:0,latencyMs:null,packetLossPct:100,source:'local-agent'},
  {at:'2026-12-06T02:02:00Z',status:'up',sent:3,replies:2,latencyMs:4,packetLossPct:33.3,source:'local-agent'},
];
test('empty history reports no fabricated averages',()=>{
 assert.deepEqual(historySummary([]),{samples:0,responding:0,averageRttMs:null,averageLossPct:null});
});
test('only actual RTT values contribute to average, 10 last samples retained',()=>{
 const s=historySummary(entries);
 assert.equal(s.samples,3); assert.equal(s.responding,2); assert.equal(s.averageRttMs,3); assert.equal(s.averageLossPct,44.4);
 assert.equal(historySummary(Array(12).fill(entries[0])).samples,10);
});
test('CSV escapes titles and spreadsheet formulas',()=>{
 const csv=monitorCsv({name:'=HYPERLINK("bad")',address:'192.168.101.1',history:entries});
 assert.match(csv,/"'=HYPERLINK\(""bad""\)"/);
 assert.match(csv,/192.168.101.1/);assert.match(csv,/2026-12-06T02:00:00Z/);
 assert.equal(csv.trim().split('\r\n').length,4);
});
