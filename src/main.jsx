import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import AuthProvider from "./context/AuthProvider.jsx";
import App from "./App.jsx";
import { applyMotionPreference } from "./utils/motionPreference";

import "./styles/reset.css";
import "./styles/variables.css";
import "./styles/global.css";

applyMotionPreference(); // before the first paint, so "Reduce animations" holds from the start

// After a new deploy, a tab that was already open asks for page files that no longer exist.
// Reload once to pick up the new version (but not over and over if something else is wrong).
const RELOAD_KEY = "carent.reloadedForUpdate";
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
  if (Date.now() - last < 10_000) return;
  event.preventDefault();
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  window.location.reload();
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);