import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ToastProvider } from "./index";
import { Gallery } from "./gallery/Gallery";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider><Gallery /></ToastProvider>
  </StrictMode>
);
