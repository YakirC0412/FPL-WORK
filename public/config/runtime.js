// The published site reads FPL data through the deployed Cloudflare Worker (worker/fpl-api-proxy).
// When the studio runs on this computer, or is opened from a phone on the same home network
// (an address like 192.168.x.x or 10.x.x.x), it uses the same-origin /api/fpl endpoint of
// scripts/fpl/dev-live-server.mjs instead, because the Worker only answers the published site.
(function () {
  var host = window.location.hostname;
  var local = host === "localhost" || host === "127.0.0.1" ||
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host);
  window.FPL_RUNTIME_CONFIG = window.FPL_RUNTIME_CONFIG || {
    fplProxyUrl: local ? "" : "https://fpl-graphics-api.fpl-studio.workers.dev/"
  };
})();
