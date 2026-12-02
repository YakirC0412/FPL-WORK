import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOUNTS, REBUILT } from "../lib/site-layout.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = Number(process.env.PORT || 4174);
// Only this computer can reach the server. Set HOST=0.0.0.0 to test from a phone on the same network.
const HOST = process.env.HOST || "127.0.0.1";
// Only website folders are served (see scripts/lib/site-layout.mjs); .git, imports/, exports/ and the rest stay private.
// Rebuilt pages come from dist-ui/ (run `npm run build:ui` after changing ui/).
const SERVED = [...MOUNTS, { dir: REBUILT.dir, url: "" }];
const FPL_API = "https://fantasy.premierleague.com/api";
const ALLOWED_PATHS = [
  /^\/bootstrap-static\/$/,
  /^\/fixtures\/$/,
  /^\/event\/\d+\/live\/$/,
  /^\/leagues-classic\/\d+\/standings\/$/,
  /^\/entry\/\d+\/event\/\d+\/picks\/$/,
  /^\/entry\/\d+\/transfers\/$/
];
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
};

function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

async function proxyFpl(requestUrl, response) {
  const apiPath = requestUrl.searchParams.get("path") || "";
  let parsedPath;
  let target;
  try {
    if (!apiPath.startsWith("/") || apiPath.includes("://")) throw new Error("Invalid path");
    parsedPath = new URL(apiPath, "https://fpl-proxy.invalid");
    target = new URL(`${FPL_API}${parsedPath.pathname}${parsedPath.search}`);
  } catch {
    sendJson(response, 400, { error: "Invalid FPL path." });
    return;
  }
  if (!ALLOWED_PATHS.some(pattern => pattern.test(parsedPath.pathname))) {
    sendJson(response, 400, { error: "This FPL endpoint is not allowed." });
    return;
  }
  try {
    const upstream = await fetch(target, { headers: { Accept: "application/json", "User-Agent": "FPL-Graphics-Studio-Local/2.0" } });
    const body = Buffer.from(await upstream.arrayBuffer());
    response.writeHead(upstream.status, {
      "Content-Type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    response.end(body);
  } catch (error) {
    sendJson(response, 502, { error: `FPL request failed: ${error.message}` });
  }
}

async function serveFile(requestUrl, response) {
  let decoded;
  try {
    decoded = decodeURIComponent(requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }
  let relative = path.posix.normalize(decoded).replace(/^[/]+/, "");
  relative = REBUILT.root[relative] ?? relative; // the home page is built as home.html and published as index.html
  if (relative.includes(String.fromCharCode(92)) || relative.split("/").some(segment => segment.startsWith("."))) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  for (const mount of SERVED) {
    const prefix = mount.url ? `${mount.url}/` : "";
    if (!relative.startsWith(prefix)) continue;
    const base = path.resolve(ROOT, mount.dir);
    const absolute = path.resolve(base, relative.slice(prefix.length));
    if (!absolute.startsWith(`${base}${path.sep}`)) continue;
    try {
      const body = await fs.readFile(absolute);
      response.writeHead(200, { "Content-Type": MIME[path.extname(absolute).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
      response.end(body);
      return;
    } catch {}
  }
  response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("Not found");
}

const server = http.createServer(async (request, response) => {
  let requestUrl;
  try {
    requestUrl = new URL(request.url, `http://localhost:${PORT}`);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }
  if (requestUrl.pathname === "/api/fpl") return proxyFpl(requestUrl, response);
  return serveFile(requestUrl, response);
});

server.listen(PORT, HOST, () => {
  console.log(`FPL Graphics Studio: http://localhost:${PORT}/app/gameweek-data-v2.html`);
});
