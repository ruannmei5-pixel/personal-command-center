import test from "node:test";
import assert from "node:assert/strict";
import { createNote, parseTags, filterNotes, extractWikiLinks, findWikiLink } from "../noteModel.js";
import { normNote } from "../../../services/storage/schemas.js";

test("new templated notes retain metadata through normalization", () => {
  const note = { ...createNote("study", "n1", "2026-12-06T00:00:00.000Z"), title: "OSPF", folder: "Network", tags: ["mtcre"], project: "Lab" };
  assert.equal(normNote(note).folder, "Network");
  assert.deepEqual(normNote(note).tags, ["mtcre"]);
  assert.equal(normNote(note).project, "Lab");
  assert.match(normNote(note).content, /Key concepts/);
});
test("old notes stay valid and receive empty metadata", () => {
  const old = { id: "old", title: "Legacy", content: "Hi", pinned: true, updatedAt: "2026-12-06T00:00:00.000Z" };
  const normalized = normNote(old);
  assert.equal(normalized.folder, "");
  assert.deepEqual(normalized.tags, []);
  assert.equal(normalized.pinned, true);
});
test("tags deduplicate and filtering searches content, folder, tag, project", () => {
  assert.deepEqual(parseTags("AI, code, AI,  "), ["AI", "code"]);
  const items = [{ ...createNote("blank", "1"), title: "Router", content: "BGP", folder: "Network", tags: ["lab"], project: "RIN" }, { ...createNote("blank", "2"), title: "Shopping" }];
  assert.deepEqual(filterNotes(items, { search: "bgp", tag: "lab", project: "RIN", folder: "Network" }).map((n) => n.id), ["1"]);
  assert.deepEqual(filterNotes(items, { search: "notfound" }), []);
});
test("wiki links resolve by title without executing input", () => {
  const notes = [{ ...createNote("blank", "n1"), title: "OSPF Area 0" }];
  assert.deepEqual(extractWikiLinks("See [[OSPF Area 0]] and [[Missing]]"), ["OSPF Area 0", "Missing"]);
  assert.equal(findWikiLink("ospf area 0", notes).id, "n1");
  assert.equal(findWikiLink("missing", notes), null);
});
