import test from "node:test";
import assert from "node:assert/strict";
import { cleanList, normEvent, normNote, normTask, partitionByValidity } from "../schemas.js";
import { sampleEvent, sampleNote, sampleTask } from "./helpers.js";

test("normTask accepts the shape the app creates and rejects bad priority / deadline / types", () => {
  assert.deepEqual(normTask(sampleTask(1, { deadline: "2026-03-01" })).deadline, "2026-03-01");
  assert.equal(normTask(sampleTask(1, { priority: "Urgent" })), null);
  assert.equal(normTask(sampleTask(1, { deadline: "01/03/2026" })), null);
  assert.equal(normTask(sampleTask(1, { done: "yes" })), null);
  assert.equal(normTask(null), null);
  assert.equal(normTask([]), null);
});

test("normNote and normEvent validate dates and times", () => {
  assert.ok(normNote(sampleNote(1)));
  assert.equal(normNote(sampleNote(1, { updatedAt: "not a date" })), null);
  assert.ok(normEvent(sampleEvent(1, { time: "" })));
  assert.equal(normEvent(sampleEvent(1, { time: "25:00" })), null);
  assert.equal(normEvent(sampleEvent(1, { date: "2026-13-45" })), null);
});

test("partitionByValidity keeps the original objects and separates invalid from duplicate", () => {
  const a = sampleTask(1, { extra: 1 });
  const dup = sampleTask(1, { title: "dup" });
  const bad = sampleTask(2, { priority: "x" });
  const { valid, invalid, duplicates } = partitionByValidity([a, dup, bad, 42], normTask);
  assert.equal(valid[0], a); // same reference: nothing was rewritten
  assert.deepEqual(duplicates, [dup]);
  assert.deepEqual(invalid, [bad, 42]);
  assert.deepEqual(partitionByValidity("nope", normTask), { valid: [], invalid: [], duplicates: [] });
});

test("cleanList (used by backup import) drops unusable items and repeated ids", () => {
  const result = cleanList([sampleTask(1), sampleTask(1), { nope: true }, sampleTask(2)], normTask);
  assert.deepEqual(result.value.map((t) => t.id), ["t1", "t2"]);
  assert.equal(result.dropped, 2);
  assert.deepEqual(cleanList("x", normTask), { value: null, dropped: 0 });
});
