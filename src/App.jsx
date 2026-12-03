import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  CheckSquare,
  NotebookPen,
  CalendarDays,
  Bot,
  Wrench,
  Settings,
  Sun,
  Moon,
  Bell,
  Clock,
  CheckCircle2,
  Circle,
  Menu,
  X,
  Command,
  Plus,
  Trash2,
  Pencil,
  Calendar,
  Search,
  Save,
  Pin,
  PinOff,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import QuickToolsPage from "./QuickTools.jsx";
import SettingsPage from "./Settings.jsx";
import {
  ACCENTS,
  DEFAULT_SETTINGS,
  SHORTCUT_PAGES,
  confirmDelete,
} from "./settingsConfig.js";

// NAVIGATION
const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Tasks", icon: CheckSquare },
  { name: "Notes", icon: NotebookPen },
  { name: "Calendar", icon: CalendarDays },
  { name: "AI Assistant", icon: Bot },
  { name: "Quick Tools", icon: Wrench },
];

// DEFAULT TASKS
const initialTasks = [
  {
    id: "task-1",
    title: "Review daily activities",
    done: true,
    priority: "Low",
    deadline: "",
  },
  {
    id: "task-2",
    title: "Study Network Engineering",
    done: false,
    priority: "High",
    deadline: "",
  },
  {
    id: "task-3",
    title: "Work on personal project",
    done: false,
    priority: "Medium",
    deadline: "",
  },
];

// LOCAL STORAGE HOOK
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

// CLOCK
function useClock(options = {}) {
  const { lang = "en", hour12 = false, showSeconds = true } = options;
  const locale = lang === "id" ? "id-ID" : "en-US";

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: showSeconds ? "2-digit" : undefined,
    hour12,
  });

  const date = now.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const hour = now.getHours();

  const greetings =
    lang === "id"
      ? ["Selamat Pagi", "Selamat Siang", "Selamat Sore", "Selamat Malam"]
      : ["Good Morning", "Good Afternoon", "Good Evening", "Good Night"];

  const greeting =
    hour < 11
      ? greetings[0]
      : hour < 15
      ? greetings[1]
      : hour < 18
      ? greetings[2]
      : greetings[3];

  return { time, date, greeting };
}

