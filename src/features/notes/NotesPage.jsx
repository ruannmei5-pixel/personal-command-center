import { useMemo, useState } from "react";

function TagEditor({ note, onUpdate }) {
  const [draft, setDraft] = useState(() => (note.tags || []).join(", "));
  return <label className="kb-field">Tags (comma separated)<input value={draft} onChange={(e) => { setDraft(e.target.value); onUpdate({ tags: parseTags(e.target.value) }); }} placeholder="code, tutorial" /></label>;
}

import { BookOpen, FilePlus2, Search, Pin, PinOff, Trash2, Code2, FolderOpen, FolderPlus, Link2 } from "lucide-react";
import { confirmDelete } from "../../settingsConfig.js";
import MarkdownPreview from "./MarkdownPreview.jsx";
import { NOTE_TEMPLATES, createNote, filterNotes, parseTags, extractWikiLinks, findWikiLink } from "./noteModel.js";
import "./knowledge-base.css";
import "./knowledge-polish.css"; // CCFS_UX_EXPERIENCE_610

export default function NotesPage({ notes, setNotes }) {
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [template, setTemplate] = useState("blank");
  const [mode, setMode] = useState("edit");
  const selected = notes.find((note) => note.id === selectedId) ?? null;
  const folders = useMemo(() => [...new Set(notes.map((n) => n.folder || "Catatan"))].sort(), [notes]);
  const tags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags || []))].sort(), [notes]);
  const projects = useMemo(() => [...new Set(notes.map((n) => n.project).filter(Boolean))].sort(), [notes]);
  const visible = useMemo(() => filterNotes(notes, { search, folder: "", tag: tagFilter, project: projectFilter }).filter(n => !folderFilter || (n.folder || "Catatan") === folderFilter), [notes, search, folderFilter, tagFilter, projectFilter]);

  function addNote() {
    const note = {...createNote(template), folder: folderFilter || "Catatan"};
    setNotes((items) => [note, ...items]);
    setFolderFilter(note.folder);
    setSelectedId(note.id);
  }
  function createFolder() {
    const name = window.prompt("Nama folder baru (maks. 60 karakter):")?.trim();
    if (!name) return;
    if (name.length > 60 || /[\\/]/.test(name)) { window.alert("Nama folder tidak valid. Maksimal 60 karakter tanpa slash."); return; }
    if (folders.includes(name)) { setFolderFilter(name); setSelectedId(null); return; }
    // No empty folder schema; create its first blank note in the existing Notes repository.
    const note = {...createNote("blank"), folder:name};
    setNotes(items => [note, ...items]);
    setFolderFilter(name);
    setSelectedId(note.id);
  }
  function updateNote(patch) {
    if (!selected) return;
    const now = new Date().toISOString();
    setNotes((items) => items.map((n) => n.id === selected.id ? { ...n, ...patch, updatedAt: now } : n));
  }
  function removeNote() {
    if (!selected || !confirmDelete("Delete this note?")) return;
    setNotes((items) => items.filter((n) => n.id !== selected.id));
    setSelectedId(null);
  }
  function insertSnippet() {
    if (!selected) return;
    updateNote({ content: `${selected.content}${selected.content ? "\n\n" : ""}\`\`\`javascript\n// Your code\n\`\`\`` });
  }
  function insertWikiLink(id) {
    if (!selected) return;
    const target = notes.find((n) => n.id === id);
    if (target) updateNote({ content: `${selected.content}${selected.content ? "\n" : ""}[[${target.title}]]` });
  }
  const links = selected ? [...new Set(extractWikiLinks(selected.content))] : [];

  return <main className="page-content kb-page">
    <header className="page-title kb-header">
      <div><span className="eyebrow">PHASE 2 · KNOWLEDGE</span><h1>Knowledge Base</h1><p>Organize Markdown notes, code snippets and project knowledge. Changes save automatically through your Notes repository.</p></div>
      <span className="kb-count"><BookOpen size={16} /> {notes.length} notes</span>
    </header>
    <section className="kb-layout" aria-label="Knowledge Base">
      <aside className="panel kb-sidebar">
        <div className="kb-sidebar-top">
          <select aria-label="New note template" value={template} onChange={(e) => setTemplate(e.target.value)}>{Object.entries(NOTE_TEMPLATES).map(([id, t]) => <option key={id} value={id}>{t.label}</option>)}</select>
          <button className="primary-button" onClick={addNote}><FilePlus2 size={16}/> New note</button>
        </div>
        <label className="kb-field"><span>Search notes</span><span className="kb-search"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title, content, tag..." /></span></label>
        <div className="kb-folder-strip" role="group" aria-label="Pilih folder catatan">
          <button type="button" className={!folderFilter ? "active" : ""} onClick={() => { setFolderFilter(""); setSelectedId(null); }}>Semua <span>{notes.length}</span></button>
          {folders.map(f => <button type="button" key={f} className={folderFilter === f ? "active" : ""} onClick={() => { setFolderFilter(f); setSelectedId(null); }}><FolderOpen size={15}/>{f}<span>{notes.filter(n => (n.folder || "Catatan") === f).length}</span></button>)}
          <button type="button" className="kb-new-folder" onClick={createFolder}><FolderPlus size={15}/> Folder baru</button>
        </div>
        <div className="kb-filter-row">
          <label className="kb-field">Folder<select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)}><option value="">All folders</option>{folders.map((folder) => <option key={folder}>{folder}</option>)}</select></label>
          <label className="kb-field">Tag<select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}><option value="">All tags</option>{tags.map((tag) => <option key={tag}>{tag}</option>)}</select></label>
        </div>
        <label className="kb-field">Project<select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}><option value="">All projects</option>{projects.map((project) => <option key={project}>{project}</option>)}</select></label>
        <div className="kb-note-list">
          {visible.length ? visible.map((note) => <button key={note.id} className={`kb-note-item ${selectedId === note.id ? "selected" : ""}`} onClick={() => setSelectedId(note.id)}>
            <span className="kb-note-title">{note.pinned && <Pin size={13}/>} {note.title || "Untitled note"}</span>
            <span className="kb-note-description">{note.folder || "Unfiled"}{note.project ? ` · ${note.project}` : ""}</span>
            <span className="kb-note-description">{note.content.replace(/[#*`\[\]]/g, "").slice(0, 90) || "Empty note"}</span>
          </button>) : <p className="kb-muted kb-empty">{notes.length ? "No matching notes. Try clearing your filters." : "No notes yet. Create your first note."}</p>}
        </div>
      </aside>
      <section className="panel kb-editor-panel">
        {!selected ? <div className="kb-welcome"><FolderOpen size={38}/><h2>Select a note</h2><p>Buka folder di atas, pilih catatan, atau buat catatan baru.</p></div> : <>
          <div className="kb-editor-header">
            <span className="kb-saving">Auto-save enabled</span>
            <div className="kb-editor-actions">
              <button className="secondary-button" onClick={() => updateNote({ pinned: !selected.pinned })}>{selected.pinned ? <PinOff size={15}/> : <Pin size={15}/>} {selected.pinned ? "Unpin" : "Pin"}</button>
              <button className="secondary-button" onClick={removeNote}><Trash2 size={15}/> Delete</button>
            </div>
          </div>
          <label className="kb-field">Note title<input aria-label="Note title" value={selected.title} onChange={(e) => updateNote({ title: e.target.value })} placeholder="Untitled note" /></label>
          <details className="kb-note-details"><summary>Detail catatan · folder, project, tag</summary><div className="kb-metadata">
            <label className="kb-field">Folder<input value={selected.folder || ""} onChange={(e) => updateNote({ folder: e.target.value })} placeholder="e.g. Networking" list="kb-folder-options" /><datalist id="kb-folder-options">{folders.map((f) => <option key={f} value={f}/>)}</datalist></label>
            <label className="kb-field">Project<input value={selected.project || ""} onChange={(e) => updateNote({ project: e.target.value })} placeholder="e.g. CCFS" list="kb-project-options" /><datalist id="kb-project-options">{projects.map((p) => <option key={p} value={p}/>)}</datalist></label>
            <TagEditor key={selected.id} note={selected} onUpdate={updateNote} />
          </div></details>
          <div className="kb-toolbar">
            <div className="kb-tabs" aria-label="Editor mode">{["edit", "preview"].map((v) => <button key={v} type="button" className={mode === v ? "active" : ""} onClick={() => setMode(v)}>{v === "edit" ? "Edit" : v === "split" ? "Split" : "Preview"}</button>)}</div>
            <button type="button" className="secondary-button" onClick={insertSnippet}><Code2 size={15}/> Code block</button>
            <label className="kb-link-picker"><Link2 size={15}/><select aria-label="Insert internal note link" value="" onChange={(e) => insertWikiLink(e.target.value)}><option value="">Link a note...</option>{notes.filter((n) => n.id !== selected.id && n.title.trim()).map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
          </div>
          <div className={`kb-workspace kb-mode-${mode}`}>
            {mode !== "preview" && <label className="kb-field kb-write-label">Markdown editor<textarea aria-label="Markdown content" spellCheck="false" value={selected.content} onChange={(e) => updateNote({ content: e.target.value })} placeholder="# Start writing..." /></label>}
            {mode !== "edit" && <section className="kb-preview-panel" aria-label="Markdown preview"><h3>Preview</h3><MarkdownPreview content={selected.content} notes={notes} openNote={setSelectedId}/></section>}
          </div>
          <div className="kb-link-info"><strong>Internal links</strong>{links.length ? links.map((link, i) => { const found = findWikiLink(link, notes); return <button key={`${link}-${i}`} disabled={!found} onClick={() => found && setSelectedId(found.id)}>{found ? `[[${link}]]` : `Missing: [[${link}]]`}</button>; }) : <span className="kb-muted">Use [[Another note title]] to link notes.</span>}</div>
        </>}
      </section>
    </section>
    <footer className="footer"><span>Command Center For Yours Self</span><span>Knowledge Base · repository-backed</span></footer>
  </main>;
}
