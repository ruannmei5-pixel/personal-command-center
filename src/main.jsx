import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { runMigrations } from "./services/storage/storageService";
import "./index.css";
import "./styles/base.css";
import "./styles/settings.css";
import "./styles/quick-tools.css";

runMigrations();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
