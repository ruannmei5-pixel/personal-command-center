import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, SkipForward } from "lucide-react";
import RadioGroup from "../../../components/common/RadioGroup";
import { useLocalStorage } from "../../../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../../../services/storage/storageService";
import {
  DEFAULT_TIMER, LIMITS, MODES, sanitizeTimer, durationMs, elapsedMs, startRun, pauseRun,
  resetRun, resetCycle, skipPhase, checkCompletion, setConfig, formatClock,
} from "./focusTimerModel";

const MODE_OPTIONS = [
  { id: "pomodoro", label: "Pomodoro" },
  { id: "stopwatch", label: "Stopwatch" },
  { id: "countdown", label: "Countdown" },
];

const PHASE_LABEL = { focus: "Focus", short: "Short break", long: "Long break" };
const NOTICES = {
  "focus-done": "Focus session complete. Time for a break.",
  "break-done": "Break finished. Ready for the next focus session.",
  "countdown-done": "Countdown finished.",
};
const PRESETS = [5, 10, 15, 25, 45, 60];

function NumberField({ label, value, range, onCommit, disabled }) {
  const [draft, setDraft] = useState(null); // null = not editing, show the saved value
  const shown = draft ?? String(value);

  function commit() {
    const n = parseInt(shown, 10);
    setDraft(null);
    if (Number.isNaN(n)) return;
    const clamped = Math.min(range[1], Math.max(range[0], n));
    if (clamped !== value) onCommit(clamped);
  }

  return (
    <label className="num-field">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={range[0]}
        max={range[1]}
        value={shown}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
    </label>
  );
}

