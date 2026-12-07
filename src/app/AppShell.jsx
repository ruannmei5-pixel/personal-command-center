import SecurityPosturePage from "../features/engineering/security/SecurityPosturePage.jsx";
import "../styles/grouped-navigation.css";
import "../styles/maintenance-364.css";
import "../styles/motion-experience.css"; // CCFS_UX_EXPERIENCE_610
import "../styles/motion-v2.css"; // CCFS_MOTION_V2
import "../styles/motion-v31.css"; // CCFS_MOTION_V31
import "../styles/motion-v32.css"; // CCFS_MOTION_V32
import "../styles/motion-v33.css"; // CCFS_MOTION_V33
import "../styles/motion-v34.css"; // CCFS_MOTION_V34
import "../styles/motion-v35.css"; // CCFS_MOTION_V35
import {applyStudio} from "../features/motion/motionStudio.mjs";
import {installCinematicVisibility} from "../features/dashboard/cinematicModel.mjs";
import {installInteractiveMotion} from "../features/motion/interactiveMotion.mjs";
import {effectiveMotion,motionPage,normalizeMode} from "../features/motion/motionModel.mjs";
import ConfigurationLibraryPage from "../features/engineering/config-library/ConfigurationLibraryPage.jsx";
import TopologyPage from "../features/engineering/topology/TopologyPage.jsx";
import NetworkToolkitPage from "../features/engineering/NetworkToolkitPage.jsx";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import AccountModal from "../features/auth/AccountModal.jsx";

import Sidebar from "../components/layout/Sidebar.jsx";
import Header from "../components/layout/Header.jsx";
import Banner from "../components/feedback/Banner.jsx";
import ErrorBoundary from "../components/feedback/ErrorBoundary.jsx";
import ErrorState from "../components/feedback/ErrorState.jsx";
import LoadingState from "../components/feedback/LoadingState.jsx";

import DashboardPage from "../features/dashboard/DashboardPage.jsx";
import TasksPage from "../features/tasks/TasksPage.jsx";
import NotesPage from "../features/notes/NotesPage.jsx";
import ComingSoon from "../features/placeholder/ComingSoon.jsx";
import ActivityTracker from "../features/activity-center/ActivityTracker.jsx";
import ActivityPage from "../features/activity-center/ActivityPage.jsx";
import CommandPalette from "../features/command-palette/CommandPalette.jsx";

import { NAV_ITEMS } from "./navigation.js";
import {normalizeFavorites,toggleFavorite,recordRecent,readRecents,saveRecents} from "../features/navigation/navigationPrefs.mjs"; // CCFS_PHASE_6_3_NAVIGATION
import { routeForShortcut } from "./routes.js";
import { ACCENTS, DEFAULT_SETTINGS } from "../settingsConfig.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { useHashRoute } from "../hooks/useHashRoute.js";
import { useWorkspaceData } from "../hooks/useWorkspaceData.js";
import { useDataLayer } from "../hooks/useDataLayer.js";
import { storageService } from "../services/storage/storageService.js";

// Larger pages are loaded on demand.
const NetworkMonitorPage = lazy(() => import("../features/engineering/monitor/NetworkMonitorPage.jsx"));
const CalendarPage = lazy(() => import("../features/calendar/CalendarPage.jsx"));
const DeveloperToolsPage = lazy(() => import("../features/engineering/devtools/DeveloperToolsPage.jsx"));
const QuickToolsPage = lazy(() => import("../QuickTools.jsx"));
const AutomationCenterPage = lazy(() => import("../features/automation/AutomationCenterPage.jsx")); // ccfs-lazy-automation-v6
const AnalyticsPage = lazy(() => import("../features/analytics/AnalyticsPage.jsx"));
const SettingsPage = lazy(() => import("../Settings.jsx"));
const AIAssistantPage = lazy(() => import("../features/ai/AIAssistantUnifiedPage.jsx"));

// Messages about the storage layer (startup migration, fallbacks, unsaved changes).
function StorageBanners({ startup, backendFallback, data, persistentStorage }) {
  const migration = startup?.migration;
  return (
    <>
      {migration?.status === "failed" && (
        <Banner tone="error">
          Migrasi penyimpanan gagal ({migration.error}). Data lama tetap dipakai tanpa perubahan
          {migration.rolledBack ? " dan sudah dikembalikan ke kondisi semula" : ""}.
        </Banner>
      )}
      {migration?.status === "newer-version" && (
        <Banner tone="warning">
          Data ini dibuat oleh versi aplikasi yang lebih baru. Hindari mengubah data agar tidak ada yang rusak.
        </Banner>
      )}
      {backendFallback && (
        <Banner tone="warning">
          Penyimpanan IndexedDB tidak bisa dipakai, jadi aplikasi memakai LocalStorage (
          {backendFallback}).
        </Banner>
      )}
      {!persistentStorage && (
        <Banner tone="warning">
          Penyimpanan browser tidak tersedia atau diblokir. Data hanya bertahan selama tab ini terbuka, jadi ekspor
          backup bila perlu.
        </Banner>
      )}
      {persistentStorage && (!data.persisted || data.saveError) && (
        <Banner tone="error">
          Perubahan terakhir tidak bisa disimpan permanen (penyimpanan penuh atau diblokir). Ekspor backup sekarang.
        </Banner>
      )}
    </>
  );
}

