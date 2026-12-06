import test from 'node:test';
import assert from 'node:assert/strict';
import { saveKnowledgePermissions } from '../src/ai/permissionRoutes.js';

const allowed = { tasks: false, notes: true, configs: true, topologies: false };
function fakeDb(initialRevision = null) {
  let row = initialRevision === null ? null : { revision: initialRevision, permissions: { ...allowed, notes: false } };
  const sqlCalls = [];
  return {
    sqlCalls,
    get row() { return row; },
    async withUser(userId, fn) {
      assert.equal(userId, 'account-a');
      return fn({ async query(sql, values) {
        sqlCalls.push(sql);
        assert.equal(values[0], 'account-a');
        const data = JSON.parse(values[1]);
        if (sql.includes('UPDATE ccfs_ai_knowledge_permissions')) {
          if (row && row.revision === values[2]) {
            row = { revision: row.revision + 1, permissions: data };
            return { rowCount: 1, rows: [row] };
          }
          return { rowCount: 0, rows: [] };
        }
        if (sql.includes('INSERT INTO ccfs_ai_knowledge_permissions')) {
          if (row) return { rowCount: 0, rows: [] };
          row = { revision: 1, permissions: data };
          return { rowCount: 1, rows: [row] };
        }
        throw new Error('Unexpected SQL');
      } });
    },
  };
}

test('first save creates a permission row at revision 1', async () => {
  const db = fakeDb();
  const saved = await saveKnowledgePermissions(db, 'account-a', allowed, 0);
  assert.equal(saved.revision, 1);
  assert.equal(saved.permissions.notes, true);
  assert.equal(db.sqlCalls.length, 2);
});

test('second save updates an existing row instead of falsely returning 409', async () => {
  const db = fakeDb(1);
  const saved = await saveKnowledgePermissions(db, 'account-a', allowed, 1);
  assert.equal(saved.revision, 2);
  assert.equal(saved.permissions.configs, true);
  assert.equal(db.sqlCalls.length, 1);
});

test('subsequent saves continue to increment revision', async () => {
  const db = fakeDb(7);
  const saved = await saveKnowledgePermissions(db, 'account-a', allowed, 7);
  assert.equal(saved.revision, 8);
});

test('stale revision rejects changes without overwriting', async () => {
  const db = fakeDb(5);
  const saved = await saveKnowledgePermissions(db, 'account-a', allowed, 4);
  assert.equal(saved, null);
  assert.equal(db.row.revision, 5);
  assert.equal(db.row.permissions.notes, false);
});

test('initial revision zero cannot overwrite an existing row', async () => {
  const db = fakeDb(2);
  const saved = await saveKnowledgePermissions(db, 'account-a', allowed, 0);
  assert.equal(saved, null);
  assert.equal(db.row.revision, 2);
});
