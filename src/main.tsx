import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initSync } from "./sync";
import "./styles/shell.css";
import "./styles/app.css";
import "./styles/themes.css";

initSync();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
