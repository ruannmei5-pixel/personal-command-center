import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { runMigrations } from "./services/storage/storageService";
import "./index.css";
import "./styles/base.css";
import "./styles/settings.css";

runMigrations();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
