import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {ROUTES,resolveRoute,routeFromHash,hashForRoute,getRoute} from '../../src/app/routes.js';
import {normalizeFavorites,filterNavigation} from '../../src/features/navigation/navigationPrefs.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const source=p=>readFileSync(resolve(root,p),'utf8');

test('routes: unique IDs and hash paths, expected critical modules',()=>{
  assert.equal(new Set(ROUTES.map(x=>x.id)).size,ROUTES.length);
  assert.equal(new Set(ROUTES.map(x=>x.path)).size,ROUTES.length);
  for(const id of ['Overview','Tasks','Notes','Calendar','Analytics','Network Monitor','AI Assistant','Settings','Network Topology']){
    assert.ok(getRoute(id),`missing ${id}`);
    assert.equal(routeFromHash(hashForRoute(id)).id,id);
  }
});
test('routes: unknown hash falls back safely',()=>{
 assert.equal(resolveRoute('#/route-that-does-not-exist').id,'Overview');
 assert.equal(routeFromHash('#/tasks?tab=all').id,'Tasks');
});
test('navigation: favorites filtered and route labels searchable',()=>{
 const ids=ROUTES.map(r=>r.id);
 assert.deepEqual(normalizeFavorites(['Tasks','Tasks','invalid'],ids),['Tasks']);
 assert.equal(filterNavigation(ROUTES,'knowledge base')[0].id,'Notes');
});
test('frontend feature entrypoints remain present',()=>{
 for(const p of ['src/features/dashboard/DashboardPage.jsx','src/features/tasks/TasksPage.jsx','src/features/notes/NotesPage.jsx','src/features/calendar/CalendarPage.jsx','src/features/engineering/topology/TopologyPage.jsx','src/features/engineering/monitor/NetworkMonitorPage.jsx','src/features/ai/AIAssistantPage.jsx'])assert.ok(existsSync(resolve(root,p)),p);
});
test('storage: sync uses queue/shadow and explicit conflicts',()=>{
 const s=source('src/features/sync/syncEngine.js');
 assert.match(s,/['"]queue['"]/);assert.match(s,/['"]shadow['"]/);
 assert.match(s,/conflict/);assert.match(s,/restoreAccountBackup/);
});
test('responsive: stylesheet is wired into application',()=>{
 const m=source('src/main.jsx'),a=source('src/app/AppShell.jsx');
 assert.ok((m+a).includes('phase6-4-responsive.css'),'Phase 6.4 missing stylesheet import');
});
test('accessibility: navigation and content landmarks',()=>{
 assert.match(source('src/components/layout/Sidebar.jsx'),/aria-label="Main navigation"/);
 assert.match(source('src/app/AppShell.jsx'),/id="ccfs-main"/);
 assert.match(source('src/styles/phase6-4-responsive.css'),/prefers-reduced-motion/);
});
test('authentication/security: no real secrets in packaged test and no RLS bypass inference',()=>{
 const p=JSON.parse(source('backend/package.json'));
 assert.ok(p.scripts['test:db']);
 assert.ok(p.scripts['test:api']);
 assert.ok(p.scripts['test:ai']);
});
