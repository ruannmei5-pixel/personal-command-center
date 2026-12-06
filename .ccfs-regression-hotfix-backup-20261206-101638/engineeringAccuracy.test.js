import test from 'node:test';
import assert from 'node:assert/strict';
import { vlsm } from '../calculators/ipv4.js';
import { createFromTemplate, updateNode } from '../topology/topologyModel.js';
import { pathBetween, simulatePing } from '../topology/simulation.js';

test('two-host LAN uses /30 not /31', () => {
 const x = vlsm('192.168.4.0/24', [{name:'LAN', hosts:2}]);
 assert.equal(x.assignments[0].cidr, '192.168.4.0/30');
 assert.equal(x.assignments[0].usable, 2);
});
test('explicit PTP two endpoints uses /31', () => {
 const x = vlsm('10.0.0.0/24', [{name:'WAN',hosts:2,kind:'ptp'}]);
 assert.equal(x.assignments[0].cidr, '10.0.0.0/31');
});
test('invalid PTP request is rejected', () => {
 assert.throws(() => vlsm('10.0.0.0/24',[{hosts:3,kind:'ptp'}]), /PTP/);
 assert.throws(() => vlsm('10.0.0.0/24',[{hosts:2,kind:'invalid'}]), /Jenis/);
});
test('LAN and PTP remain aligned under VLSM allocation', () => {
 const v=vlsm('10.2.0.0/28',[{hosts:2,kind:'ptp'},{hosts:5,kind:'lan'},{hosts:2,kind:'lan'}]);
 assert.deepEqual(v.assignments.map(x=>x.cidr), ['10.2.0.0/29','10.2.0.8/30','10.2.0.12/31']);
});
test('diagram cable graph ignores interface-down edges', () => {
 let d=createFromTemplate('lan','Lab','lab');
 assert.ok(pathBetween(d,'pc1','r1'));
 d=updateNode(d,'sw1',{interfaces:{ether1:{enabled:false,ip:'',vlan:''}}});
 assert.equal(pathBetween(d,'pc1','r1'),null);
 assert.match(simulatePing(d,'pc1','Gateway').message,/No cable path/);
});
test('diagram label never represents real ICMP', () => {
 const d=createFromTemplate('lan','Lab','lab');
 const o=simulatePing(d,'pc1','Gateway');
 assert.equal(o.ok,true);
 assert.match(o.message,/NOT ICMP/);
});
