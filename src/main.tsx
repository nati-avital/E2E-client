import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initSync } from "./sync";
import "./styles/shell.css";
import "./styles/app.css";
import "./styles/themes.css";

initSync();

// עבודה בלי רשת: רק בגרסה המפורסמת, כדי לא להפריע לפיתוח
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => void navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
