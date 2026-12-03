import { useCallback, useEffect, useMemo, useState } from "react";
import { storageService, STORAGE_KEYS } from "../services/storage/storageService";
import { useLocalStorage } from "./useLocalStorage";
import { DEFAULT_SETTINGS, FONT_ZOOM, sanitizeAppearance } from "../services/preferences";

export function useSettings() {
  const [stored, setStored] = useState(() =>
    sanitizeAppearance(storageService.read(STORAGE_KEYS.settings, null))
  );

  useEffect(() => {
    storageService.write(STORAGE_KEYS.settings, stored);
  }, [stored]);

  const update = useCallback(
    (patch) => setStored((prev) => sanitizeAppearance({ ...prev, ...patch })),
    []
  );
  const reset = useCallback(() => setStored(DEFAULT_SETTINGS), []);

  useEffect(() => {
    const root = document.documentElement;
    // The default accent keeps each theme's own tuned color; a custom accent is
    // applied per theme through CSS (see styles/base.css).
    root.dataset.accent = stored.accent === DEFAULT_SETTINGS.accent ? "default" : "custom";
    root.style.setProperty("--accent-custom", stored.accent);
    root.dataset.density = stored.density;
    root.style.setProperty("--ui-zoom", String(FONT_ZOOM[stored.fontSize]));
  }, [stored]);

  return useMemo(() => ({ settings: stored, update, reset }), [stored, update, reset]);
}

// Theme preference: "light" | "dark" | "system".
// Existing "light"/"dark" values in cc-theme stay valid.
export function useTheme() {
  const [preference, setPreference] = useLocalStorage(STORAGE_KEYS.theme, "light");
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const valid = ["light", "dark", "system"].includes(preference) ? preference : "light";
  const resolved = valid === "system" ? (systemDark ? "dark" : "light") : valid;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  return { preference: valid, resolved, setPreference };
}
