import { useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Save,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { confirmDelete } from "../../settingsConfig.js";
import { EVENT_TYPES, WEEKDAYS, typeColor, toDateKey, byTime } from "./calendarUtils.js";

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

export default CalendarPage;
