function QuickToolsPage({ settings = {} }) {
  // null = tool directory, otherwise the selected tool is shown in focus mode.
  const [activeId, setActiveId] = useState(null);
  const activeTool = TOOLS.find((tool) => tool.id === activeId) ?? null;
  const durations = {
    focus: settings.pomodoroFocus,
    short: settings.pomodoroShort,
    long: settings.pomodoroLong,
  };

  useEffect(() => {
    if (!activeTool) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.stopPropagation();
        setActiveId(null);
      }
    };
    // Escape closes the tool focus view.
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeTool]);

  const ActiveComponent = activeTool?.Component;

  return (
    <main className="page-content qtfs-directory">
      <div className="page-title">
        <span className="eyebrow">UTILITIES</span>
        <h1>Quick Tools</h1>
        <p>Pilih salah satu tool untuk membukanya dalam tampilan fokus.</p>
      </div>

      {GROUPS.map((group) => (
        <section className="tool-group" key={group}>
          <div className="tool-group-label">{group.toUpperCase()}</div>
          <div className="qtfs-directory-grid">
            {TOOLS.filter((tool) => tool.group === group).map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  type="button"
                  key={tool.id}
                  className="qtfs-directory-card"
                  onClick={() => setActiveId(tool.id)}
                  aria-label={`Open ${tool.name}`}
                >
                  <span className="qtfs-directory-icon"><Icon size={22} /></span>
                  <strong>{tool.name}</strong>
                  <small>{tool.description}</small>
                  <span className="qtfs-open-label">Open tool →</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {activeTool && (
        <div className="qtfs-tool-overlay" role="dialog" aria-modal="true" aria-label={activeTool.name}>
          <header className="qtfs-tool-header">
            <div className="qtfs-tool-heading">
              <span className="eyebrow">{activeTool.group} / FOCUS MODE</span>
              <h1>{activeTool.name}</h1>
              <p>{activeTool.description}</p>
            </div>
            <button className="qtfs-close" type="button" onClick={() => setActiveId(null)} aria-label="Close tool and return to Quick Tools">
              <span aria-hidden="true">✕</span> Close tool
            </button>
          </header>
          <section className="qtfs-tool-content">
            <ActiveComponent key={activeTool.id} durations={durations} />
          </section>
        </div>
      )}

      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Quick Tools · Focus Mode</span>
      </footer>
    </main>
  );
}

export default QuickToolsPage;
