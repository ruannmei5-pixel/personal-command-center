import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { runMigrations } from "./services/storage/migrations/index.js";
import "./index.css";
import "./styles/base.css";
import "./styles/phase6-4-responsive.css"; // CCFS_PHASE_6_4_RESPONSIVE
import "./styles/settings.css";
import "./styles/quick-tools.css";
import "./styles/feedback.css";
import "./pwa/pwa.css";
import "./styles/phase6-4-mobile-hotfix.css"; // CCFS_PHASE_6_4_1_HOTFIX
import { registerPwa } from "./pwa/registerPwa.js";
import { registerSkipLink } from "./pwa/skipLink.js";

// Schema migration runs once, before anything reads stored data. It never throws: the result is shown by the app.
const migration = runMigrations();
registerPwa();
registerSkipLink();
if (migration.status === "failed") console.error("Storage migration failed:", migration);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App startup={{ migration }} />
  </React.StrictMode>
);
