import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// The React interface lives in ui/: the design system, its gallery, and the pages rebuilt on it
// (Phase 5, one at a time). A rebuilt page keeps the address of the page it replaces. The published
// site is still assembled by scripts/build/build-site.mjs, which copies the built pages from dist-ui/.

// The FPL calculations live in core/ and are published as assets/fpl-live-*.js. While designing,
// serve them from the same address so rebuilt pages find them.
const serveCore = (): Plugin => ({
  name: "serve-core-assets",
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const match = request.url?.match(/^\/assets\/(fpl-live-[a-z]+\.js)(?:\?.*)?$/);
      if (!match) return next();
      try {
        const body = await readFile(resolve(__dirname, "core", match[1]!));
        response.setHeader("content-type", "text/javascript; charset=utf-8");
        response.end(body);
      } catch { next(); }
    });
  }
});

export default defineConfig({
  root: "ui",
  publicDir: "../public", // the same assets the published site serves
  base: "./",
  plugins: [react(), serveCore()],
  server: { host: "127.0.0.1", port: 5173, strictPort: false },
  build: {
    outDir: "../dist-ui", emptyOutDir: true, sourcemap: false,
    rollupOptions: {
      input: {
        gallery: resolve(__dirname, "ui/index.html"),
        home: resolve(__dirname, "ui/home.html")
      }
    }
  }
});
