import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The React interface lives in ui/: the design system, its gallery, and the pages rebuilt on it
// (Phase 5, one at a time). A rebuilt page sits at ui/app/<name>.html, the same address as the
// page it replaces. The published site is still assembled by scripts/build/build-site.mjs.
export default defineConfig({
  root: "ui",
  publicDir: "../public", // the same assets the published site serves
  base: "./",
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5173, strictPort: false },
  build: {
    outDir: "../dist-ui", emptyOutDir: true, sourcemap: false,
    rollupOptions: {
      input: {
        gallery: resolve(__dirname, "ui/index.html")
        // Rebuilt pages are added here as ui/app/<name>.html, one per page.
      }
    }
  }
});
