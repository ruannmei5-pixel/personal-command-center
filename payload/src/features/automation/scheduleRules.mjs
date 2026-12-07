// CCFS 5.6.4 — review reminders only. No task mutations, scheduler, network or AI calls.
export const SCHEDULE_KEY = 'ccfs:auto:review-schedules:564';
export const SCHEDULE_LIMIT = 15;
const VALID_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const VALID_ID = /^[A-Za-z0-9_-]{1,90}$/;
const validIso = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) && /^\d{4}-\d\d-\d\dT/.test(value);

export function normalizeSchedule(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!VALID_ID.test(raw.id || '') || !VALID_ID.test(raw.ruleId || '')) return null;
  if (!['daily', 'weekly'].includes(raw.frequency) || !VALID_TIME.test(raw.time || '')) return null;
  if (!Number.isInteger(raw.weekday) || raw.weekday < 0 || raw.weekday > 6) return null;
  if (typeof raw.enabled !== 'boolean' || !validIso(raw.createdAt)) return null;
  if (raw.lastReviewedSlot != null && !validIso(raw.lastReviewedSlot)) return null;
  return { id: raw.id, ruleId: raw.ruleId, frequency: raw.frequency, time: raw.time,
    weekday: raw.weekday, enabled: raw.enabled, createdAt: raw.createdAt,
    lastReviewedSlot: raw.lastReviewedSlot || null };
}
export function readSchedules(storage) {
  try {
    const value = JSON.parse(storage.getItem(SCHEDULE_KEY) || 'null');
    if (!Array.isArray(value)) return [];
    const used = new Set();
    return value.slice(0, SCHEDULE_LIMIT).map(normalizeSchedule).filter(item => {
      if (!item || used.has(item.id)) return false;
      used.add(item.id); return true;
    });
  } catch { return []; }
}
export function saveSchedules(storage, schedules) {
  if (!Array.isArray(schedules) || schedules.length > SCHEDULE_LIMIT) return false;
  const parsed = schedules.map(normalizeSchedule);
  if (parsed.some(x => !x) || new Set(parsed.map(x => x.id)).size !== parsed.length) return false;
  try { storage.setItem(SCHEDULE_KEY, JSON.stringify(parsed)); return true; } catch { return false; }
}
function occurrence(base, schedule, offset = 0) {
  const [hour, minute] = schedule.time.split(':').map(Number);
  const value = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, minute);
  if (schedule.frequency === 'daily') value.setDate(value.getDate() + offset);
  else value.setDate(value.getDate() + ((schedule.weekday - value.getDay() + 7) % 7) + offset * 7);
  return value;
}
export function scheduleStatus(schedule, rule, now = new Date()) {
  const s = normalizeSchedule(schedule);
  if (!s || !(now instanceof Date) || Number.isNaN(now.getTime())) return { status: 'invalid', due: false, slot: null, next: null };
  if (!rule || rule.id !== s.ruleId) return { status: 'rule-missing', due: false, slot: null, next: null };
  if (!s.enabled || rule.enabled !== true) return { status: 'paused', due: false, slot: null, next: null };
  let next = occurrence(now, s);
  let last;
  if (next.getTime() > now.getTime()) {
    last = occurrence(now, s, -1);
  } else {
    last = next;
    next = occurrence(now, s, 1);
  }
  const slot = last.toISOString();
  const createdAt = Date.parse(s.createdAt);
  // Never consider a review due for an occurrence prior to creation.
  const due = last.getTime() >= createdAt && (!s.lastReviewedSlot || Date.parse(s.lastReviewedSlot) < last.getTime());
  return { status: due ? 'due' : 'upcoming', due, slot: due ? slot : null, next: next.toISOString() };
}
export function markReviewed(schedule, rule, now = new Date()) {
  const state = scheduleStatus(schedule, rule, now);
  if (!state.due || !state.slot) return null;
  return normalizeSchedule({ ...schedule, lastReviewedSlot: state.slot });
}
