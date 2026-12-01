import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ToastProvider } from "../../index";
import { Top3Page } from "./Top3Page";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider><Top3Page /></ToastProvider>
  </StrictMode>
);
