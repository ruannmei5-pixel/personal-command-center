import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyHealthResponse, classifyHealthFailure, HEALTH_PROVIDER_IDS } from '../src/features/ai/healthMonitor.mjs';

test('success distinguishes backend from actual provider availability', () => {
 const x=classifyHealthResponse(200,{providers:[{id:'ollama',label:'Ollama',configured:true,model:'qwen3:4b'}]},42);
 assert.equal(x.state,'reachable'); assert.equal(x.durationMs,42); assert.equal(x.providers[0].configured,true);
 assert.match(x.message,/belum diuji/);
});
test('missing provider entries remain unconfigured',()=>{
 const x=classifyHealthResponse(200,{providers:[]},15);assert.equal(x.providers.length,4);assert.ok(x.providers.every(p=>!p.configured));
});
test('configured must be exactly boolean true',()=>{
 const x=classifyHealthResponse(200,{providers:[{id:'openai',configured:'true'}]},2);assert.equal(x.providers.find(p=>p.id==='openai').configured,false);
});
test('HTTP 401 is not called offline',()=>assert.equal(classifyHealthResponse(401,null,1).state,'auth'));
test('HTTP 403 is authentication case',()=>assert.equal(classifyHealthResponse(403,null,1).state,'auth'));
test('HTTP 500 is an error',()=>assert.equal(classifyHealthResponse(500,null,1).state,'error'));
test('invalid success payload must fail',()=>assert.equal(classifyHealthResponse(200,{providers:{}},1).state,'error'));
test('timeout reported without provider details',()=>{const x=classifyHealthFailure({name:'AbortError'});assert.match(x.message,/8 detik/);assert.equal(x.providers.length,0);});
test('connection failure reported as backend error',()=>assert.equal(classifyHealthFailure(new Error('network')).state,'error'));
test('only expected provider IDs are shown',()=>{const x=classifyHealthResponse(200,{providers:[{id:'unknown',configured:true}]},5);assert.deepEqual(x.providers.map(p=>p.id),HEALTH_PROVIDER_IDS);});
test('latency cannot be negative',()=>assert.equal(classifyHealthResponse(200,{providers:[]},-2).durationMs,0));
test('labels and model values are bounded',()=>{const x=classifyHealthResponse(200,{providers:[{id:'nvidia',label:'a'.repeat(1000),model:'b'.repeat(1000)}]},0);assert.equal(x.providers.find(p=>p.id==='nvidia').label.length,80);assert.equal(x.providers.find(p=>p.id==='nvidia').model.length,120);});
