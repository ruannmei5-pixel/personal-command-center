import test from 'node:test';
import assert from 'node:assert/strict';
import { KNOWLEDGE_QUERIES, safeKnowledgeQuery, summarizeSources } from '../../src/features/ai/knowledgeQuery.mjs';
import {rankRecords,projectRecord,digestRecord} from '../../backend/src/ai/retrieval.mjs';

test('preset query labels and unique queries',()=>{assert.equal(KNOWLEDGE_QUERIES.length,4);assert.equal(new Set(KNOWLEDGE_QUERIES.map(x=>x.query)).size,4)});
test('query normalization strips control characters and respects server query limit',()=>{assert.equal(safeKnowledgeQuery('  OSPF\n  area '),'OSPF area');assert.equal(safeKnowledgeQuery('a'.repeat(500)).length,300)});
test('safe summary counts only supported collections',()=>assert.deepEqual(summarizeSources([{collection:'tasks'},{collection:'notes'},{collection:'configs'},{collection:'other'}]),{tasks:1,notes:1,configs:1}));
test('exact phrase in title outranks scattered terms',()=>{const a=projectRecord('notes','a',{id:'a',title:'VLAN trunk configuration',content:''});const b=projectRecord('notes','b',{id:'b',title:'Trunk setup',content:'VLAN basics and switch trunk details'});assert.equal(rankRecords('VLAN trunk',[b,a])[0].recordId,'a')});
test('irrelevant records excluded',()=>{const a=projectRecord('notes','a',{id:'a',title:'Algebra',content:'polynomials'});assert.equal(rankRecords('OSPF',[a]).length,0)});
test('score does not change source digest',()=>{const a=projectRecord('notes','a',{id:'a',title:'OSPF',content:'OSPF routing'});assert.equal(rankRecords('OSPF',[a])[0].digest,digestRecord(a))});
test('result cap remains 8',()=>{const arr=Array.from({length:12},(_,i)=>projectRecord('notes',String(i),{id:String(i),title:'OSPF',content:'routing'}));assert.equal(rankRecords('OSPF',arr).length,8)});
