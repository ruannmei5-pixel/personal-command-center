import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSafeMermaidSvg, MAX_MERMAID_SOURCE_LENGTH } from '../src/features/ai/components/mermaidSafety.mjs';

const validSvg = '<svg role="img"><text>Router</text></svg>';

test('valid diagram: parse and render are called exactly once', async () => {
  const calls = [];
  const mermaid = {
    parse: async (text, options) => { calls.push(['parse', text, options]); return { diagramType: 'flowchart' }; },
    render: async (id, text) => { calls.push(['render', id, text]); return { svg: validSvg }; },
  };
  assert.equal(await renderSafeMermaidSvg(mermaid, 'flowchart LR\nR1-->R2', 'ccfs_1'), validSvg);
  assert.deepEqual(calls[0], ['parse', 'flowchart LR\nR1-->R2', { suppressErrors: true }]);
  assert.deepEqual(calls[1], ['render', 'ccfs_1', 'flowchart LR\nR1-->R2']);
});

test('invalid syntax: never call render', async () => {
  let renderCalls = 0;
  const mermaid = { parse: async () => false, render: async () => { renderCalls++; return { svg: validSvg }; } };
  assert.equal(await renderSafeMermaidSvg(mermaid, 'graph A[invalid', 'id'), null);
  assert.equal(renderCalls, 0);
});

test('parser error: fallback without running render', async () => {
  let renderCalls = 0;
  const mermaid = { parse: async () => { throw Error('bad syntax'); }, render: async () => { renderCalls++; } };
  assert.equal(await renderSafeMermaidSvg(mermaid, 'bad', 'id'), null);
  assert.equal(renderCalls, 0);
});

test('render failure: fallback instead of propagating error', async () => {
  const mermaid = { parse: async () => ({ diagramType: 'flowchart' }), render: async () => { throw Error('layout failed'); } };
  assert.equal(await renderSafeMermaidSvg(mermaid, 'flowchart LR\nA-->B', 'id'), null);
});

test('no source, empty source, too-long source: do not parse or render', async () => {
  let called = 0;
  const mermaid = { parse: async () => { called++; return true; }, render: async () => { called++; return { svg: validSvg }; } };
  for (const source of ['', '  ', null, 'x'.repeat(MAX_MERMAID_SOURCE_LENGTH + 1)]) {
    assert.equal(await renderSafeMermaidSvg(mermaid, source, 'id'), null);
  }
  assert.equal(called, 0);
});

test('empty or error SVG is rejected', async () => {
  let svg = '';
  const mermaid = { parse: async () => true, render: async () => ({ svg }) };
  assert.equal(await renderSafeMermaidSvg(mermaid, 'flowchart LR\nA-->B', 'id'), null);
  svg = '<svg><g class="error-icon">Syntax error</g></svg>';
  assert.equal(await renderSafeMermaidSvg(mermaid, 'flowchart LR\nA-->B', 'id'), null);
});

test('missing Mermaid API gracefully falls back', async () => {
  assert.equal(await renderSafeMermaidSvg({}, 'flowchart LR\nA-->B', 'id'), null);
});
