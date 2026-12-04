import { useState } from "react";
import {
  LayoutDashboard,
  CheckSquare,
  NotebookPen,
  CalendarDays,
  Bot,
  Wrench,
  Clock,
  CheckCircle2,
  Circle,
  Plus,
} from "lucide-react";
import { useClock } from "../../hooks/useClock.js";
import { typeColor, toDateKey, byTime } from "../calendar/calendarUtils.js";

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

export default Dashboard;
