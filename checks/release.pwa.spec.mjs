import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildServiceWorker } from '../src/pwa/swBuild.mjs';
const template = readFileSync(new URL('../src/pwa/sw.template.js',import.meta.url),'utf8');
test('worker caches only known bundle paths',()=>{
  const sw = buildServiceWorker(template,['assets/index-a1.js','assets/index-a1.css']);
  assert.match(sw,/ccfs-shell-v6-/);
  assert.match(sw,/assets\/index-a1.js/);
  assert.ok(sw.includes("url.pathname.startsWith('/api/')"));
  assert.ok(sw.includes('request.method !== \'GET\''));
  assert.ok(!sw.includes('__CCFS_PRECACHE__'));
});
test('rejects unexpected paths',()=>assert.throws(()=>buildServiceWorker(template,['assets/hello file.js']),/Unexpected/));
test('worker version changes with assets',()=>assert.notEqual(buildServiceWorker(template,['assets/a.js']),buildServiceWorker(template,['assets/b.js'])));
test('manifest is valid standalone app',()=>{
  const m=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
  assert.equal(m.display,'standalone');assert.equal(m.icons.length,2);assert.equal(m.scope,'/');
});
test('new worker does not unilaterally activate',()=>{
  assert.ok(!template.includes("self.addEventListener('install', event => { self.skipWaiting()"));
  assert.ok(template.includes('CCFS_ACTIVATE_UPDATE'));
});

test('skip link preserves hash router',()=>{
  const source=readFileSync(new URL('../src/pwa/skipLink.js',import.meta.url),'utf8');
  assert.match(source,/preventDefault/); assert.match(source,/ccfs-main/);
});
test('worker does not store API/AI responses',()=>{
  assert.match(template,/url.pathname.startsWith\('\/api\/'\)/);
  assert.ok(!template.includes('cache.put(request'));
});
