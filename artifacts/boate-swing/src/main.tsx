import { createRoot } from "react-dom/client";
import { setBaseUrl } from "@workspace/api-client-react";
import App from "./App";
import "./index.css";

const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (apiBase) {
  setBaseUrl(apiBase);
}

// Golpe do “site dentro de site” (clickjacking): se outro endereço abrir este site num quadro,
// nada é exibido. O GitHub Pages não permite o cabeçalho que faria isso.
const framedByOther = (() => {
  if (window.top === window.self) return false;
  try {
    return window.top!.location.origin !== window.location.origin;
  } catch {
    return true;
  }
})();

if (framedByOther) {
  const link = document.createElement("a");
  link.href = window.location.href;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Abrir o site da Mix Club";
  document.getElementById("root")!.replaceChildren(link);
} else {
  createRoot(document.getElementById("root")!).render(<App />);
}
