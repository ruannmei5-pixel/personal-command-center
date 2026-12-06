import test from 'node:test';
import assert from 'node:assert/strict';
import { createFromTemplate, createTopology, addNode, connectNodesWithPorts, normalizeTopology, updateNode, getFreePorts, exportDocument } from '../topologyModel.js';
import { executeDeviceCommand } from '../terminalModel.js';

const cli=(doc,id,input)=>executeDeviceCommand(doc,doc.nodes.find(n=>n.id===id),input);

test('guided cabling can select named ports and refuses occupied or nonexistent ports',()=>{
  let d=createTopology('Lab','lab');
  d=addNode(d,'router','r1','mikrotik-hex');d=addNode(d,'switch','s1','switch-generic');d=addNode(d,'pc','p1','pc-win');
  d=connectNodesWithPorts(d,'r1','s1','ether3','ether7','a');
  assert.equal(d.links[0].sourceInterface,'ether3');
  assert.equal(d.links[0].targetInterface,'ether7');
  assert.equal(getFreePorts(d,'r1').includes('ether3'),false);
  assert.throws(()=>connectNodesWithPorts(d,'r1','p1','ether3','Ethernet','b'),/occupied/);
  assert.throws(()=>connectNodesWithPorts(d,'r1','p1','bad','Ethernet','b'),/unavailable/);
  d=connectNodesWithPorts(d,'r1','p1','ether4','Ethernet','b');
  assert.equal(d.links.length,2);
});

test('device terminal shows commands and does not execute external commands',()=>{
  const d=createFromTemplate('lan','Office','office');
  const help=cli(d,'r1','help').output.join(' ');
  assert.match(help,/SIMULATION/);
  assert.match(cli(d,'sw1','show interfaces').output.join('\n'),/ether1/);
  assert.match(cli(d,'pc1','show links').output.join(' '),/SW-Office/);
  assert.match(cli(d,'r1','ssh user@1.2.3.4').output.join(' '),/not supported/);
  assert.equal(cli(d,'pc1','clear').clear,true);
});

test('terminal can update hostname, primary IP, gateway and VLAN in topology',()=>{
  let d=createFromTemplate('lan','LAN','lan');
  for(const cmd of ['set hostname Router-TJKT','set ip 172.16.30.1/24','set gateway 172.16.30.254','set vlan 20']){
    const result=cli(d,'r1',cmd);
    assert.ok(result.patch,cmd);
    d=updateNode(d,'r1',result.patch);
  }
  const n=d.nodes.find(n=>n.id==='r1');
  assert.equal(n.name,'Router-TJKT');assert.equal(n.ip,'172.16.30.1/24');assert.equal(n.gateway,'172.16.30.254');assert.equal(n.vlan,'20');
  assert.equal(cli(d,'r1','set ip 256.1.1.1/24').patch,null);
  assert.equal(cli(d,'r1','set vlan 4095').patch,null);
  assert.equal(cli(d,'r1','set gateway 192.168.1.1/20').patch,null);
});

test('interface configurations persist after JSON export and import, and reject unknown ports',()=>{
  let d=createFromTemplate('ha','HA','ha');
  const patch=cli(d,'r1','set interface ether1 ip 10.0.0.1/30').patch;
  assert.ok(patch);
  d=updateNode(d,'r1',patch);
  d=updateNode(d,'r1',cli(d,'r1','set interface ether1 vlan 10').patch);
  d=updateNode(d,'r1',cli(d,'r1','set interface ether1 state down').patch);
  const restored=normalizeTopology(JSON.parse(exportDocument(d)));
  const val=restored.nodes.find(x=>x.id==='r1').interfaces.ether1;
  assert.deepEqual(val,{ip:'10.0.0.1/30',vlan:'10',enabled:false});
  assert.equal(cli(d,'r1','set interface ether99 ip 10.0.0.1/30').patch,null);
  assert.equal(cli(d,'r1','set interface ether1 vlan 7000').patch,null);
  assert.match(cli(d,'r1','show running-config').output.join(' '),/interface ether1/);
  assert.throws(()=>updateNode(d,'r1',{modelId:'cisco-isr'}),/interface/);
});

test('terminal works on other device types and ping remains labelled simulation',()=>{
  let d=createFromTemplate('wan','WAN','w');
  assert.match(cli(d,'pc1','ping 1.1.1.1').output.join(' '),/NOT ICMP/);
  assert.match(cli(d,'net','show status').output.join(' '),/Internet Cloud/);
  assert.ok(cli(d,'sw1','set interface ether2 state down').patch);
  assert.ok(cli(d,'pc1','set interface Ethernet ip 192.168.10.7/24').patch);
  assert.equal(cli(d,'r1','set interface ether2 state bad').patch,null);
});
