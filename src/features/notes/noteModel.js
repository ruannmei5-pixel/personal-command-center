export const NOTE_TEMPLATES = {
  blank: { label: "Blank note", content: "" },
  meeting: { label: "Meeting notes", content: "# Meeting\n\n## Agenda\n- \n\n## Decisions\n- \n\n## Action items\n- [ ] " },
  study: { label: "Study notes", content: "# Topic\n\n## Summary\n\n## Key concepts\n- \n\n## Examples\n```text\n\n```" },
  project: { label: "Project plan", content: "# Overview\n\n## Goals\n- \n\n## Tasks\n- [ ] \n\n## References\n" },
  code: { label: "Code snippet", content: "# Code snippet\n\n## Purpose\n\n```javascript\n// Your code here\n```\n\n## Notes\n" },
};

export function parseTags(input) {
  return [...new Set(input.split(",").map((t) => t.trim()).filter(Boolean))];
}
export function createNote(template = "blank", id = crypto.randomUUID(), date = new Date().toISOString()) {
  return { id, title: "", content: NOTE_TEMPLATES[template]?.content ?? "", pinned: false,
    folder: "", tags: [], project: "", template, createdAt: date, updatedAt: date };
}
export function filterNotes(notes, { search = "", folder = "", tag = "", project = "" } = {}) {
  const query = search.trim().toLocaleLowerCase();
  return notes.filter((note) => {
    if (folder && (note.folder || "") !== folder) return false;
    if (tag && !(note.tags || []).includes(tag)) return false;
    if (project && (note.project || "") !== project) return false;
    return !query || [note.title, note.content, note.folder, note.project, ...(note.tags || [])]
      .some((v) => (v || "").toLocaleLowerCase().includes(query));
  }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}
// Wiki links use [[Note title]], matched case-insensitively. Duplicate titles resolve to the first note.
export function findWikiLink(title, notes) {
  return notes.find((note) => note.title.trim().toLocaleLowerCase() === title.trim().toLocaleLowerCase()) ?? null;
}
export function extractWikiLinks(text) {
  return [...text.matchAll(/\[\[([^\]\n]+)\]\]/g)].map((m) => m[1].trim());
}
