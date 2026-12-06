import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_WIDGETS, normalizeWidgets, moveWidget, toggleWidget, configureWidget, restoreWidgets } from '../widgetModel.js';

test('default widgets include all registered items', () => {
  assert.equal(DEFAULT_WIDGETS.order.length, 5);
  assert.equal(normalizeWidgets({}).order.length, 5);
});
test('normalization strips unknown ids and duplicates and fills missing entries', () => {
  assert.deepEqual(normalizeWidgets({ order:['quick','quick','unknown'] }).order, ['quick','welcome','stats','tasks','agenda']);
});
test('reorder remains bounded and preserves each id exactly once', () => {
  const next = moveWidget(DEFAULT_WIDGETS, 'stats', -1);
  assert.equal(next.order[0], 'stats');
  assert.deepEqual(moveWidget(next, 'stats', -1).order, next.order);
});
test('toggles only named widgets', () => {
  assert.equal(toggleWidget(DEFAULT_WIDGETS, 'tasks', false).enabled.tasks, false);
  assert.equal(Object.hasOwn(toggleWidget(DEFAULT_WIDGETS, 'foo', false).enabled,'foo'),false);
});
test('config clamps corrupted limits and restores defaults', () => {
  assert.equal(configureWidget(DEFAULT_WIDGETS, 'tasks', {limit:10}).config.tasks.limit,10);
  assert.equal(configureWidget(DEFAULT_WIDGETS, 'tasks', {limit:999}).config.tasks.limit,5);
  assert.deepEqual(restoreWidgets(), normalizeWidgets(DEFAULT_WIDGETS));
});
