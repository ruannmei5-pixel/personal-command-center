import "./styles/settings-polish.css";
import MotionSettings from "./features/motion/MotionSettings.jsx"; // CCFS_MOTION_V2
import { useEffect, useState } from "react";
import LabAppearance from "./features/engineering/topology/LabAppearance.jsx"; // CCFS_PHASE_8_2_2A_APPEARANCE
import SyncCenterPage from "./features/sync/SyncCenterPage.jsx";

import {
  User,
  Palette,
  SlidersHorizontal,
  Timer,
  Database,
  Keyboard,
  Info,
  Download,
  Upload,
  Trash2,
  Cloud,
  RotateCcw,
} from "lucide-react";

import {
  ACCENTS,
  START_PAGES,
  SHORTCUT_PAGES,
  STORAGE_KEYS,
} from "./settingsConfig.js";

/* ============================================================
   SMALL UI PIECES
   ============================================================ */

function Section({ icon: Icon, title, description, danger, children }) {
  return (
    <section className={`panel settings-section ${danger ? "danger-zone" : ""}`}>
      <div className="panel-heading">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>

        <span className="section-icon">
          <Icon size={19} />
        </span>
      </div>

      {children}
    </section>
  );
}

function Row({ title, description, children }) {
  return (
    <div className="setting-row">
      <div className="setting-info">
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </div>

      <div className="setting-control">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? "on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-knob" />
    </button>
  );
}

function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? "active" : ""}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function clampMinutes(value) {
  return Math.min(180, Math.max(1, Number(value) || 1));
}

/* ============================================================
   PAGE
   ============================================================ */

