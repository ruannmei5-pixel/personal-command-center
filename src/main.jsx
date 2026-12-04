import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { runMigrations } from "./services/storage/migrations/index.js";
import "./index.css";
import "./styles/base.css";
import "./styles/settings.css";
import "./styles/quick-tools.css";
import "./styles/feedback.css";

// Schema migration runs once, before anything reads stored data. It never throws: the result is shown by the app.
const migration = runMigrations();
if (migration.status === "failed") console.error("Storage migration failed:", migration);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App startup={{ migration }} />
  </React.StrictMode>
);
