import test from "node:test";
import assert from "node:assert/strict";
import { diffCollection, filterActivity, capActivity } from "../activityModel.js";
const uid = () => "entry-1";
const now = "2026-12-06T00:00:00.000Z";
const a = { id: "1", title: "Alpha", done: false, project: "CCFS" };

test("created and deleted records have references", () => {
  assert.deepEqual(diffCollection("tasks", [], [a], now, uid)[0], { id:"entry-1", domain:"tasks", action:"created", referenceId:"1", title:"Alpha", project:"CCFS", at:now });
  assert.equal(diffCollection("tasks", [a], [], now, uid)[0].action, "deleted");
});
test("updates and completion are recognized", () => {
  assert.equal(diffCollection("notes", [a], [{...a,title:"Beta"}], now, uid)[0].action, "updated");
  assert.equal(diffCollection("tasks", [a], [{...a,done:true}], now, uid)[0].action, "completed");
  assert.equal(diffCollection("tasks", [{...a,done:true}], [a], now, uid)[0].action, "reopened");
});
test("no activity for an unchanged snapshot", () => {
  assert.equal(diffCollection("events", [a], [{...a}], now, uid).length, 0);
});
test("filter by domain, action and text", () => {
  const rows = [diffCollection("tasks", [], [a], now, uid)[0], diffCollection("notes", [], [{...a,id:"2",title:"Reference"}], now, uid)[0]];
  assert.equal(filterActivity(rows, {domain:"notes"}).length, 1);
  assert.equal(filterActivity(rows, {query:"alpha"}).length, 1);
  assert.equal(filterActivity(rows, {action:"deleted"}).length, 0);
});
test("cap activity keeps newest 500", () => {
  const entries = Array.from({length:550}, (_, i) => ({id:String(i)}));
  assert.equal(capActivity(entries).length, 500);
  assert.equal(capActivity(entries)[0].id, "50");
});
