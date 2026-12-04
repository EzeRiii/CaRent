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

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);