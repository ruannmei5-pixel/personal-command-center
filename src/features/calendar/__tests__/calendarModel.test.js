import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays,startOfWeek,monthGrid,eventDates,itemsForRange,cleanEventExtras } from '../calendarModel.js';
test('day arithmetic crosses year and respects week start',()=>{assert.equal(addDays('2026-12-31',1),'2027-01-01'); assert.equal(startOfWeek('2026-12-06',1),'2026-11-30');});
test('month grid contains complete calendar weeks',()=>{const days=monthGrid('2026-12-06');assert.equal(days[0],'2026-11-30');assert.equal(days.length%7,0);assert.ok(days.includes('2026-12-31'));});
test('weekly recurrence stays on weekdays and respects end date',()=>{assert.deepEqual(eventDates({date:'2026-12-01',repeat:'weekly',repeatUntil:'2026-12-15'},'2026-12-01','2026-12-31'),['2026-12-01','2026-12-08','2026-12-15']);});
test('monthly recurrence clamps short months and returns to 31st',()=>{assert.deepEqual(eventDates({date:'2027-01-31',repeat:'monthly'},'2027-01-01','2027-03-31'),['2027-01-31','2027-02-28','2027-03-31']);});
test('tasks and events are derived in one agenda, no duplicate task data',()=>{const a=itemsForRange([{id:'e1',date:'2026-12-01',time:'10:00'}],[{id:'t1',deadline:'2026-12-01',done:false}],'2026-12-01','2026-12-02');assert.deepEqual(a.map(x=>x.kind),['event','task']);});
test('event extra fields are sanitized',()=>{assert.deepEqual(cleanEventExtras({date:'2026-12-01',repeat:'invalid',reminder:-5}),{description:'',project:'',repeat:'none',repeatUntil:'',reminder:null});});
