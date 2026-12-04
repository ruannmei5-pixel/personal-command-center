import {
  Command,
} from "lucide-react";

function ComingSoon({ page }) {
  const descriptions = {
    Notes: "Capture ideas and organize your knowledge.",
    Calendar: "Plan your schedule and upcoming activities.",
    "AI Assistant": "Your intelligent assistant will live here.",
    "Quick Tools": "Access productivity and network utilities.",
    Settings: "Customize your personal workspace.",
  };

  return (
    <main className="placeholder-page">
      <div className="placeholder-icon">
        <Command size={30} />
      </div>

      <span className="eyebrow">WORKSPACE MODULE</span>
      <h1>{page}</h1>
      <p>{descriptions[page] || "Coming soon."}</p>

      <span className="coming-label">
        COMING IN THE NEXT PHASE
      </span>
    </main>
  );
}

export default ComingSoon;
