import { useCallback, useEffect, useMemo, useState } from "react";
import { storageService, STORAGE_KEYS } from "../services/storage/storageService";
import { useLocalStorage } from "./useLocalStorage";

// All accents keep at least ~4.5:1 contrast with white button text in the light theme.
export const ACCENTS = [
  { id: "#5969e8", name: "Indigo", value: "#5969e8" },
  { id: "#0f7f76", name: "Teal", value: "#0f7f76" },
  { id: "#c23468", name: "Rose", value: "#c23468" },
  { id: "#a86a0a", name: "Amber", value: "#a86a0a" },
  { id: "#8a4fe0", name: "Violet", value: "#8a4fe0" },
];

export const DEFAULT_SETTINGS = {
  accent: ACCENTS[0].value,
  density: "comfortable", // comfortable | compact
  fontSize: "medium", // small | medium | large
};

const FONT_ZOOM = { small: 0.94, medium: 1, large: 1.1 };

// Merge so keys added in later versions get defaults and invalid values are dropped.
function sanitize(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === "object" ? raw : {}) };
  if (typeof s.accent !== "string" || !/^#[0-9a-f]{6}$/i.test(s.accent)) {
    s.accent = DEFAULT_SETTINGS.accent;
  }
  if (!["comfortable", "compact"].includes(s.density)) s.density = DEFAULT_SETTINGS.density;
  if (typeof s.fontSize !== "string" || !Object.hasOwn(FONT_ZOOM, s.fontSize)) {
    s.fontSize = DEFAULT_SETTINGS.fontSize;
  }
  return s;
}

export function useSettings() {
  const [stored, setStored] = useState(() =>
    sanitize(storageService.read(STORAGE_KEYS.settings, null))
  );

  useEffect(() => {
    storageService.write(STORAGE_KEYS.settings, stored);
  }, [stored]);

  const update = useCallback(
    (patch) => setStored((prev) => sanitize({ ...prev, ...patch })),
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
