import { useCallback, useEffect, useMemo, useState } from "react";
import { storageService, STORAGE_KEYS } from "../services/storage/storageService";
import { useLocalStorage } from "./useLocalStorage";

export const ACCENTS = [
  { name: "Indigo", value: "#5969e8" },
  { name: "Teal", value: "#14948a" },
  { name: "Rose", value: "#d9467a" },
  { name: "Amber", value: "#c8861a" },
  { name: "Violet", value: "#8a4fe0" },
];

export const DEFAULT_SETTINGS = {
  accent: ACCENTS[0].value,
  density: "comfortable", // comfortable | compact
  fontSize: "medium",     // small | medium | large
};

const FONT_ZOOM = { small: 0.94, medium: 1, large: 1.1 };

// Merge so keys added in later versions get defaults and bad values are dropped.
function sanitize(raw) {
  const s = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === "object" ? raw : {}) };
  if (!/^#[0-9a-f]{6}$/i.test(s.accent)) s.accent = DEFAULT_SETTINGS.accent;
  if (!["comfortable", "compact"].includes(s.density)) s.density = DEFAULT_SETTINGS.density;
  if (!(s.fontSize in FONT_ZOOM)) s.fontSize = DEFAULT_SETTINGS.fontSize;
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

  // Apply to the document
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent", stored.accent);
    root.style.setProperty(
      "--accent-soft",
      `color-mix(in srgb, ${stored.accent} 14%, var(--surface))`
    );
    root.dataset.density = stored.density;
    root.style.setProperty("--ui-zoom", FONT_ZOOM[stored.fontSize]);
  }, [stored]);

  return useMemo(() => ({ settings: stored, update, reset }), [stored, update, reset]);
}

// theme preference: "light" | "dark" | "system" (existing "light"/"dark" values stay valid)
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