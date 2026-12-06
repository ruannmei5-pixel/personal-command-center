import test from "node:test";
import assert from "node:assert/strict";
import { nextDate, canComplete, filterTasks } from "../taskModel.js";
import { normTask } from "../../../services/storage/schemas.js";
test("monthly recurrence clamps to valid month days", () => assert.equal(nextDate("2026-01-31", "monthly"), "2026-02-28"));
test("dependencies require completed prerequisites", () => { const blocked = { id: "b", dependsOn: ["a"] }; assert.equal(canComplete(blocked, [{id:"a",done:false}]), false); assert.equal(canComplete(blocked, [{id:"a",done:true}]), true); });
test("filters operate on priority, project and labels", () => { const tasks = [{title:"Write docs",priority:"High",project:"RIN",labels:["AI"]}]; assert.equal(filterTasks(tasks,{search:"ai",project:"RIN",priority:"High"}).length,1); });
test("extended data survives schema normalization", () => { const task = {id:"a", title:"Work", done:false, priority:"High",deadline:"",project:"RIN",labels:["AI"],subtasks:[{id:"s",title:"Step",done:true}]}; const normalized = normTask(task); assert.equal(normalized.project,"RIN"); assert.equal(normalized.subtasks[0].done,true); });
