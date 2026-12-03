import { useMemo, useState } from "react";
import { ArrowLeft, Star, Clock3, SearchX } from "lucide-react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../../services/storage/storageService";
import { CATEGORIES, TOOLS } from "./toolRegistry";
import ToolCard from "./ToolCard";
import ToolSearch from "./ToolSearch";

const READY_IDS = new Set(TOOLS.filter((t) => t.ready).map((t) => t.id));
const cleanIds = (list) =>
  Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string" && READY_IDS.has(id)))] : [];
const byId = (id) => TOOLS.find((t) => t.id === id);

export default function QuickToolsPage() {
  const [prefs, setPrefs] = useLocalStorage(STORAGE_KEYS.tools, { favorites: [], recent: [] });
  const [openId, setOpenId] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const favorites = cleanIds(prefs?.favorites);
  const recent = cleanIds(prefs?.recent);

  function toggleFavorite(id) {
    setPrefs((p) => {
      const favs = cleanIds(p?.favorites);
      return {
        favorites: favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id],
        recent: cleanIds(p?.recent),
      };
    });
  }

  function openTool(id) {
    setPrefs((p) => ({
      favorites: cleanIds(p?.favorites),
      recent: [id, ...cleanIds(p?.recent).filter((x) => x !== id)].slice(0, 6),
    }));
    setOpenId(id);
    window.scrollTo({ top: 0 });
  }

  const q = query.trim().toLowerCase();
  const filtering = q !== "" || category !== "All";

  const visible = useMemo(
    () =>
      TOOLS.filter(
        (t) =>
          (category === "All" || t.category === category) &&
          (!q || [t.name, t.description, t.category, ...t.keywords].join(" ").toLowerCase().includes(q))
      ),
    [q, category]
  );

  const open = openId ? byId(openId) : null;

  if (open && open.ready) {
    const Tool = open.component;
    const Icon = open.icon;
    const isFav = favorites.includes(open.id);
    return (
      <main className="page-content">
        <button type="button" className="back-link" onClick={() => setOpenId(null)}>
          <ArrowLeft size={16} /> All tools
        </button>

        <div className="page-title tool-head">
          <div className="tool-head-main">
            <div className="tool-icon"><Icon size={24} /></div>
            <div>
              <span className="eyebrow">{open.category.toUpperCase()}</span>
              <h1>{open.name}</h1>
              <p>{open.description}</p>
            </div>
          </div>
          <button
            type="button"
            className={`secondary-button fav-toggle ${isFav ? "on" : ""}`}
            aria-pressed={isFav}
            onClick={() => toggleFavorite(open.id)}
          >
            <Star size={16} fill={isFav ? "currentColor" : "none"} />
            {isFav ? "Favorited" : "Favorite"}
          </button>
        </div>

        <Tool />
      </main>
    );
  }

  const renderCards = (list) => (
    <div className="tool-grid">
      {list.map((t) => (
        <ToolCard key={t.id} tool={t} favorite={favorites.includes(t.id)} onOpen={openTool} onToggleFavorite={toggleFavorite} />
      ))}
    </div>
  );

  return (
    <main className="page-content">
      <div className="page-title">
        <span className="eyebrow">UTILITIES</span>
        <h1>Quick Tools</h1>
        <p>Small utilities for everyday work. Everything runs in your browser.</p>
      </div>

      <ToolSearch value={query} onChange={setQuery} />

      <div className="chip-row" role="group" aria-label="Filter by category">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} type="button" className={`chip ${category === c ? "on" : ""}`} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      {!filtering && favorites.length > 0 && (
        <section className="tool-section">
          <h3><Star size={15} /> Favorites</h3>
          {renderCards(favorites.map(byId))}
        </section>
      )}

      {!filtering && recent.length > 0 && (
        <section className="tool-section">
          <h3><Clock3 size={15} /> Recently used</h3>
          {renderCards(recent.map(byId))}
        </section>
      )}

      <section className="tool-section">
        <h3>{filtering ? `Results (${visible.length})` : "All tools"}</h3>
        {visible.length === 0 ? (
          <div className="empty-state">
            <SearchX size={26} />
            <strong>No tools found</strong>
            <span>Try a different search or category.</span>
            <button type="button" className="secondary-button" onClick={() => { setQuery(""); setCategory("All"); }}>
              Clear filters
            </button>
          </div>
        ) : (
          renderCards(visible)
        )}
      </section>

      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Quick Tools · Runs locally</span>
      </footer>
    </main>
  );
}
