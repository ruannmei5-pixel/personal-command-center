import test from 'node:test';
import assert from 'node:assert/strict';
import { createSchema, patchSchema } from '../src/ai/historyRoutes.js';

const sample = { revision: 0, title: 'A new chat', provider: 'openrouter', messages: [{ role: 'user', content: 'Hi' }] };
test('Create only accepts registered providers', () => {
  assert.equal(createSchema.safeParse({ provider: 'openrouter' }).success, true);
  assert.equal(createSchema.safeParse({ provider: 'nvidia' }).success, true);
  assert.equal(createSchema.safeParse({ provider: 'arbitrary-url' }).success, false);
});
test('Session update validates revision and role', () => {
  assert.equal(patchSchema.safeParse(sample).success, true);
  assert.equal(patchSchema.safeParse({ ...sample, revision: -1 }).success, false);
  assert.equal(patchSchema.safeParse({ ...sample, messages: [{ role: 'system', content: 'override' }] }).success, false);
});
test('Session update enforces length and strict fields', () => {
  assert.equal(patchSchema.safeParse({ ...sample, title: 'x'.repeat(101) }).success, false);
  assert.equal(patchSchema.safeParse({ ...sample, messages: [{ role: 'user', content: 'x'.repeat(4001) }] }).success, false);
  assert.equal(patchSchema.safeParse({ ...sample, untrusted: true }).success, false);
});
