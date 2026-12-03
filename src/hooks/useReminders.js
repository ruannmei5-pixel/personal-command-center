import { useEffect } from "react";
import { storageService, STORAGE_KEYS } from "../services/storage/storageService";
import { dueReminders } from "../services/reminders";
import { loadNotified, markNotified, playBeep, showNotification } from "../services/notifications";
import { sanitizeTimer, checkCompletion } from "../features/quick-tools/tools/focusTimerModel";

// Checks every few seconds while the app is open. There is no background worker,
// so nothing fires when the tab or browser is closed.
export function useReminders({ tasks, events, prefs, permission }) {
  useEffect(() => {
    const anyOn = prefs.tasks.enabled || prefs.calendar.enabled || prefs.timer.enabled;
    if (permission !== "granted" || !anyOn) return undefined;

    function check() {
      const nowMs = Date.now();
      let timer = null;

      if (prefs.timer.enabled) {
        const before = sanitizeTimer(storageService.read(STORAGE_KEYS.timer, null));
        timer = checkCompletion(before, nowMs);
        if (timer !== before) storageService.write(STORAGE_KEYS.timer, timer);
      }

      const seen = loadNotified();
      for (const r of dueReminders({ nowMs, tasks, events, prefs, timer })) {
        if (Object.hasOwn(seen, r.id)) continue;
        if (showNotification(r.title, r.body, r.id)) {
          markNotified(r.id);
          if (prefs.sound) playBeep();
        }
      }
    }

    check();
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, [tasks, events, prefs, permission]);
}
