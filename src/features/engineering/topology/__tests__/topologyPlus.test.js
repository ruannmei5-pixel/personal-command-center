import test from 'node:test';
import assert from 'node:assert/strict';
import { addNode, connectNodes, createFromTemplate, createTopology, deleteNode, deleteLink, exportDocument, getFreePorts, normalizeTopology, updateNode, updateLink, TEMPLATES } from '../topologyModel.js';
import { getModel, portsForNode } from '../deviceCatalog.js';
import { parseIPv4, validIPSetting, simulatePing, pathBetween } from '../simulation.js';

test('catalog has representative router/switch models and per-device ports',()=>{
  assert.ok(getModel('mikrotik-hex','router').ports.includes('ether5'));
  assert.equal(portsForNode({type:'pc',modelId:'pc-win'})[0],'Ethernet');
  assert.ok(getModel('cisco-2960','switch').ports.length>=24);
});
test('router-to-router cable automatically uses different available interfaces',()=>{
  let d=createTopology('Router lab','demo');d=addNode(d,'router','r1','mikrotik-hex');d=addNode(d,'router','r2','mikrotik-hex');
  d=connectNodes(d,'r1','r2','l1');assert.equal(d.links[0].sourceInterface,'ether1');
  assert.ok(!getFreePorts(d,'r1').includes('ether1'));
  assert.throws(()=>connectNodes(d,'r2','r1','l2'),/already exists/);
  assert.throws(()=>updateLink(d,'l1',{sourceInterface:'ether99'}),/unavailable/);
});
test('port occupancy and cable deletion work with more than two devices',()=>{
  let d=createTopology('A','test');for(const id of ['a','b','c'])d=addNode(d,'router',id);
  d=connectNodes(d,'a','b','l1');d=connectNodes(d,'a','c','l2');assert.equal(d.links[1].sourceInterface,'ether2');
  assert.throws(()=>updateLink(d,'l2',{sourceInterface:'ether1'}),/already connected/);
  d=deleteLink(d,'l1');assert.ok(getFreePorts(d,'a').includes('ether1'));
  d=deleteNode(d,'a');assert.equal(d.links.length,0);
});
test('IP validation catches octets and prefixes; normalization preserves new attributes',()=>{
  assert.deepEqual(parseIPv4('192.168.0.1'),[192,168,0,1]);assert.equal(parseIPv4('192.168.1.256'),null);
  assert.equal(validIPSetting('10.0.0.1/31'),true);assert.equal(validIPSetting('10.0.0.1/33'),false);
  assert.equal(validIPSetting('999.1.1.1'),false);
  let d=createFromTemplate('lan','Office','d1');
  assert.throws(()=>updateNode(d,'pc1',{modelId:'pc-linux'}),/lacks an interface/);
  d=updateLink(d,'b',{targetInterface:'Ethernet'});
  d=updateNode(d,'pc1',{gateway:'192.168.10.1'});
  assert.equal(normalizeTopology(d).nodes.find(n=>n.id==='pc1').gateway,'192.168.10.1');
  d=updateNode(d,'pc1',{ip:'not-an-ip'});assert.equal(normalizeTopology(d),null);
});
test('legacy v1 import is preserved and exported as schema v2',()=>{
  const d=createFromTemplate('ha','HA','one');delete d.nodes[0].modelId;delete d.nodes[0].gateway;d.version=1;
  const newDoc=normalizeTopology(d);assert.equal(newDoc.version,2);assert.ok(newDoc.nodes[0].modelId);
  assert.deepEqual(normalizeTopology(JSON.parse(exportDocument(newDoc))),newDoc);
});
test('simulated PC ping only reports physical diagram reachability',()=>{
  const lan=createFromTemplate('lan','Office','d2');const ok=simulatePing(lan,'pc1','192.168.10.1');
  assert.equal(ok.ok,true);assert.deepEqual(ok.path,['PC-1','SW-Office','Gateway']);
  assert.equal(simulatePing(lan,'pc1','8.8.8.8').ok,false);
  const wan=createFromTemplate('wan','WAN','d3');assert.equal(simulatePing(wan,'pc1','1.1.1.1').ok,true);
  assert.equal(simulatePing(wan,'pc1','9.9.9.9').ok,false);
  assert.equal(pathBetween(lan,'pc1','not-connected'),null);
});
test('all topology templates are valid',()=>{for(const name of Object.keys(TEMPLATES)){const d=createFromTemplate(name);assert.ok(normalizeTopology(d));}});
