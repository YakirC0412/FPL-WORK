window.FPL_RUNTIME_CONFIG = window.FPL_RUNTIME_CONFIG || {
  // The published site reads FPL data through the deployed Cloudflare Worker
  // (worker/fpl-api-proxy). Local development leaves this empty and uses the
  // same-origin /api/fpl endpoint from scripts/fpl/dev-live-server.mjs.
  fplProxyUrl: ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? ""
    : "https://fpl-graphics-api.fpl-studio.workers.dev/"
};
