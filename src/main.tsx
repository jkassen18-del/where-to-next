import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/apple/tokens.css";
import "./styles/apple/typography.css";
import "./styles/apple/components.css";
import "./styles/apple/animations.css";
import "./styles/wtn-theme.css";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      console.warn("WTN offline shell registration failed", error);
    });
  });
}
