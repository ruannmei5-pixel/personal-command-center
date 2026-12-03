// Pure: decides which reminders are due right now. No storage, no browser APIs.
// The caller shows them and records them so each fires once.

const TIMER_TEXT = {
  "focus-done": ["Focus session complete", "Time for a break."],
  "break-done": ["Break finished", "Ready for the next focus session."],
  "countdown-done": ["Countdown finished", "Your countdown has reached zero."],
};
const RECENT_MS = 2 * 60 * 1000; // never announce something that finished long ago

const parseDay = (key) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
  return m ? { y: +m[1], mo: +m[2] - 1, d: +m[3] } : null;
};

export function dueReminders({ nowMs, tasks, events, prefs, timer }) {
  const out = [];

  if (prefs.timer.enabled && timer) {
    for (const mode of ["pomodoro", "countdown"]) {
      const run = timer.runs[mode];
      if (run.notice && TIMER_TEXT[run.notice] && run.finishedAt && nowMs - run.finishedAt >= 0 && nowMs - run.finishedAt < RECENT_MS) {
        out.push({ id: `timer:${mode}:${run.finishedAt}`, title: TIMER_TEXT[run.notice][0], body: TIMER_TEXT[run.notice][1] });
      }
    }
  }

  if (prefs.calendar.enabled) {
    const lead = prefs.calendar.leadMinutes;
    for (const ev of events) {
      const day = parseDay(ev.date);
      const t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(ev.time || "");
      if (!day || !t) continue; // all-day events have no start time to remind about
      const start = new Date(day.y, day.mo, day.d, +t[1], +t[2]).getTime();
      if (nowMs >= start - lead * 60000 && nowMs <= start + 60000) {
        out.push({
          id: `event:${ev.id}:${ev.date}:${ev.time}:${lead}`,
          title: ev.title,
          body: nowMs >= start ? "Starting now" : `Starts at ${ev.time}`,
        });
      }
    }
  }

  if (prefs.tasks.enabled) {
    const [h, m] = prefs.tasks.time.split(":").map(Number);
    for (const task of tasks) {
      const day = task.done ? null : parseDay(task.deadline);
      if (!day) continue;
      const from = new Date(day.y, day.mo, day.d - prefs.tasks.leadDays, h, m).getTime();
      const until = new Date(day.y, day.mo, day.d + 1).getTime(); // stop once the due day is over
      if (nowMs >= from && nowMs < until) {
        out.push({
          id: `task:${task.id}:${task.deadline}:${prefs.tasks.leadDays}`,
          title: task.title,
          body: prefs.tasks.leadDays === 1 ? "Task due tomorrow" : "Task due today",
        });
      }
    }
  }

  return out;
}
