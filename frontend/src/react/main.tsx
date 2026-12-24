import { createRoot } from "react-dom/client";
import { TooltipLayer } from "@/react/components/ui/tooltip";
import { applyInitialAppearance } from "@/react/lib/utils";
import { App } from "@/react/App";
import "@/react/styles/globals.css";

document.addEventListener(
  "contextmenu",
  (event) => {
    event.preventDefault();
  },
  { capture: true },
);

const rootEl = document.getElementById("app");
if (rootEl) {
  applyInitialAppearance();
  rootEl.replaceChildren();
  rootEl.classList.add("react-root");
  createRoot(rootEl).render(
    <>
      <App />
      <TooltipLayer />
    </>,
  );
}
