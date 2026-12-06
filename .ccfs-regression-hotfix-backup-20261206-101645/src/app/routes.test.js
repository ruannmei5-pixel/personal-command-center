import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ROUTE_ID,
  ROUTES,
  hashForRoute,
  pathForRoute,
  resolveRoute,
  routeForShortcut,
  routeFromHash,
} from "./routes.js";
import { SHORTCUT_PAGES, START_PAGES } from "../settingsConfig.js";

test("every route has a unique id and path", () => {
  assert.equal(new Set(ROUTES.map((r) => r.id)).size, ROUTES.length);
  assert.equal(new Set(ROUTES.map((r) => r.path)).size, ROUTES.length);
  assert.ok(ROUTES.every((r) => r.path.startsWith("/")));
});

test("page ids stay in sync with the settings the app already stores", () => {
  assert.ok(SHORTCUT_PAGES.every((id) => ROUTES.some((r) => r.id === id)), "Each saved shortcut must refer to an existing page");
  for (const page of START_PAGES) assert.ok(ROUTES.some((r) => r.id === page), `start page ${page} has a route`);
});

test("hash <-> route", () => {
  assert.equal(routeFromHash("#/tasks").id, "Tasks");
  assert.equal(routeFromHash("#/quick-tools").id, "Quick Tools");
  assert.equal(routeFromHash("#/TASKS/").id, "Tasks");
  assert.equal(routeFromHash("#/tasks?filter=done").id, "Tasks");
  assert.equal(routeFromHash("#/nope"), null);
  assert.equal(routeFromHash(""), null);
  assert.equal(routeFromHash("#tasks"), null);
  assert.equal(routeFromHash(undefined), null);
  assert.equal(hashForRoute("AI Assistant"), "#/ai-assistant");
  assert.equal(pathForRoute("does-not-exist"), "/overview");
});

test("an empty or unknown hash resolves to the start page, then to Overview", () => {
  assert.equal(resolveRoute("", "Notes").id, "Notes");
  assert.equal(resolveRoute("#/bogus", "Calendar").id, "Calendar");
  assert.equal(resolveRoute("#/tasks", "Notes").id, "Tasks"); // the URL wins over the start page
  assert.equal(resolveRoute("", "not-a-page").id, DEFAULT_ROUTE_ID);
});

test("Alt+digit shortcuts map to routes in order and ignore digits beyond the table", () => {
  assert.equal(routeForShortcut(1).id, "Overview");
  assert.equal(routeForShortcut(7).id, "Settings");
  assert.equal(routeForShortcut(8), null);
  assert.equal(routeForShortcut(9), null);
});
