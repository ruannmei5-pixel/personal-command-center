import test from 'node:test';
import assert from 'node:assert/strict';
import { getPaletteEntries, searchPalette, newQuickTask, newQuickNote } from '../commandRegistry.js';

test('pages and ready tools appear in registry', () => {
  const entries = getPaletteEntries();
  assert.ok(entries.some((x) => x.id === 'page:Tasks'));
  assert.ok(entries.some((x) => x.id === 'tool:calculator' && x.ready));
});
test('search finds keywords case insensitively', () => {
  assert.ok(searchPalette(getPaletteEntries(), 'SuBnEt').some((x) => x.id === 'tool:network-toolkit'));
  assert.ok(searchPalette(getPaletteEntries(), 'NOTES').some((x) => x.id === 'page:Notes'));
});
test('empty search returns registry', () => assert.equal(searchPalette(getPaletteEntries(), '').length, getPaletteEntries().length));
test('quick task includes compatible repository fields', () => {
  const task = newQuickTask('  Routing lab  ', 'High', 'task-1', '2026-12-06T10:00:00.000Z');
  assert.equal(task.title, 'Routing lab'); assert.equal(task.priority, 'High'); assert.deepEqual(task.dependsOn, []); assert.equal(task.done, false);
});
test('quick note includes knowledge base defaults', () => {
  const note = newQuickNote('  Design  ', 'note-1', '2026-12-06T10:00:00.000Z');
  assert.equal(note.title, 'Design'); assert.deepEqual(note.tags, []); assert.equal(note.content, '');
});