export default function FocusTimer() {
  const [stored, setStored] = useLocalStorage(STORAGE_KEYS.timer, DEFAULT_TIMER);
  const timer = sanitizeTimer(stored);
  const setTimer = (updater) => setStored((prev) => updater(sanitizeTimer(prev)));
  const [now, setNow] = useState(() => Date.now());

  const { mode, config, runs } = timer;
  const run = runs[mode];
  const anyRunning = MODES.some((m) => runs[m].status === "running");

  // Finish anything that completed while this page was closed.
  useEffect(() => {
    setStored((prev) => {
      const s = sanitizeTimer(prev);
      const next = checkCompletion(s, Date.now());
      return next === s ? prev : next;
    });
  }, [setStored]);

  // Tick only to repaint; the time itself always comes from timestamps.
  useEffect(() => {
    if (!anyRunning) return undefined;
    const id = setInterval(() => {
      setNow(Date.now());
      setStored((prev) => {
        const s = sanitizeTimer(prev);
        const next = checkCompletion(s, Date.now());
        return next === s ? prev : next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [anyRunning, setStored]);

  const total = durationMs(timer, mode);
  const elapsed = elapsedMs(run, now);
  const remaining = total === null ? null : Math.max(0, total - elapsed);
  const progress = total ? Math.min(1, elapsed / total) : 0;

  const display =
    mode === "stopwatch"
      ? formatClock(elapsed, { tenths: true })
      : formatClock(Math.ceil(remaining / 1000) * 1000);

  const caption =
    mode === "pomodoro" ? PHASE_LABEL[run.phase] : mode === "stopwatch" ? "Elapsed" : run.status === "done" ? "Finished" : "Remaining";

  const R = 96;
  const C = 2 * Math.PI * R;
  const idle = run.status === "idle";
  const canStart = mode === "stopwatch" || total > 0;

  // Handlers read the clock when clicked, never during render.
  function act(fn, ...args) {
    setNow(Date.now());
    setTimer((s) => fn(s, ...args));
  }
  const onStart = () => setTimer((s) => startRun(s, mode, Date.now()));
  const onPause = () => setTimer((s) => pauseRun(s, mode, Date.now()));

  const primary =
    run.status === "running"
      ? { label: "Pause", icon: Pause, onClick: onPause }
      : run.status === "paused"
      ? { label: "Resume", icon: Play, onClick: onStart }
      : { label: run.status === "done" ? "Restart" : "Start", icon: Play, onClick: onStart };
  const PrimaryIcon = primary.icon;

  const sessionsDone = run.phase === "long" ? config.longEvery : (run.completedFocus ?? 0) % config.longEvery;

  return (
    <div className="timer-layout">
      <section className="panel timer-main">
        <RadioGroup
          label="Timer mode"
          className="segmented"
          options={MODE_OPTIONS}
          value={mode}
          onChange={(id) => setTimer((s) => ({ ...s, mode: id }))}
          renderOption={({ option, selected, buttonProps }) => (
            <button key={option.id} {...buttonProps} className={selected ? "on" : ""}>
              {option.label}
            </button>
          )}
        />

        <div className="timer-ring">
          <svg viewBox="0 0 220 220" aria-hidden="true">
            <circle cx="110" cy="110" r={R} className="ring-track" />
            {mode !== "stopwatch" && (
              <circle
                cx="110" cy="110" r={R} className="ring-fill"
                strokeDasharray={C} strokeDashoffset={C * (1 - progress)}
                transform="rotate(-90 110 110)"
              />
            )}
          </svg>
          <div className="ring-center">
            <div className="ring-time" role="timer" aria-label={`${caption} time`}>{display}</div>
            <div className="ring-caption">{caption}</div>
          </div>
        </div>

        {mode === "pomodoro" && (
          <div className="session-dots" aria-label={`${sessionsDone} of ${config.longEvery} focus sessions done`}>
            {Array.from({ length: config.longEvery }, (_, i) => (
              <span key={i} className={i < sessionsDone ? "dot-on" : ""} />
            ))}
            <small>
              {run.phase === "focus" ? `Session ${sessionsDone + 1} of ${config.longEvery}` : `${sessionsDone} of ${config.longEvery} done`}
            </small>
          </div>
        )}

        {run.notice && (
          <p className="timer-notice" role="status">{NOTICES[run.notice]}</p>
        )}

        <div className="timer-controls">
          <button type="button" className="primary-button" onClick={primary.onClick} disabled={!canStart}>
            <PrimaryIcon size={17} />
            {primary.label}
          </button>
          <button type="button" className="secondary-button" onClick={() => act(resetRun, mode)} disabled={idle && elapsed === 0 && !run.notice}>
            <RotateCcw size={16} />
            Reset
          </button>
          {mode === "pomodoro" && (
            <button type="button" className="secondary-button" onClick={() => act(skipPhase)}>
              <SkipForward size={16} />
              Skip phase
            </button>
          )}
        </div>
        {!canStart && <p className="hint">Set a duration above 0 to start.</p>}
      </section>

      <section className="panel timer-settings">
        <div className="panel-heading">
          <div>
            <h3>{mode === "pomodoro" ? "Pomodoro settings" : mode === "countdown" ? "Countdown duration" : "Stopwatch"}</h3>
            <p>
              {mode === "stopwatch"
                ? "Counts up from zero. Nothing to configure."
                : idle || run.status === "done"
                ? "Durations are saved on this device."
                : "Reset the timer to change durations."}
            </p>
          </div>
        </div>

        {mode === "pomodoro" && (
          <>
            <div className="num-grid">
              <NumberField label="Focus (min)" value={config.focusMin} range={LIMITS.focusMin} disabled={!idle} onCommit={(v) => setTimer((s) => setConfig(s, { focusMin: v }))} />
              <NumberField label="Short break (min)" value={config.shortMin} range={LIMITS.shortMin} disabled={!idle} onCommit={(v) => setTimer((s) => setConfig(s, { shortMin: v }))} />
              <NumberField label="Long break (min)" value={config.longMin} range={LIMITS.longMin} disabled={!idle} onCommit={(v) => setTimer((s) => setConfig(s, { longMin: v }))} />
              <NumberField label="Sessions before long break" value={config.longEvery} range={LIMITS.longEvery} disabled={!idle} onCommit={(v) => setTimer((s) => setConfig(s, { longEvery: v }))} />
            </div>
            <div className="form-actions">
              <button type="button" className="secondary-button" onClick={() => act(resetCycle)} disabled={run.status !== "idle" && run.status !== "paused"}>
                Reset cycle
              </button>
            </div>
          </>
        )}

        {mode === "countdown" && (
          <>
            <div className="num-grid">
              <NumberField label="Minutes" value={config.countdownMin} range={LIMITS.countdownMin} disabled={!(idle || run.status === "done")} onCommit={(v) => setTimer((s) => resetRun(setConfig(s, { countdownMin: v }), "countdown"))} />
              <NumberField label="Seconds" value={config.countdownSec} range={LIMITS.countdownSec} disabled={!(idle || run.status === "done")} onCommit={(v) => setTimer((s) => resetRun(setConfig(s, { countdownSec: v }), "countdown"))} />
            </div>
            <div className="preset-row" role="group" aria-label="Quick durations">
              {PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className="secondary-button"
                  disabled={!(idle || run.status === "done")}
                  onClick={() => setTimer((s) => resetRun(setConfig(s, { countdownMin: m, countdownSec: 0 }), "countdown"))}
                >
                  {m} min
                </button>
              ))}
            </div>
          </>
        )}

        <p className="hint">
          The timer keeps counting while you use other pages. If it finishes while you are away, it is marked
          finished when you return; there are no background alerts yet.
        </p>
      </section>
    </div>
  );
}
