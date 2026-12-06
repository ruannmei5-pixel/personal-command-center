import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_CONFIGS } from '../builtins.js';
import { CATEGORIES, VERSIONS, parseTags, normalizeConfig, prepareConfig, searchConfigs, mergeConfigs } from '../configModel.js';
const raw = {title:' VLAN Lab ',version:'RouterOS v7',category:'VLAN',tags:['lab','Lab','vlan'],description:' test ',code:'/interface vlan print'};
test('built-in references have valid categories, versions, and unique IDs',()=>{
  assert.ok(BUILTIN_CONFIGS.length>=12);assert.equal(new Set(BUILTIN_CONFIGS.map(x=>x.id)).size,BUILTIN_CONFIGS.length);
  for(const x of BUILTIN_CONFIGS){assert.ok(CATEGORIES.includes(x.category));assert.ok(VERSIONS.includes(x.version));assert.ok(x.code.trim());}
});
test('normalizer retains clean user entries and rejects invalid data',()=>{
  assert.equal(normalizeConfig(null),null);assert.equal(normalizeConfig({id:'1',title:''}),null);
  let e=normalizeConfig({...raw,id:'one',updatedAt:'2026-12-06T01:00:00Z'});
  assert.equal(e.title,'VLAN Lab');assert.deepEqual(e.tags,['lab','vlan']);assert.equal(e.source,'user');
  assert.equal(normalizeConfig({...raw,id:'one',code:'x'.repeat(12001)}),null);
});
test('create validates title, code, version and generates stable fields',()=>{
  assert.throws(()=>prepareConfig({...raw,title:' '}),/Judul/);
  assert.throws(()=>prepareConfig({...raw,code:' '}),/kosong/);
  assert.throws(()=>prepareConfig({...raw,version:'FakeOS'}),/Versi/);
  assert.throws(()=>prepareConfig({...raw,category:'No category'}),/Kategori/);
  const e=prepareConfig(raw,{id:'custom1',now:'2026-12-06T01:00:00.000Z'});
  assert.equal(e.id,'custom1');assert.equal(e.updatedAt,'2026-12-06T01:00:00.000Z');
});
test('tags trim, deduplicate and cap lengths',()=>{
  assert.deepEqual(parseTags(' ospf,OSPF, bgp ,, BGP '),['ospf','bgp']);
  assert.equal(parseTags(Array(30).fill(0).map((_,i)=>`t${i}`)).length,12);
});
test('search matches version, category, source, tags, code and multiple words',()=>{
  const custom=prepareConfig(raw,{id:'mine',now:'2026-12-06T01:00:00.000Z'});
  const all=mergeConfigs(BUILTIN_CONFIGS,[custom]);
  assert.equal(searchConfigs(all,{source:'user'}).length,1);
  assert.equal(searchConfigs(all,{source:'user',category:'VLAN',version:'RouterOS v7',tag:'lab',query:'interface vlan'}).length,1);
  assert.equal(searchConfigs(all,{query:'not-a-real-command-xxx'}).length,0);
});
test('merge skips malformed records and cannot override built-ins',()=>{
  const fake=prepareConfig(raw,{id:BUILTIN_CONFIGS[0].id,now:'2026-12-06T01:00:00.000Z'});
  const merged=mergeConfigs(BUILTIN_CONFIGS,[fake,null,prepareConfig(raw,{id:'user1',now:'2026-12-06T01:00:00.000Z'})]);
  assert.equal(merged.length,BUILTIN_CONFIGS.length+1);
  assert.equal(merged.find(x=>x.id===BUILTIN_CONFIGS[0].id).source,'builtin');
});
