// CCFS_PHASE_5_4_3: independent retrieval tests; no API credentials/network required.
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRecord, rankRecords, digestRecord, approveContext, contextMessage } from '../src/ai/retrieval.mjs';
const config=projectRecord('configs','cfg-1',{id:'cfg-1',title:'MikroTik OSPF',code:'/routing ospf instance set router-id=10.0.0.1\n/ip address add address=10.0.0.1/24 interface=ether2'});
test('Configuration Library record can be projected',()=>{assert.equal(config.collection,'configs');assert.match(config.snippet,/ospf/);});
test('config preview masks credential-like lines',()=>{
 const sample=projectRecord('configs','s',{id:'s',title:'Secret config',code:'ip address 10.2.0.1\npassword=hunter2\napi_key=testtoken\n/snmp community add name=public\n/interface set ether1 name=wan'});
 assert.equal(sample.snippet.includes('hunter2'),false);
 assert.equal(sample.snippet.includes('testtoken'),false);
 assert.equal(sample.snippet.includes('name=public'),false);
 assert.match(sample.snippet,/REDACTED/);
 assert.match(sample.snippet,/ether1/);
});
test('config preview is capped at 800 characters',()=>assert.ok(projectRecord('configs','c',{id:'c',title:'A',code:'x'.repeat(5000)}).snippet.length<=800));
test('ranking matches config titles and snippet',()=>assert.equal(rankRecords('OSPF',[config])[0]?.recordId,'cfg-1'));
test('config digest changes when preview changes',()=>assert.notEqual(digestRecord(config),digestRecord({...config,snippet:'changed'})));
test('server rejects config approval if permission disabled',async()=>{
 const db={withUser:async(_uid,fn)=>fn({query:async()=>({rows:[{permissions:{configs:false,notes:true,tasks:true}}]})})};
 await assert.rejects(approveContext(db,'u',{items:[{collection:'configs',recordId:'cfg-1',digest:digestRecord(config)}]}),e=>e.status===403);
});
test('server allows currently approved config preview for the same account',async()=>{
 const db={withUser:async(_uid,fn)=>fn({query:async(sql)=>({rows:sql.includes('SELECT permissions')?[{permissions:{configs:true}}]:[{collection:'configs',record_id:'cfg-1',payload:{id:'cfg-1',title:'MikroTik OSPF',code:'/routing ospf instance set router-id=10.0.0.1\n/ip address add address=10.0.0.1/24 interface=ether2'}}]})})};
 const approved=await approveContext(db,'u',{items:[{collection:'configs',recordId:'cfg-1',digest:digestRecord(config)}]});
 assert.equal(approved.length,1);assert.match(contextMessage(approved),/\[Source 1\]/);
});
