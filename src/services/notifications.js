import { STORAGE_KEYS, storageService } from "./storage/storageService";

// "unsupported" | "default" | "granted" | "denied"
export function getPermission() {
  if (typeof window === "undefined" || !("Notification" in window) || !window.isSecureContext) return "unsupported";
  return Notification.permission;
}

// Returns true only if the browser accepted the notification.
export function showNotification(title, body, tag) {
  if (getPermission() !== "granted") return false;
  try {
    new Notification(title, { body, tag });
    return true;
  } catch {
    return false; // e.g. mobile browsers that only allow notifications from a service worker
  }
}

export function playBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
    osc.onended = () => ctx.close();
  } catch {
    /* sound is optional */
  }
}

// Remembers which reminders already fired so each one shows once. Entries expire after 14 days.
const KEEP_MS = 14 * 24 * 60 * 60 * 1000;

export function loadNotified() {
  const raw = storageService.read(STORAGE_KEYS.notified, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export function markNotified(id) {
  const now = Date.now();
  const map = loadNotified();
  map[id] = now;
  const kept = Object.entries(map)
    .filter(([, t]) => typeof t === "number" && now - t < KEEP_MS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 300);
  storageService.write(STORAGE_KEYS.notified, Object.fromEntries(kept));
}
