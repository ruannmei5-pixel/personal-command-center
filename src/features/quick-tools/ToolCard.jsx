import { Star } from "lucide-react";

export default function ToolCard({ tool, favorite, onOpen, onToggleFavorite }) {
  const Icon = tool.icon;

  if (!tool.ready) {
    return (
      <article className="tool-card disabled" aria-disabled="true">
        <div className="tool-icon"><Icon size={22} /></div>
        <div className="tool-text">
          <strong>{tool.name}</strong>
          <span>{tool.description}</span>
          <small className="soon-badge">Coming soon</small>
        </div>
      </article>
    );
  }

  return (
    <article className="tool-card">
      <button type="button" className="tool-open" onClick={() => onOpen(tool.id)}>
        <div className="tool-icon"><Icon size={22} /></div>
        <div className="tool-text">
          <strong>{tool.name}</strong>
          <span>{tool.description}</span>
          <small className="tool-cat">{tool.category}</small>
        </div>
      </button>
      <button
        type="button"
        className={`tool-star ${favorite ? "on" : ""}`}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
        onClick={() => onToggleFavorite(tool.id)}
      >
        <Star size={17} fill={favorite ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