function SettingsPage({
  prefs,
  updateSetting,
  themeMode,
  onThemeChange,
  onResetSettings,
  tasks,
  notes,
  events,
  setTasks,
  setNotes,
  setEvents,
}) {
  const [notice, setNotice] = useState(null);
  const tabFromHash = () => {
    const value = new URLSearchParams(window.location.hash.split("?")[1] || "").get("tab");
    return ["general", "workspace", "data", "account"].includes(value) ? value : "general";
  };
  const [activeTab, setActiveTab] = useState(tabFromHash);
  useEffect(() => {
    const onHashChange = () => setActiveTab(tabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  function chooseTab(tab) {
    setActiveTab(tab);
    window.location.hash = `#/settings?tab=${tab}`;
  }


  const doneTasks = tasks.filter((task) => task.done).length;

  const storageBytes = STORAGE_KEYS.reduce(
    (sum, key) => sum + (localStorage.getItem(key) || "").length,
    0
  );

  /* ---------- Backup ---------- */

  function exportBackup() {
    const backup = {
      app: "command-center",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {},
    };

    STORAGE_KEYS.forEach((key) => {
      const raw = localStorage.getItem(key);

      if (raw === null) return;

      try {
        backup.data[key] = JSON.parse(raw);
      } catch {
        backup.data[key] = raw;
      }
    });

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `command-center-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    link.click();

    URL.revokeObjectURL(url);

    setNotice({ type: "ok", text: "Backup berhasil diunduh." });
  }

  function importBackup(event) {
    const file = event.target.files[0];

    event.target.value = "";

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);

        if (
          parsed.app !== "command-center" ||
          typeof parsed.data !== "object" ||
          parsed.data === null
        ) {
          throw new Error("invalid");
        }

        ["cc-tasks", "cc-notes", "cc-events"].forEach((key) => {
          if (key in parsed.data && !Array.isArray(parsed.data[key])) {
            throw new Error("invalid");
          }
        });

        if (
          !window.confirm(
            "Import akan MENGGANTI data yang ada sekarang. Lanjutkan?"
          )
        ) {
          return;
        }

        STORAGE_KEYS.forEach((key) => {
          if (key in parsed.data) {
            localStorage.setItem(key, JSON.stringify(parsed.data[key]));
          }
        });

        window.location.reload();
      } catch {
        setNotice({
          type: "error",
          text: "File backup tidak valid atau rusak.",
        });
      }
    };

    reader.readAsText(file);
  }

  /* ---------- Delete / reset ---------- */

  function clearData(label, setter) {
    if (!window.confirm(`Hapus SEMUA ${label}? Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }

    setter([]);
    setNotice({ type: "ok", text: `Semua ${label} dihapus.` });
  }

  function resetSettings() {
    if (!window.confirm("Kembalikan semua pengaturan ke default?")) return;

    onResetSettings();
    setNotice({ type: "ok", text: "Pengaturan dikembalikan ke default." });
  }

  function resetEverything() {
    if (
      !window.confirm(
        "Hapus SEMUA data (tugas, catatan, event, dan pengaturan)? Tindakan ini tidak bisa dibatalkan."
      )
    ) {
      return;
    }

    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    window.location.reload();
  }

  return (
    <main className="page-content settings-page">
      <div className="page-title">
        <div>
          <span className="eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Customize your personal workspace.</p>
        </div>
      </div>

      <nav className="ccfs-settings-tabs" aria-label="Settings categories">
        {[
          ["general", "General", User],
          ["workspace", "Workspace", SlidersHorizontal],
          ["data", "Data & Backup", Database],
          ["account", "Account & Sync", Cloud],
        ].map(([id, label, Icon]) => (
          <button key={id} type="button" className={`ccfs-settings-tab ${activeTab === id ? "is-active" : ""}`}
            aria-current={activeTab === id ? "page" : undefined} onClick={() => chooseTab(id)}>
            <Icon size={16} /><span>{label}</span>
          </button>
        ))}
      </nav>
      {activeTab === "general" && <>
      {/* PROFILE */}
      <Section
        icon={User}
        title="Profile & Greeting"
        description="Atur nama, bahasa sapaan, dan format waktu."
      >
        <Row title="Display name" description="Dipakai di sapaan Dashboard dan sidebar.">
          <input
            className="setting-input"
            value={prefs.displayName}
            maxLength={24}
            placeholder="Nama kamu"
            onChange={(e) => updateSetting("displayName", e.target.value)}
          />
        </Row>

        <Row title="Greeting language" description="Bahasa sapaan, tanggal, dan jam.">
          <Segmented
            value={prefs.greetingLang}
            onChange={(value) => updateSetting("greetingLang", value)}
            options={[
              { value: "en", label: "English" },
              { value: "id", label: "Indonesia" },
            ]}
          />
        </Row>

        <Row title="Time format">
          <Segmented
            value={prefs.hour12}
            onChange={(value) => updateSetting("hour12", value)}
            options={[
              { value: false, label: "24 jam" },
              { value: true, label: "12 jam" },
            ]}
          />
        </Row>

        <Row title="Show seconds" description="Tampilkan detik pada jam Dashboard.">
          <Toggle
            checked={prefs.showSeconds}
            onChange={(value) => updateSetting("showSeconds", value)}
            label="Show seconds"
          />
        </Row>
      </Section>

      {/* APPEARANCE */}
      <Section
        icon={Palette}
        title="Appearance"
        description="Tema, warna aksen, dan ukuran tampilan."
      >
        <Row title="Theme" description="System mengikuti pengaturan perangkat.">
          <Segmented
            value={themeMode}
            onChange={onThemeChange}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
        </Row>

        <Row title="Accent color" description="Warna tombol, ikon aktif, dan highlight.">
          <div className="swatches">
            {ACCENTS.map((accent) => (
              <button
                key={accent.id}
                type="button"
                title={accent.name}
                aria-label={accent.name}
                className={`swatch ${prefs.accent === accent.id ? "active" : ""}`}
                style={{ background: accent.color || accent.preview }}
                onClick={() => updateSetting("accent", accent.id)}
              />
            ))}
          </div>
        </Row>

        <Row title="Interface size" description="Perbesar atau perkecil seluruh tampilan.">
          <Segmented
            value={prefs.zoom}
            onChange={(value) => updateSetting("zoom", value)}
            options={[
              { value: 90, label: "90%" },
              { value: 100, label: "100%" },
              { value: 110, label: "110%" },
              { value: 120, label: "120%" },
            ]}
          />
        </Row>

        {/* CCFS_UX_EXPERIENCE_610 — animation settings, always respect OS reduced-motion. */}
        <Row title="Animation style" description="Pilih efek perpindahan halaman. Reduce motion tetap lebih diutamakan.">
          <Segmented
            value={prefs.motionPreset || "smooth"}
            onChange={(value) => updateSetting("motionPreset", value)}
            options={[
              { value: "off", label: "Off" },
              { value: "normal", label: "Normal" },
              { value: "smooth", label: "Smooth" },
              { value: "modern", label: "Modern" },
            ]}
          />
        </Row>
        <MotionSettings prefs={prefs} updateSetting={updateSetting}/>
        <Row title="Reduce motion" description="Matikan animasi dan transisi.">
          <Toggle
            checked={prefs.reduceMotion}
            onChange={(value) => updateSetting("reduceMotion", value)}
            label="Reduce motion"
          />
        </Row>
      </Section>

      </>}
      {activeTab === "workspace" && <>
      <LabAppearance/>
      {/* WORKSPACE */}
      <Section
        icon={SlidersHorizontal}
        title="Workspace"
        description="Atur perilaku halaman dan fitur."
      >
        {/* CCFS_PHASE_6_3_NAVIGATION: preference-only controls; favorites managed with stars in sidebar. */}
        <Row title="Compact sidebar" description="Perkecil jarak antarhalaman tanpa menyembunyikan nama fitur.">
          <Toggle checked={prefs.sidebarCompact === true} onChange={v=>updateSetting('sidebarCompact',v)} label="Compact sidebar" />
        </Row>
        <Row title="Favorite pages" description="Tampilkan halaman berbintang di atas navigasi. Kelola favorit dengan ikon bintang di sidebar.">
          <Toggle checked={prefs.sidebarShowFavorites !== false} onChange={v=>updateSetting('sidebarShowFavorites',v)} label="Show favorite pages" />
        </Row>
        <Row title="Recently visited" description="Tampilkan maksimal lima halaman terakhir dalam sesi tab ini. Tidak disinkronkan ke akun.">
          <Toggle checked={prefs.sidebarShowRecent !== false} onChange={v=>updateSetting('sidebarShowRecent',v)} label="Show recently visited" />
        </Row>
        <Row title="Reset favorites" description="Menghapus hanya daftar favorit, tidak mengubah data workspace.">
          <button className="secondary-button" type="button" onClick={()=>updateSetting('sidebarFavorites',[])}>Kosongkan favorit</button>
        </Row>
        <Row title="Start page" description="Halaman yang dibuka pertama kali.">
          <select
            className="setting-input"
            value={prefs.startPage}
            onChange={(e) => updateSetting("startPage", e.target.value)}
          >
            {START_PAGES.map((page) => (
              <option key={page}>{page}</option>
            ))}
          </select>
        </Row>

        <Row title="Week starts on" description="Awal minggu di Calendar.">
          <Segmented
            value={prefs.weekStart}
            onChange={(value) => updateSetting("weekStart", value)}
            options={[
              { value: 1, label: "Senin" },
              { value: 0, label: "Minggu" },
            ]}
          />
        </Row>

        <Row title="Default task priority" description="Prioritas awal untuk tugas baru.">
          <Segmented
            value={prefs.defaultPriority}
            onChange={(value) => updateSetting("defaultPriority", value)}
            options={[
              { value: "Low", label: "Low" },
              { value: "Medium", label: "Medium" },
              { value: "High", label: "High" },
            ]}
          />
        </Row>

        <Row title="Confirm before deleting" description="Tanya dulu sebelum menghapus tugas, catatan, atau event.">
          <Toggle
            checked={prefs.confirmDelete}
            onChange={(value) => updateSetting("confirmDelete", value)}
            label="Confirm before deleting"
          />
        </Row>

        <Row title="Keyboard shortcuts" description="Pindah halaman dengan Alt + angka.">
          <Toggle
            checked={prefs.shortcuts}
            onChange={(value) => updateSetting("shortcuts", value)}
            label="Keyboard shortcuts"
          />
        </Row>
      </Section>

      <section className="panel settings-section"><h3>Dashboard widgets</h3><p>Widget visibility, order and configuration are managed on the Overview page via Customize widgets.</p></section>

      {/* QUICK TOOLS */}
      <Section
        icon={Timer}
        title="Quick Tools"
        description="Durasi Pomodoro dalam menit (1 sampai 180)."
      >
        <Row title="Focus">
          <input
            className="setting-input number-input"
            type="number"
            min="1"
            max="180"
            value={prefs.pomodoroFocus}
            onChange={(e) =>
              updateSetting("pomodoroFocus", clampMinutes(e.target.value))
            }
          />
        </Row>

        <Row title="Short break">
          <input
            className="setting-input number-input"
            type="number"
            min="1"
            max="180"
            value={prefs.pomodoroShort}
            onChange={(e) =>
              updateSetting("pomodoroShort", clampMinutes(e.target.value))
            }
          />
        </Row>

        <Row title="Long break">
          <input
            className="setting-input number-input"
            type="number"
            min="1"
            max="180"
            value={prefs.pomodoroLong}
            onChange={(e) =>
              updateSetting("pomodoroLong", clampMinutes(e.target.value))
            }
          />
        </Row>
      </Section>

      </>}
      {activeTab === "data" && <>
      {/* DATA */}
      <Section
        icon={Database}
        title="Data & Backup"
        description="Semua data disimpan lokal di browser ini."
      >
        <div className="data-stats">
          <div>
            <strong>{tasks.length}</strong>
            <span>Tasks ({doneTasks} done)</span>
          </div>
          <div>
            <strong>{notes.length}</strong>
            <span>Notes</span>
          </div>
          <div>
            <strong>{events.length}</strong>
            <span>Events</span>
          </div>
          <div>
            <strong>{(storageBytes / 1024).toFixed(1)} KB</strong>
            <span>Storage used</span>
          </div>
        </div>

        <div className="settings-actions">
          <button type="button" className="primary-button" onClick={exportBackup}>
            <Download size={16} />
            Export backup
          </button>

          <label className="secondary-button file-button">
            <Upload size={16} />
            Import backup
            <input type="file" accept="application/json,.json" onChange={importBackup} />
          </label>
        </div>

        {notice && (
          <p className={`settings-notice ${notice.type}`}>{notice.text}</p>
        )}
      </Section>

      {/* SHORTCUTS */}
      <Section
        icon={Keyboard}
        title="Keyboard Shortcuts"
        description={
          prefs.shortcuts
            ? "Tekan Alt + angka untuk berpindah halaman."
            : "Shortcut sedang dimatikan."
        }
      >
        <div className="shortcut-list">
          {SHORTCUT_PAGES.map((page, index) => (
            <div className="shortcut-item" key={page}>
              <span>{page}</span>
              <span>
                <kbd>Alt</kbd> <kbd>{index + 1}</kbd>
              </span>
            </div>
          ))}
        </div>
      </Section>

      {/* DANGER */}
      <Section
        icon={Trash2}
        danger
        title="Danger Zone"
        description="Tindakan di bawah ini tidak bisa dibatalkan."
      >
        <div className="settings-actions">
          <button type="button" className="secondary-button" onClick={() => clearData("tugas", setTasks)}>
            Delete all tasks
          </button>

          <button type="button" className="secondary-button" onClick={() => clearData("catatan", setNotes)}>
            Delete all notes
          </button>

          <button type="button" className="secondary-button" onClick={() => clearData("event", setEvents)}>
            Delete all events
          </button>

          <button type="button" className="secondary-button" onClick={resetSettings}>
            <RotateCcw size={15} />
            Reset settings
          </button>

          <button type="button" className="danger-button" onClick={resetEverything}>
            <Trash2 size={15} />
            Reset everything
          </button>
        </div>
      </Section>

      {/* ABOUT */}
      <Section
        icon={Info}
        title="About"
        description="Informasi aplikasi."
      >
        <div className="about-list">
          <div>
            <span>App</span>
            <strong>Command Center For Yours Self</strong>
          </div>
          <div>
            <span>Version</span>
            <strong>Phase 5 · Productivity System</strong>
          </div>
          <div>
            <span>Built with</span>
            <strong>React + Vite</strong>
          </div>
          <div>
            <span>Storage</span>
            <strong>localStorage (offline, private)</strong>
          </div>
        </div>
      </Section>

      </>}
      {activeTab === "account" && <SyncCenterPage />}
      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Settings · Local Storage</span>
      </footer>
    </main>
  );
}

export default SettingsPage;
