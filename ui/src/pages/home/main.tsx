import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ToastProvider } from "../../index";
import { HomePage } from "./HomePage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider><HomePage /></ToastProvider>
  </StrictMode>
);
