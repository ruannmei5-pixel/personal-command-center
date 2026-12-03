// Pure timer model. All timing is derived from timestamps (Date.now), never from
// counting ticks, so leaving the page, reloading, or throttled background tabs cannot drift it.

export const MODES = ["pomodoro", "stopwatch", "countdown"];

export const LIMITS = {
  focusMin: [1, 180],
  shortMin: [1, 60],
  longMin: [1, 120],
  longEvery: [2, 10],
  countdownMin: [0, 999],
  countdownSec: [0, 59],
};

const idleRun = (extra = {}) => ({
  status: "idle", // idle | running | paused | done
  startedAt: null, // epoch ms of the last start/resume
  elapsedBefore: 0, // ms accumulated before the last start/resume
  notice: null, // focus-done | break-done | countdown-done
  finishedAt: null, // scheduled end time (epoch ms) of the run that set `notice`
  ...extra,
});

export const DEFAULT_TIMER = {
  mode: "pomodoro",
  config: { focusMin: 25, shortMin: 5, longMin: 15, longEvery: 4, countdownMin: 10, countdownSec: 0 },
  runs: {
    pomodoro: idleRun({ phase: "focus", completedFocus: 0 }),
    stopwatch: idleRun(),
    countdown: idleRun(),
  },
};

export function clampInt(value, [min, max], fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeRun(raw, base) {
  const r = raw && typeof raw === "object" ? raw : {};
  const run = {
    ...base,
    status: ["idle", "running", "paused", "done"].includes(r.status) ? r.status : "idle",
    startedAt: Number.isFinite(r.startedAt) ? r.startedAt : null,
    elapsedBefore: Number.isFinite(r.elapsedBefore) && r.elapsedBefore >= 0 ? r.elapsedBefore : 0,
    notice: typeof r.notice === "string" ? r.notice : null,
    finishedAt: Number.isFinite(r.finishedAt) ? r.finishedAt : null,
  };
  if (run.status === "running" && run.startedAt === null) run.status = "paused";
  if (run.status !== "running") run.startedAt = null;
  if ("phase" in base) {
    run.phase = ["focus", "short", "long"].includes(r.phase) ? r.phase : "focus";
    run.completedFocus = clampInt(r.completedFocus, [0, 9999], 0);
  }
  return run;
}

// Repairs anything read from storage so a damaged value can never crash the tool.
export function sanitizeTimer(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const c = r.config && typeof r.config === "object" ? r.config : {};
  const d = DEFAULT_TIMER.config;
  const runs = r.runs && typeof r.runs === "object" ? r.runs : {};
  return {
    mode: MODES.includes(r.mode) ? r.mode : DEFAULT_TIMER.mode,
    config: {
      focusMin: clampInt(c.focusMin, LIMITS.focusMin, d.focusMin),
      shortMin: clampInt(c.shortMin, LIMITS.shortMin, d.shortMin),
      longMin: clampInt(c.longMin, LIMITS.longMin, d.longMin),
      longEvery: clampInt(c.longEvery, LIMITS.longEvery, d.longEvery),
      countdownMin: clampInt(c.countdownMin, LIMITS.countdownMin, d.countdownMin),
      countdownSec: clampInt(c.countdownSec, LIMITS.countdownSec, d.countdownSec),
    },
    runs: {
      pomodoro: sanitizeRun(runs.pomodoro, DEFAULT_TIMER.runs.pomodoro),
      stopwatch: sanitizeRun(runs.stopwatch, DEFAULT_TIMER.runs.stopwatch),
      countdown: sanitizeRun(runs.countdown, DEFAULT_TIMER.runs.countdown),
    },
  };
}

export function durationMs(state, mode) {
  const { config, runs } = state;
  if (mode === "pomodoro") {
    const { phase } = runs.pomodoro;
    const minutes = phase === "focus" ? config.focusMin : phase === "short" ? config.shortMin : config.longMin;
    return minutes * 60000;
  }
  if (mode === "countdown") return (config.countdownMin * 60 + config.countdownSec) * 1000;
  return null; // stopwatch has no target
}

export function elapsedMs(run, now) {
  if (run.status === "running" && run.startedAt !== null) {
    return run.elapsedBefore + Math.max(0, now - run.startedAt);
  }
  return run.elapsedBefore;
}

const setRun = (s, mode, run) => ({ ...s, runs: { ...s.runs, [mode]: run } });

function nextBreak(s, completedFocus) {
  return completedFocus > 0 && completedFocus % s.config.longEvery === 0 ? "long" : "short";
}

export function startRun(s, mode, now) {
  const r = s.runs[mode];
  if (r.status === "running") return s;
  if (mode !== "stopwatch" && !durationMs(s, mode)) return s;
  const base = r.status === "done" ? { ...r, elapsedBefore: 0 } : r;
  return setRun(s, mode, { ...base, status: "running", startedAt: now, notice: null, finishedAt: null });
}

export function pauseRun(s, mode, now) {
  const r = s.runs[mode];
  if (r.status !== "running") return s;
  return setRun(s, mode, { ...r, status: "paused", startedAt: null, elapsedBefore: elapsedMs(r, now) });
}

export function resetRun(s, mode) {
  return setRun(s, mode, { ...s.runs[mode], status: "idle", startedAt: null, elapsedBefore: 0, notice: null, finishedAt: null });
}

export function resetCycle(s) {
  return setRun(s, "pomodoro", { ...idleRun(), phase: "focus", completedFocus: 0 });
}

export function skipPhase(s) {
  const r = s.runs.pomodoro;
  const phase = r.phase === "focus" ? nextBreak(s, r.completedFocus) : "focus";
  return setRun(s, "pomodoro", { ...r, phase, status: "idle", startedAt: null, elapsedBefore: 0, notice: null, finishedAt: null });
}

export function completeRun(s, mode) {
  const r = s.runs[mode];
  const dur = durationMs(s, mode);
  // Use the scheduled end time, not the moment we noticed, so two code paths agree.
  const finishedAt =
    r.status === "running" && r.startedAt !== null && dur ? r.startedAt + Math.max(0, dur - r.elapsedBefore) : Date.now();
  if (mode === "pomodoro") {
    if (r.phase === "focus") {
      const completedFocus = r.completedFocus + 1;
      return setRun(s, mode, {
        ...r, completedFocus, phase: nextBreak(s, completedFocus),
        status: "idle", startedAt: null, elapsedBefore: 0, notice: "focus-done", finishedAt,
      });
    }
    return setRun(s, mode, { ...r, phase: "focus", status: "idle", startedAt: null, elapsedBefore: 0, notice: "break-done", finishedAt });
  }
  if (mode === "countdown") {
    return setRun(s, mode, { ...r, status: "done", startedAt: null, elapsedBefore: dur, notice: "countdown-done", finishedAt });
  }
  return s;
}

// Completes any running timed mode whose time is up. Returns the same object if nothing changed.
export function checkCompletion(s, now) {
  let next = s;
  for (const mode of ["pomodoro", "countdown"]) {
    const run = next.runs[mode];
    const dur = durationMs(next, mode);
    if (run.status === "running" && dur && elapsedMs(run, now) >= dur) next = completeRun(next, mode);
  }
  return next;
}

export function setConfig(s, patch) {
  return sanitizeTimer({ ...s, config: { ...s.config, ...patch } });
}

export function formatClock(ms, { tenths = false } = {}) {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  const base = h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  return tenths ? `${base}.${Math.floor((Math.max(0, ms) % 1000) / 100)}` : base;
}
