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
} from "lucide-react";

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
function useClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const date = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const hour = now.getHours();

  const greeting =
    hour < 11
      ? "Good Morning"
      : hour < 15
      ? "Good Afternoon"
      : hour < 18
      ? "Good Evening"
      : "Good Night";

  return { time, date, greeting };
}

// SIDEBAR
function Sidebar({ active, setActive, open, setOpen }) {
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
          <div className="avatar">Y</div>

          <div>
            <strong>Your Workspace</strong>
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
function Dashboard({ tasks, setTasks, setActive }) {
  const { time, date, greeting } = useClock();
  const [quickTitle, setQuickTitle] = useState("");

  function quickAdd(event) {
    event.preventDefault();

    if (!quickTitle.trim()) return;

    setTasks((previous) => [
      {
        id: crypto.randomUUID(),
        title: quickTitle.trim(),
        priority: "Medium",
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

          <h1>{greeting}, Welcome Back.</h1>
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

          <div className="empty-agenda">
            <div className="empty-icon">
              <CalendarDays size={25} />
            </div>

            <strong>Calendar coming soon</strong>
            <span>Manage your schedule in a future update.</span>
          </div>
        </div>
      </section>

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
function TasksPage({ tasks, setTasks }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("Medium");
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
    setPriority("Medium");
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
    if (!window.confirm("Delete this task?")) return;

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

  const [active, setActive] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    setTheme((previous) =>
      previous === "light" ? "dark" : "light"
    );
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
      />

      <div className="main-area">
        <Header
          active={active}
          theme={theme}
          toggleTheme={toggleTheme}
          setOpen={setMenuOpen}
        />

        {active === "Overview" ? (
          <Dashboard
            tasks={tasks}
            setTasks={setTasks}
            setActive={setActive}
          />
        ) : active === "Tasks" ? (
          <TasksPage
            tasks={tasks}
            setTasks={setTasks}
          />
        ) : (
          <ComingSoon page={active} />
        )}
      </div>
    </div>
  );
}

export default App;
