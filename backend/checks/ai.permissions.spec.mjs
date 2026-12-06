import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_KNOWLEDGE_PERMISSIONS, KNOWLEDGE_SOURCES, normalizeKnowledgePermissions } from '../src/ai/permissionPolicy.mjs';
test('All four knowledge permissions default OFF', () => {
 assert.deepEqual(KNOWLEDGE_SOURCES, ['tasks','notes','configs','topologies']);
 assert.deepEqual(Object.values(DEFAULT_KNOWLEDGE_PERMISSIONS), [false,false,false,false]);
});
test('Permission validation accepts four explicit booleans', () => {
 const flags = {tasks:true, notes:false, configs:true, topologies:false};
 assert.deepEqual(normalizeKnowledgePermissions(flags),flags);
});
test('Permission validation rejects missing, unknown and nonboolean values', () => {
 for (const flags of [{tasks:true}, {...DEFAULT_KNOWLEDGE_PERMISSIONS,other:true}, {...DEFAULT_KNOWLEDGE_PERMISSIONS,notes:'true'}, null, []]) {
  assert.throws(()=>normalizeKnowledgePermissions(flags));
 }
});
