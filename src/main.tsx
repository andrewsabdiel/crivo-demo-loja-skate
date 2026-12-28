import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/sofia-sans-extra-condensed/700-italic.css";
import "@fontsource/sofia-sans-extra-condensed/800-italic.css";
import "@fontsource/sofia-sans-extra-condensed/800.css";
import "@fontsource-variable/schibsted-grotesk/index.css";
import "./estilos/tokens.css";
import "./estilos/base.css";
import "./rolagem.ts";
import { App } from "./App.tsx";

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
