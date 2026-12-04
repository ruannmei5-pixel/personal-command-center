import { useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Search,
  Save,
  Pin,
  PinOff,
} from "lucide-react";
import { confirmDelete } from "../../settingsConfig.js";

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

export default NotesPage;
