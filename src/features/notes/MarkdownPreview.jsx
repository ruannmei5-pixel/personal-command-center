import { Fragment } from "react";
import { findWikiLink } from "./noteModel.js";

// Safe lightweight preview: React escapes user text, and no raw HTML or remote images are rendered.
// Supports headings, paragraphs, fenced code, lists, quotes, basic emphasis and wiki links.
function inline(text, notes, openNote) {
  const parts = text.split(/(\[\[[^\]\n]+\]\]|\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g);
  return parts.map((part, i) => {
    const wiki = /^\[\[([^\]\n]+)\]\]$/.exec(part);
    if (wiki) {
      const target = findWikiLink(wiki[1], notes);
      return target ? <button key={i} type="button" className="kb-wikilink" onClick={() => openNote(target.id)}>{wiki[1]}</button>
        : <span key={i} className="kb-missing" title="Note not found">[[{wiki[1]}]]</span>;
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
export default function MarkdownPreview({ content, notes, openNote }) {
  if (!content.trim()) return <p className="kb-muted">Start writing Markdown to see a preview.</p>;
  const lines = content.split(/\r?\n/);
  const result = [];
  let code = null;
  lines.forEach((line, index) => {
    if (line.startsWith("```")) {
      if (code) { result.push(<pre key={`code-${index}`}><code>{code.lines.join("\n")}</code></pre>); code = null; }
      else code = { lines: [] };
      return;
    }
    if (code) { code.lines.push(line); return; }
    if (!line.trim()) { result.push(<div key={index} className="kb-break" />); return; }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const text = inline(heading[2], notes, openNote);
      result.push(heading[1].length === 1 ? <h2 key={index}>{text}</h2> : heading[1].length === 2 ? <h3 key={index}>{text}</h3> : <h4 key={index}>{text}</h4>);
    } else if (/^\s*[-*]\s+/.test(line)) {
      result.push(<p key={index} className="kb-list-line">• {inline(line.replace(/^\s*[-*]\s+/, ""), notes, openNote)}</p>);
    } else if (line.startsWith("> ")) {
      result.push(<blockquote key={index}>{inline(line.slice(2), notes, openNote)}</blockquote>);
    } else result.push(<p key={index}>{inline(line, notes, openNote)}</p>);
  });
  if (code) result.push(<pre key="last-code"><code>{code.lines.join("\n")}</code></pre>);
  return <div className="kb-preview">{result}</div>;
}