// SIDEBAR
function Sidebar({ active, setActive, open, setOpen, profileName }) {
  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon">
          <Command size={22} />
        </div>

        <div>
          <h2>Command Center</h2>
          <span>YOUR PERSONAL SPACE</span>
        </div>

        <button
          className="mobile-close"
          onClick={() => setOpen(false)}
        >
          <X size={20} />
        </button>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <nav className="navigation">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${
                active === item.name ? "active" : ""
              }`}
              onClick={() => {
                setActive(item.name);
                setOpen(false);
              }}
            >
              <Icon size={19} />
              <span>{item.name}</span>

              {item.name === "AI Assistant" && (
                <span className="new-tag">AI</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="nav-label">PREFERENCES</div>

        <button
          className={`nav-item ${
            active === "Settings" ? "active" : ""
          }`}
          onClick={() => {
            setActive("Settings");
            setOpen(false);
          }}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div className="profile">
          <div className="avatar">{(profileName || "Y").charAt(0).toUpperCase()}</div>

          <div>
            <strong>{profileName || "Your Workspace"}</strong>
            <span>Personal Account</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

// HEADER
function Header({ active, theme, toggleTheme, setOpen }) {
  return (
    <header className="header">
      <div className="header-left">
        <button
          className="mobile-menu"
          onClick={() => setOpen(true)}
        >
          <Menu size={21} />
        </button>

        <div>
          <span className="breadcrumb">Workspace /</span>
          <strong>{active}</strong>
        </div>
      </div>

      <div className="header-actions">
        <div className="status-indicator">
          <span className="status-dot"></span>
          All systems normal
        </div>

        <button className="icon-button" aria-label="Notifications">
          <Bell size={19} />
        </button>

        <button
          className="icon-button theme-button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun size={19} />
          ) : (
            <Moon size={19} />
          )}
        </button>
      </div>
    </header>
  );
}

// DASHBOARD
function Dashboard({ tasks, setTasks, events, setActive, settings }) {
  const { time, date, greeting } = useClock({
    lang: settings.greetingLang,
    hour12: settings.hour12,
    showSeconds: settings.showSeconds,
  });

  const welcome =
    settings.greetingLang === "id" ? "Selamat Datang Kembali" : "Welcome Back";

  const todayKey = toDateKey(new Date());
  const todayEvents = events
    .filter((item) => item.date === todayKey)
    .sort(byTime);
  const todayDeadlines = tasks.filter(
    (task) => !task.done && task.deadline === todayKey
  );
  const [quickTitle, setQuickTitle] = useState("");

  function quickAdd(event) {
    event.preventDefault();

    if (!quickTitle.trim()) return;

    setTasks((previous) => [
      {
        id: crypto.randomUUID(),
        title: quickTitle.trim(),
        priority: settings.defaultPriority,
        deadline: "",
        done: false,
      },
      ...previous,
    ]);

    setQuickTitle("");
  }

  function toggleTask(id) {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    );
  }

  const completed = tasks.filter((task) => task.done).length;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  return (
    <main className="dashboard">
      <section className="welcome-section">
        <div>
          <span className="eyebrow">
            YOUR PERSONAL COMMAND CENTER
          </span>

          <h1>
            {settings.displayName
              ? `${greeting}, ${settings.displayName}.`
              : `${greeting}, ${welcome}.`}
          </h1>
          <p>Make today productive. One step at a time.</p>
        </div>

        <div className="date-display">
          <span>{date}</span>
          <strong>
            <Clock size={17} />
            {time}
          </strong>
        </div>
      </section>

      {settings.showStats && (
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Daily Tasks</span>
            <CheckSquare size={19} />
          </div>

          <strong>{completed}/{tasks.length}</strong>
          <span className="stat-description">
            Tasks completed
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Progress</span>
            <CheckCircle2 size={19} />
          </div>

          <strong>{progress}%</strong>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Workspace</span>
            <LayoutDashboard size={19} />
          </div>

          <strong>Active</strong>
          <span className="stat-description">
            Ready for your day
          </span>
        </div>
      </section>
      )}

      <section className="content-grid">
        <div className="panel tasks-panel">
          <div className="panel-heading">
            <div>
              <h3>Today's Tasks</h3>
              <p>Keep track of your priorities.</p>
            </div>

            <button
              className="small-action"
              onClick={() => setActive("Tasks")}
            >
              Manage
            </button>
          </div>

          <div className="task-list">
            {tasks.length === 0 ? (
              <p className="empty-message">No tasks yet.</p>
            ) : (
              tasks.slice(0, 5).map((task) => (
                <div className="task-row" key={task.id}>
                  <button
                    className={`task-check ${
                      task.done ? "checked" : ""
                    }`}
                    onClick={() => toggleTask(task.id)}
                    aria-label="Toggle task completion"
                  >
                    {task.done ? (
                      <CheckCircle2 size={20} />
                    ) : (
                      <Circle size={20} />
                    )}
                  </button>

                  <span className={task.done ? "task-done" : ""}>
                    {task.title}
                  </span>

                  <span
                    className={`priority ${task.priority.toLowerCase()}`}
                  >
                    {task.priority}
                  </span>
                </div>
              ))
            )}
          </div>

          <form
            className="search-box"
            onSubmit={quickAdd}
            style={{ marginTop: 14, marginBottom: 0 }}
          >
            <Plus size={18} />
            <input
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Tambah tugas cepat, lalu tekan Enter..."
            />
          </form>
        </div>

        <div className="panel agenda-panel">
          <div className="panel-heading">
            <div>
              <h3>Daily Agenda</h3>
              <p>Your schedule overview.</p>
            </div>
            <CalendarDays size={20} />
          </div>

          {todayEvents.length === 0 && todayDeadlines.length === 0 ? (
            <div className="empty-agenda">
              <div className="empty-icon">
                <CalendarDays size={25} />
              </div>

              <strong>No events today</strong>
              <span>Add one from the Calendar page.</span>
            </div>
          ) : (
            <div className="agenda-list">
              {todayEvents.slice(0, 4).map((item) => (
                <div
                  className="agenda-item"
                  key={item.id}
                  style={{ borderLeftColor: typeColor(item.type) }}
                >
                  <div className="agenda-info">
                    <strong>{item.title}</strong>
                    <span>
                      {item.time || "All day"} · {item.type}
                    </span>
                  </div>
                </div>
              ))}

              {todayDeadlines.slice(0, 3).map((task) => (
                <div className="agenda-item deadline-item" key={task.id}>
                  <div className="agenda-info">
                    <strong>{task.title}</strong>
                    <span>Task deadline · {task.priority}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            className="small-action agenda-open"
            onClick={() => setActive("Calendar")}
          >
            Open Calendar
          </button>
        </div>
      </section>

      {settings.showQuickAccess && (
      <section className="panel quick-panel">
        <div className="panel-heading">
          <div>
            <h3>Quick Access</h3>
            <p>Your frequently used workspace modules.</p>
          </div>
        </div>

        <div className="quick-grid">
          <QuickItem
            icon={NotebookPen}
            title="My Notes"
            description="Capture your ideas"
            onClick={() => setActive("Notes")}
          />

          <QuickItem
            icon={Bot}
            title="AI Assistant"
            description="Your digital assistant"
            onClick={() => setActive("AI Assistant")}
          />

          <QuickItem
            icon={Wrench}
            title="Network Tools"
            description="Engineering utilities"
            onClick={() => setActive("Quick Tools")}
          />

          <QuickItem
            icon={CalendarDays}
            title="My Calendar"
            description="Manage your schedule"
            onClick={() => setActive("Calendar")}
          />
        </div>
      </section>
      )}

      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Phase 2 · Productivity System</span>
      </footer>
    </main>
  );
}

// QUICK ITEM
function QuickItem({ icon: Icon, title, description, onClick }) {
  return (
    <button className="quick-item" onClick={onClick}>
      <div className="quick-icon">
        <Icon size={21} />
      </div>

      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
    </button>
  );
}

// TASK MANAGER
function TasksPage({ tasks, setTasks, defaultPriority = "Medium" }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState(defaultPriority);
  const [deadline, setDeadline] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  function saveTask(event) {
    event.preventDefault();

    if (!title.trim()) return;

    if (editingId) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingId
            ? { ...task, title: title.trim(), priority, deadline }
            : task
        )
      );
    } else {
      const newTask = {
        id: crypto.randomUUID(),
        title: title.trim(),
        priority,
        deadline,
        done: false,
      };

      setTasks((previous) => [newTask, ...previous]);
    }

    resetForm();
  }

  function resetForm() {
    setTitle("");
    setPriority(defaultPriority);
    setDeadline("");
    setEditingId(null);
  }

  function editTask(task) {
    setTitle(task.title);
    setPriority(task.priority);
    setDeadline(task.deadline || "");
    setEditingId(task.id);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteTask(id) {
    if (!confirmDelete("Delete this task?")) return;

    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );

    if (editingId === id) resetForm();
  }

  function toggleTask(id) {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? { ...task, done: !task.done }
          : task
      )
    );
  }

  const filteredTasks = tasks.filter((task) =>
    task.title.toLowerCase().includes(search.toLowerCase())
  );

  const completed = tasks.filter((task) => task.done).length;

  return (
    <main className="page-content">
      <div className="page-title">
        <div>
          <span className="eyebrow">PRODUCTIVITY</span>
          <h1>Task Manager</h1>
          <p>Organize your work and manage your priorities.</p>
        </div>
      </div>

      <div className="task-summary">
        <div>
          <strong>{tasks.length}</strong>
          <span>Total Tasks</span>
        </div>
        <div>
          <strong>{completed}</strong>
          <span>Completed</span>
        </div>
        <div>
          <strong>{tasks.length - completed}</strong>
          <span>Remaining</span>
        </div>
      </div>

      <section className="panel task-form-panel">
        <div className="panel-heading">
          <div>
            <h3>{editingId ? "Edit Task" : "Create New Task"}</h3>
            <p>Add a task to your personal workspace.</p>
          </div>
        </div>

        <form onSubmit={saveTask} className="task-form">
          <label>
            Task name
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What do you need to do?"
              required
            />
          </label>

          <div className="form-row">
            <label>
              Priority
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>

            <label>
              Deadline
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="primary-button">
              {editingId ? <Save size={17} /> : <Plus size={17} />}
              {editingId ? "Save Changes" : "Add Task"}
            </button>

            {editingId && (
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel task-manager-panel">
        <div className="panel-heading">
          <div>
            <h3>All Tasks</h3>
            <p>Manage your task list.</p>
          </div>
          <span className="panel-count">{tasks.length} tasks</span>
        </div>

        <div className="search-box">
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
          />
        </div>

        <div className="managed-task-list">
          {filteredTasks.length === 0 ? (
            <p className="empty-message">No matching tasks found.</p>
          ) : (
            filteredTasks.map((task) => (
              <div className="managed-task" key={task.id}>
                <button
                  className={`task-check ${
                    task.done ? "checked" : ""
                  }`}
                  onClick={() => toggleTask(task.id)}
                  aria-label="Toggle task completion"
                >
                  {task.done ? (
                    <CheckCircle2 size={21} />
                  ) : (
                    <Circle size={21} />
                  )}
                </button>

                <div className="managed-task-info">
                  <strong className={task.done ? "task-done" : ""}>
                    {task.title}
                  </strong>

                  <div className="task-meta">
                    <span className={`priority ${task.priority.toLowerCase()}`}>
                      {task.priority}
                    </span>

                    {task.deadline && (
                      <span className="deadline-label">
                        <Calendar size={13} />
                        {task.deadline}
                      </span>
                    )}
                  </div>
                </div>

                <div className="task-actions">
                  <button
                    className="icon-button"
                    onClick={() => editTask(task)}
                    aria-label="Edit task"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="icon-button delete-button"
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Task Manager · Local Storage</span>
      </footer>
    </main>
  );
}

// NOTES
function NotesPage({ notes, setNotes }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  function resetForm() {
    setTitle("");
    setContent("");
    setEditingId(null);
  }

  function saveNote(event) {
    event.preventDefault();

    if (!title.trim() && !content.trim()) return;

    const now = new Date().toISOString();

    if (editingId) {
      setNotes((previous) =>
        previous.map((note) =>
          note.id === editingId
            ? {
                ...note,
                title: title.trim(),
                content: content.trim(),
                updatedAt: now,
              }
            : note
        )
      );
    } else {
      const newNote = {
        id: crypto.randomUUID(),
        title: title.trim(),
        content: content.trim(),
        pinned: false,
        updatedAt: now,
      };

      setNotes((previous) => [newNote, ...previous]);
    }

    resetForm();
  }

  function editNote(note) {
    setTitle(note.title);
    setContent(note.content);
    setEditingId(note.id);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteNote(id) {
    if (!confirmDelete("Delete this note?")) return;

    setNotes((previous) =>
      previous.filter((note) => note.id !== id)
    );

    if (editingId === id) resetForm();
  }

  function togglePin(id) {
    setNotes((previous) =>
      previous.map((note) =>
        note.id === id
          ? { ...note, pinned: !note.pinned }
          : note
      )
    );
  }

  const keyword = search.toLowerCase();

  const visibleNotes = notes
    .filter(
      (note) =>
        note.title.toLowerCase().includes(keyword) ||
        note.content.toLowerCase().includes(keyword)
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        b.updatedAt.localeCompare(a.updatedAt)
    );

  const pinnedCount = notes.filter((note) => note.pinned).length;

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <main className="page-content">
      <div className="page-title">
        <div>
          <span className="eyebrow">KNOWLEDGE</span>
          <h1>Notes</h1>
          <p>Capture ideas and organize your knowledge.</p>
        </div>
      </div>

      <div className="task-summary">
        <div>
          <strong>{notes.length}</strong>
          <span>Total Notes</span>
        </div>
        <div>
          <strong>{pinnedCount}</strong>
          <span>Pinned</span>
        </div>
        <div>
          <strong>{visibleNotes.length}</strong>
          <span>Showing</span>
        </div>
      </div>

      <section className="panel task-form-panel">
        <div className="panel-heading">
          <div>
            <h3>{editingId ? "Edit Note" : "Create New Note"}</h3>
            <p>Write down something worth remembering.</p>
          </div>
        </div>

        <form onSubmit={saveNote} className="task-form">
          <label>
            Title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
            />
          </label>

          <label>
            Content
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note here..."
              rows={5}
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="primary-button">
              {editingId ? <Save size={17} /> : <Plus size={17} />}
              {editingId ? "Save Changes" : "Add Note"}
            </button>

            {editingId && (
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel task-manager-panel">
        <div className="panel-heading">
          <div>
            <h3>All Notes</h3>
            <p>Pinned notes stay at the top.</p>
          </div>
          <span className="panel-count">{notes.length} notes</span>
        </div>

        <div className="search-box">
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
          />
        </div>

        {visibleNotes.length === 0 ? (
          <p className="empty-message">
            {notes.length === 0
              ? "No notes yet. Create your first note above."
              : "No matching notes found."}
          </p>
        ) : (
          <div className="notes-grid">
            {visibleNotes.map((note) => (
              <article
                className={`note-card ${note.pinned ? "pinned" : ""}`}
                key={note.id}
              >
                <div className="note-top">
                  <strong className="note-title">
                    {note.title || "Untitled"}
                  </strong>

                  <button
                    className={`task-check pin-button ${
                      note.pinned ? "active" : ""
                    }`}
                    onClick={() => togglePin(note.id)}
                    aria-label="Toggle pin"
                  >
                    {note.pinned ? (
                      <Pin size={17} />
                    ) : (
                      <PinOff size={17} />
                    )}
                  </button>
                </div>

                <p className="note-content">{note.content}</p>

                <div className="note-footer">
                  <span className="note-date">
                    {formatDate(note.updatedAt)}
                  </span>

                  <div className="task-actions">
                    <button
                      className="icon-button"
                      onClick={() => editNote(note)}
                      aria-label="Edit note"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="icon-button delete-button"
                      onClick={() => deleteNote(note.id)}
                      aria-label="Delete note"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Notes · Local Storage</span>
      </footer>
    </main>
  );
}

// CALENDAR HELPERS
const EVENT_TYPES = [
  { name: "Work", color: "#5969e8" },
  { name: "Study", color: "#269b72" },
  { name: "Personal", color: "#c59b45" },
  { name: "Important", color: "#e17b76" },
];

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function typeColor(name) {
  const found = EVENT_TYPES.find((type) => type.name === name);
  return found ? found.color : "#5969e8";
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function byTime(a, b) {
  return (a.time || "99:99").localeCompare(b.time || "99:99");
}

// CALENDAR
function CalendarPage({ events, setEvents, tasks, weekStart = 1 }) {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [viewDate, setViewDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selected, setSelected] = useState(todayKey);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [type, setType] = useState("Work");
  const [editingId, setEditingId] = useState(null);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;

  // Susun sel kalender (minggu dimulai hari Senin)
  const offset = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;

  const weekdayLabels =
    weekStart === 0 ? [WEEKDAYS[6], ...WEEKDAYS.slice(0, 6)] : WEEKDAYS;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < offset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toDateKey(new Date(year, month, day)));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  // Kelompokkan event dan deadline tugas per tanggal
  const eventsByDate = {};
  events.forEach((event) => {
    (eventsByDate[event.date] ||= []).push(event);
  });

  const deadlinesByDate = {};
  tasks.forEach((task) => {
    if (task.deadline && !task.done) {
      (deadlinesByDate[task.deadline] ||= []).push(task);
    }
  });

  const selectedEvents = (eventsByDate[selected] || [])
    .slice()
    .sort(byTime);
  const selectedDeadlines = deadlinesByDate[selected] || [];

  const monthEventCount = events.filter((event) =>
    event.date.startsWith(monthPrefix)
  ).length;

  const monthDeadlineCount = tasks.filter(
    (task) =>
      !task.done && task.deadline && task.deadline.startsWith(monthPrefix)
  ).length;

  const todayEventCount = (eventsByDate[todayKey] || []).length;

  const monthLabel = viewDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const selectedLabel = new Date(
    `${selected}T00:00:00`
  ).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function changeMonth(delta) {
    setViewDate(new Date(year, month + delta, 1));
  }

  function goToday() {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(todayKey);
  }

  function resetForm() {
    setTitle("");
    setTime("");
    setType("Work");
    setEditingId(null);
  }

  function saveEvent(event) {
    event.preventDefault();

    if (!title.trim()) return;

    if (editingId) {
      setEvents((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? { ...item, title: title.trim(), time, type, date: selected }
            : item
        )
      );
    } else {
      setEvents((previous) => [
        {
          id: crypto.randomUUID(),
          title: title.trim(),
          date: selected,
          time,
          type,
        },
        ...previous,
      ]);
    }

    resetForm();
  }

  function editEvent(item) {
    setTitle(item.title);
    setTime(item.time || "");
    setType(item.type);
    setSelected(item.date);
    setEditingId(item.id);
  }

  function deleteEvent(id) {
    if (!confirmDelete("Delete this event?")) return;

    setEvents((previous) => previous.filter((item) => item.id !== id));

    if (editingId === id) resetForm();
  }

  return (
    <main className="page-content">
      <div className="page-title">
        <div>
          <span className="eyebrow">SCHEDULE</span>
          <h1>Calendar</h1>
          <p>Plan your schedule and upcoming activities.</p>
        </div>
      </div>

      <div className="task-summary">
        <div>
          <strong>{monthEventCount}</strong>
          <span>Events This Month</span>
        </div>
        <div>
          <strong>{todayEventCount}</strong>
          <span>Events Today</span>
        </div>
        <div>
          <strong>{monthDeadlineCount}</strong>
          <span>Task Deadlines</span>
        </div>
      </div>

      <div className="calendar-layout">
        <section className="panel">
          <div className="calendar-toolbar">
            <h3>{monthLabel}</h3>

            <div className="calendar-nav">
              <button
                className="icon-button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>

              <button className="secondary-button" onClick={goToday}>
                Today
              </button>

              <button
                className="icon-button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="calendar-weekdays">
            {weekdayLabels.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="calendar-grid">
            {cells.map((key, index) =>
              key ? (
                <button
                  key={key}
                  className={`calendar-cell ${
                    key === todayKey ? "today" : ""
                  } ${key === selected ? "selected" : ""}`}
                  onClick={() => setSelected(key)}
                >
                  <span className="cell-number">
                    {Number(key.slice(8))}
                  </span>

                  <span className="cell-dots">
                    {(eventsByDate[key] || []).slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className="dot"
                        style={{ background: typeColor(item.type) }}
                      />
                    ))}

                    {(deadlinesByDate[key] || []).length > 0 && (
                      <span className="dot deadline" />
                    )}
                  </span>
                </button>
              ) : (
                <span key={`empty-${index}`} className="calendar-cell empty" />
              )
            )}
          </div>

          <div className="calendar-legend">
            {EVENT_TYPES.map((item) => (
              <span key={item.name}>
                <i className="dot" style={{ background: item.color }} />
                {item.name}
              </span>
            ))}
            <span>
              <i className="dot deadline" />
              Task deadline
            </span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>{selectedLabel}</h3>
              <p>Agenda for the selected day.</p>
            </div>
          </div>

          <div className="agenda-list">
            {selectedEvents.length === 0 &&
              selectedDeadlines.length === 0 && (
                <p className="empty-message">
                  Nothing scheduled for this day.
                </p>
              )}

            {selectedEvents.map((item) => (
              <div
                className="agenda-item"
                key={item.id}
                style={{ borderLeftColor: typeColor(item.type) }}
              >
                <div className="agenda-info">
                  <strong>{item.title}</strong>
                  <span>
                    {item.time || "All day"} · {item.type}
                  </span>
                </div>

                <div className="task-actions">
                  <button
                    className="icon-button"
                    onClick={() => editEvent(item)}
                    aria-label="Edit event"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="icon-button delete-button"
                    onClick={() => deleteEvent(item.id)}
                    aria-label="Delete event"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}

            {selectedDeadlines.map((task) => (
              <div
                className="agenda-item deadline-item"
                key={task.id}
              >
                <div className="agenda-info">
                  <strong>{task.title}</strong>
                  <span>Task deadline · {task.priority}</span>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={saveEvent} className="task-form calendar-form">
            <label>
              {editingId ? "Edit event" : "New event"}
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Event title"
                required
              />
            </label>

            <div className="form-row">
              <label>
                Time
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>

              <label>
                Category
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {EVENT_TYPES.map((item) => (
                    <option key={item.name}>{item.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="primary-button">
                {editingId ? <Save size={17} /> : <Plus size={17} />}
                {editingId ? "Save Changes" : "Add Event"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Calendar · Local Storage</span>
      </footer>
    </main>
  );
}

// COMING SOON
function ComingSoon({ page }) {
  const descriptions = {
    Notes: "Capture ideas and organize your knowledge.",
    Calendar: "Plan your schedule and upcoming activities.",
    "AI Assistant": "Your intelligent assistant will live here.",
    "Quick Tools": "Access productivity and network utilities.",
    Settings: "Customize your personal workspace.",
  };

  return (
    <main className="placeholder-page">
      <div className="placeholder-icon">
        <Command size={30} />
      </div>

      <span className="eyebrow">WORKSPACE MODULE</span>
      <h1>{page}</h1>
      <p>{descriptions[page] || "Coming soon."}</p>

      <span className="coming-label">
        COMING IN THE NEXT PHASE
      </span>
    </main>
  );
}

// MAIN APP
function App() {
  const [theme, setTheme] = useLocalStorage("cc-theme", "light");

  const [tasks, setTasks] = useLocalStorage(
    "cc-tasks",
    initialTasks
  );

  const [notes, setNotes] = useLocalStorage("cc-notes", []);
  const [events, setEvents] = useLocalStorage("cc-events", []);

  const [settings, setSettings] = useLocalStorage(
    "cc-settings",
    DEFAULT_SETTINGS
  );

  const prefs = { ...DEFAULT_SETTINGS, ...settings };

  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  const effectiveTheme = prefs.followSystem
    ? systemDark
      ? "dark"
      : "light"
    : theme;

  const [active, setActive] = useState(prefs.startPage);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
  }, [effectiveTheme]);

  // Ikuti tema sistem
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (event) => setSystemDark(event.matches);

    query.addEventListener("change", handler);

    return () => query.removeEventListener("change", handler);
  }, []);

  // Warna aksen
  useEffect(() => {
    const root = document.documentElement;
    const accent = ACCENTS.find((item) => item.id === prefs.accent);

    if (accent && accent.color) {
      root.style.setProperty("--accent", accent.color);
      root.style.setProperty(
        "--accent-soft",
        `color-mix(in srgb, ${accent.color} 15%, var(--surface))`
      );
    } else {
      root.style.removeProperty("--accent");
      root.style.removeProperty("--accent-soft");
    }
  }, [prefs.accent]);

  // Ukuran tampilan
  useEffect(() => {
    document.body.style.zoom = prefs.zoom / 100;
  }, [prefs.zoom]);

  // Kurangi animasi
  useEffect(() => {
    document.documentElement.classList.toggle(
      "reduce-motion",
      prefs.reduceMotion
    );
  }, [prefs.reduceMotion]);

  // Shortcut keyboard: Alt + 1..7
  useEffect(() => {
    if (!prefs.shortcuts) return;

    function onKeyDown(event) {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;

      const match = /^Digit([1-7])$/.exec(event.code);

      if (!match) return;

      event.preventDefault();
      setActive(SHORTCUT_PAGES[Number(match[1]) - 1]);
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prefs.shortcuts]);

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...DEFAULT_SETTINGS,
      ...previous,
      [key]: value,
    }));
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

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <Sidebar
        active={active}
        setActive={setActive}
        open={menuOpen}
        setOpen={setMenuOpen}
        profileName={prefs.displayName}
      />

      <div className="main-area">
        <Header
          active={active}
          theme={effectiveTheme}
          toggleTheme={toggleTheme}
          setOpen={setMenuOpen}
        />

        {active === "Overview" ? (
          <Dashboard
            tasks={tasks}
            setTasks={setTasks}
            events={events}
            setActive={setActive}
            settings={prefs}
          />
        ) : active === "Tasks" ? (
          <TasksPage
            tasks={tasks}
            setTasks={setTasks}
            defaultPriority={prefs.defaultPriority}
          />
        ) : active === "Notes" ? (
          <NotesPage
            notes={notes}
            setNotes={setNotes}
          />
        ) : active === "Calendar" ? (
          <CalendarPage
            events={events}
            setEvents={setEvents}
            tasks={tasks}
            weekStart={prefs.weekStart}
          />
        ) : active === "Quick Tools" ? (
          <QuickToolsPage settings={prefs} />
        ) : active === "Settings" ? (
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
        ) : (
          <ComingSoon page={active} />
        )}
      </div>
    </div>
  );
}

export default App;
