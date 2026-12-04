import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Pencil,
  Calendar,
  Search,
  Save,
} from "lucide-react";
import { confirmDelete } from "../../settingsConfig.js";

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

export default TasksPage;
