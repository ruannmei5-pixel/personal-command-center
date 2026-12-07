// Key localStorage yang dipakai aplikasi (dipakai untuk backup & reset)
export const SETTINGS_KEY = "cc-settings";

export const STORAGE_KEYS = [
  "cc-tasks",
  "cc-notes",
  "cc-events",
  "cc-widgets",
  "cc-settings",
  "cc-theme",
];

// Nilai default semua pengaturan
export const DEFAULT_SETTINGS = {
  // Profile
  displayName: "",
  greetingLang: "en", // "en" | "id"
  hour12: false,
  showSeconds: true,

  // Appearance
  followSystem: false,
  accent: "default",
  zoom: 100,
  reduceMotion: false,
  motionPreset: "smooth", // CCFS_UX_EXPERIENCE_610
  sidebarFavorites: [], // CCFS_PHASE_6_3_NAVIGATION
  sidebarCompact: false,
  sidebarShowFavorites: true,
  sidebarShowRecent: true,

  // Workspace
  startPage: "Overview",
  weekStart: 1, // 1 = Senin, 0 = Minggu
  defaultPriority: "Medium",
  confirmDelete: true,
  showStats: true,
  showQuickAccess: true,
  shortcuts: true,

  // Quick Tools
  pomodoroFocus: 25,
  pomodoroShort: 5,
  pomodoroLong: 15,
};

// Pilihan warna aksen (default = warna bawaan tema)
export const ACCENTS = [
  { id: "default", name: "Indigo (default)", color: null, preview: "#5969e8" },
  { id: "blue", name: "Blue", color: "#2f80ed" },
  { id: "teal", name: "Teal", color: "#0d9488" },
  { id: "green", name: "Green", color: "#16a34a" },
  { id: "orange", name: "Orange", color: "#ea580c" },
  { id: "rose", name: "Rose", color: "#e11d48" },
  { id: "violet", name: "Violet", color: "#7c3aed" },
  { id: "slate", name: "Slate", color: "#475569" },
];

export const START_PAGES = [
  "Overview",
  "Tasks",
  "Notes",
  "Calendar",
  "Quick Tools",
];

// Urutan halaman untuk shortcut Alt + 1..7
export const SHORTCUT_PAGES = [
  "Overview",
  "Tasks",
  "Notes",
  "Calendar",
  "AI Assistant",
  "Quick Tools",
  "Settings",
];

// Konfirmasi hapus yang bisa dimatikan lewat Settings
export function confirmDelete(message) {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));

    if (saved && saved.confirmDelete === false) return true;
  } catch {
    // data rusak: pakai konfirmasi biasa
  }

  return window.confirm(message);
}