export default function AppShell({ startup }) {
  useEffect(() => installInteractiveMotion(), []); // CCFS_MOTION_V31
  useEffect(() => installCinematicVisibility(), []); // CCFS_MOTION_V32
  const [theme, setTheme] = useLocalStorage("cc-theme", "light");
  const [settings, setSettings] = useLocalStorage("cc-settings", DEFAULT_SETTINGS);
  const prefs = { ...DEFAULT_SETTINGS, ...settings };
  useEffect(() => applyStudio(prefs.motionStudio), [prefs.motionStudio]); // CCFS_MOTION_V35

  const { backend, fallbackReason } = useDataLayer();
  const data = useWorkspaceData();
  const { route, navigate } = useHashRoute(prefs.startPage);
  const [persistentStorage] = useState(() => storageService.isPersistent());
  const navIds=NAV_ITEMS.map(item=>item.id);
  const navStorage=()=>{try{return window.sessionStorage;}catch{return null;}};
  const [recentPages,setRecentPages]=useState(()=>readRecents(navStorage(),navIds));
  useEffect(()=>{
    const current=readRecents(navStorage(),navIds);
    const next=recordRecent(current,route.id,navIds);
    saveRecents(navStorage(),next,navIds);
    setRecentPages(next);
  },[route.id]);


  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState("login");
  const closeAccountModal = useCallback(() => setAccountModalOpen(false), []);
  useEffect(() => {
    const openAccount = (event) => {
      setAccountModalMode(event.detail?.mode === "register" ? "register" : "login");
      setAccountModalOpen(true);
    };
    window.addEventListener("ccfs:open-account", openAccount);
    return () => window.removeEventListener("ccfs:open-account", openAccount);
  }, []);

  const effectiveTheme = prefs.followSystem ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
  }, [effectiveTheme]);

  // Follow the system theme
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (event) => setSystemDark(event.matches);
    query.addEventListener("change", handler);
    return () => query.removeEventListener("change", handler);
  }, []);

  // Accent colour
  useEffect(() => {
    const root = document.documentElement;
    const accent = ACCENTS.find((item) => item.id === prefs.accent);
    if (accent && accent.color) {
      root.style.setProperty("--accent", accent.color);
      root.style.setProperty("--accent-soft", `color-mix(in srgb, ${accent.color} 15%, var(--surface))`);
    } else {
      root.style.removeProperty("--accent");
      root.style.removeProperty("--accent-soft");
    }
  }, [prefs.accent]);

  // Display size
  useEffect(() => {
    document.body.style.zoom = prefs.zoom / 100;
  }, [prefs.zoom]);

  // Reduce motion
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", prefs.reduceMotion);
  }, [prefs.reduceMotion]);

  useEffect(() => {
    const root = document.documentElement;
    const reduced = prefs.reduceMotion === true;
    const globalMode = reduced ? "off" : normalizeMode(prefs.motionPreset);
    root.dataset.ccfsMotionGlobal = globalMode;
    root.dataset.ccfsMotion = effectiveMotion(prefs,route.id);
    root.dataset.ccfsMotionCommand = effectiveMotion(prefs,"Command Palette");
    return () => { delete root.dataset.ccfsMotionGlobal; delete root.dataset.ccfsMotionCommand; };
  }, [prefs.motionPreset, prefs.reduceMotion, prefs.motionOverrides, route.id]);

  // Keyboard shortcuts: Alt + 1..7
  useEffect(() => {
    if (!prefs.shortcuts) return undefined;

    function onKeyDown(event) {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const target = routeForShortcut(Number(match[1]));
      if (!target) return;
      event.preventDefault();
      navigate(target.id);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prefs.shortcuts, navigate]);

  function updateSetting(key, value) {
    setSettings((previous) => ({ ...DEFAULT_SETTINGS, ...previous, [key]: value }));
  }

  function changeThemeMode(mode) {
    if (mode === "system") {
      updateSetting("followSystem", true);
    } else {
      setTheme(mode);
      updateSetting("followSystem", false);
    }
  }

  function resetSettings() {
    setSettings(DEFAULT_SETTINGS);
    setTheme("light");
  }

  function toggleTheme() {
    setTheme(effectiveTheme === "light" ? "dark" : "light");
    if (prefs.followSystem) updateSetting("followSystem", false);
  }

  const tasks = data.tasks.items;
  const notes = data.notes.items;
  const events = data.events.items;
  const setTasks = data.tasks.setItems;
  const setNotes = data.notes.setItems;
  const setEvents = data.events.setItems;

  function renderPage() {
    switch (route.id) {
      case "Overview":
        return <DashboardPage tasks={tasks} setTasks={setTasks} events={events} setActive={navigate} settings={prefs} widgets={data.widgets.items} setWidgets={data.widgets.setItems} />;
      case "Tasks":
        return <TasksPage tasks={tasks} setTasks={setTasks} defaultPriority={prefs.defaultPriority} />;
      case "Analytics":
        return <AnalyticsPage tasks={tasks} events={events} dataStatus={data.status} />;
      case "Notes":
        return <NotesPage notes={notes} setNotes={setNotes} />;
      case "Activity":
        return <ActivityPage activity={data.activity.items} setActivity={data.activity.setItems} navigate={navigate} />;
      case "Calendar":
        return <CalendarPage events={events} setEvents={setEvents} tasks={tasks} weekStart={prefs.weekStart} />;
      case "Network Toolkit":
        return <NetworkToolkitPage />;
      case "Network Topology":
        return <TopologyPage />;
      case "Configuration Library":
        return <ConfigurationLibraryPage />;
      case "Developer Tools":
        return <DeveloperToolsPage />;
      case "Security Posture":
        return <SecurityPosturePage />;
      case "Network Monitor":
        return <NetworkMonitorPage />;
      case "Quick Tools":
        return <QuickToolsPage settings={prefs} />;
      case "Automation Center":
        return <AutomationCenterPage tasks={tasks} setTasks={setTasks} dataStatus={data.status} />;
      case "AI Assistant":
        return <AIAssistantPage tasks={tasks} setTasks={setTasks} dataReady={data.status === "ready"} />;
      case "Settings":
        return (
          <SettingsPage
            prefs={prefs}
            updateSetting={updateSetting}
            themeMode={prefs.followSystem ? "system" : theme}
            onThemeChange={changeThemeMode}
            onResetSettings={resetSettings}
            tasks={tasks}
            notes={notes}
            events={events}
            setTasks={setTasks}
            setNotes={setNotes}
            setEvents={setEvents}
          />
        );

      default:
        return <ComingSoon page={route.id} />;
    }
  }

  let content;
  if (route.needsData && data.status === "loading") {
    content = <LoadingState label="Memuat data…" />;
  } else if (route.needsData && data.status === "error") {
    content = (
      <ErrorState
        title="Data tidak bisa dibaca"
        message={`${data.error?.message ?? "Penyimpanan tidak merespons."} Data yang tersimpan tidak diubah.`}
        onRetry={data.retry}
      />
    );
  } else {
    content = <Suspense fallback={<LoadingState />}>{renderPage()}</Suspense>;
  }

  return (
    <div className="app-shell">
      <AccountModal
        open={accountModalOpen}
        initialMode={accountModalMode}
        onClose={closeAccountModal}
        onOpenSync={() => {
          setAccountModalOpen(false);
          window.location.hash = "#/settings?tab=account";
        }}
      />
      <ActivityTracker data={data} />
      <CommandPalette navigate={navigate} setTasks={setTasks} setNotes={setNotes} defaultPriority={prefs.defaultPriority} onToggleTheme={toggleTheme} dataReady={data.status === "ready"} />
      {menuOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <Sidebar
        items={NAV_ITEMS}
        motionPrefs={prefs}
        activeId={route.id}
        onNavigate={navigate}
        open={menuOpen}
        setOpen={setMenuOpen}
        profileName={prefs.displayName}
        favorites={normalizeFavorites(prefs.sidebarFavorites,navIds)}
        onToggleFavorite={id=>updateSetting('sidebarFavorites',toggleFavorite(prefs.sidebarFavorites,id,navIds))}
        recentPages={recentPages}
        compact={prefs.sidebarCompact === true}
        showRecent={prefs.sidebarShowRecent !== false}
        showFavorites={prefs.sidebarShowFavorites !== false}
      />

      <div id="ccfs-main" tabIndex={-1} className="main-area">
        <Header
          title={route.id}
          theme={effectiveTheme}
          toggleTheme={toggleTheme}
          setOpen={setMenuOpen}
          onAccountClick={() => { setAccountModalMode("login"); setAccountModalOpen(true); }}
        />

        <StorageBanners
          startup={startup}
          backendFallback={backend === "local" ? fallbackReason : null}
          data={data}
          persistentStorage={persistentStorage}
        />

        <ErrorBoundary resetKey={route.id}><div className="ccfs-page-transition" data-motion-page={motionPage(route.id)} data-motion-mode={effectiveMotion(prefs,route.id)} key={route.id}>{content}</div></ErrorBoundary>
      </div>
    </div>
  );
}
