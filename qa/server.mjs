// The local admin panel: `npm run admin`. It listens on this computer only.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { RULES } from "./rules.mjs";
import { AGENTS, LEAD } from "./agents.mjs";
import { ROOT, REPORTS, runScan, manualResults } from "./runner.mjs";

const PANEL = path.join(ROOT, "qa/panel");
const FILES = { "/": ["index.html", "text/html"], "/panel.js": ["panel.js", "text/javascript"], "/panel.css": ["panel.css", "text/css"] };
const MODELS = new Set(["sonnet", "opus", "haiku"]);

export function createAdminServer({ scan = runScan } = {}) {
  // A new secret on every start; without it the API answers nothing.
  const token = randomBytes(24).toString("hex");
  const listeners = new Set();
  let events = [];
  let active = null;

  const publish = (type, data) => {
    const message = `data: ${JSON.stringify({ type, data })}\n\n`;
    events.push(message);
    listeners.forEach(response => response.write(message));
  };

  const latestReport = async () => {
    try {
      const runs = (await fs.readdir(REPORTS, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
      for (const run of runs.reverse()) {
        try { return JSON.parse(await fs.readFile(path.join(REPORTS, run, "report.json"), "utf8")); } catch {}
      }
    } catch {}
    return null;
  };

  const body = request => new Promise((resolve, reject) => {
    let text = "";
    request.on("data", chunk => { text += chunk; if (text.length > 10000) request.destroy(); });
    request.on("end", () => { try { resolve(JSON.parse(text || "{}")); } catch (error) { reject(error); } });
  });

  const server = http.createServer(async (request, response) => {
    const send = (status, value) => {
      response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(JSON.stringify(value));
    };
    try {
      const { port } = server.address();
      const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
      // Blocks other websites (and DNS rebinding) from talking to the panel.
      if (!hosts.includes(request.headers.host)) return send(403, { error: "Wrong host." });
      if (request.headers.origin && !hosts.map(host => `http://${host}`).includes(request.headers.origin)) return send(403, { error: "Wrong origin." });
      const url = new URL(request.url, `http://${request.headers.host}`);

      if (request.method === "GET" && FILES[url.pathname]) {
        const [file, type] = FILES[url.pathname];
        response.writeHead(200, {
          "content-type": `${type}; charset=utf-8`, "cache-control": "no-store",
          "content-security-policy": "default-src 'self'; frame-ancestors 'none'", "referrer-policy": "no-referrer"
        });
        return response.end(await fs.readFile(path.join(PANEL, file)));
      }
      if ((request.headers["x-qa-token"] || url.searchParams.get("token")) !== token) return send(401, { error: "Open the panel with the link printed in the terminal." });

      if (request.method === "GET" && url.pathname === "/api/state") {
        return send(200, { rules: RULES, agents: [...AGENTS, LEAD].map(({ id, title }) => ({ id, title })), running: Boolean(active), report: await latestReport(), manual: await manualResults() });
      }
      if (request.method === "GET" && url.pathname === "/api/events") {
        response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
        events.forEach(message => response.write(message));
        listeners.add(response);
        request.on("close", () => listeners.delete(response));
        return;
      }
      if (request.method !== "POST") return send(404, { error: "Not found." });
      const input = await body(request);

      if (url.pathname === "/api/scan") {
        if (active) return send(409, { error: "A scan is already running." });
        const controller = new AbortController();
        active = controller;
        events = [];
        scan({ useAgents: input.useAgents === true, model: MODELS.has(input.model) ? input.model : "sonnet", emit: publish, signal: controller.signal })
          .catch(error => publish("failed", { message: error.message }))
          .finally(() => { active = null; });
        return send(202, { started: true });
      }
      if (url.pathname === "/api/cancel") {
        active?.abort();
        return send(200, { cancelled: Boolean(active) });
      }
      if (url.pathname === "/api/manual") {
        if (!RULES.some(rule => rule.id === input.ruleId && rule.type === "manual") || !["pass", "fail", "not_run"].includes(input.status)) return send(400, { error: "Unknown rule or status." });
        const saved = await manualResults();
        if (input.status === "not_run") delete saved[input.ruleId];
        else {
          const { execFileSync } = await import("node:child_process");
          saved[input.ruleId] = {
            status: input.status, note: String(input.note || "").slice(0, 300), date: new Date().toISOString(),
            commit: execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT }).toString().trim()
          };
        }
        await fs.mkdir(REPORTS, { recursive: true });
        await fs.writeFile(path.join(REPORTS, "manual.json"), JSON.stringify(saved, null, 2));
        return send(200, { manual: saved });
      }
      return send(404, { error: "Not found." });
    } catch (error) {
      if (!response.headersSent) send(500, { error: error.message });
    }
  });

  return { server, token };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const port = Number(process.env.QA_PORT || 4180);
  const { server, token } = createAdminServer();
  server.on("error", error => {
    console.error(error.code === "EADDRINUSE" ? `Port ${port} is busy. Is the panel already open? Or set QA_PORT.` : error.message);
    process.exit(1);
  });
  server.listen(port, "127.0.0.1", () => {
    // The token travels after "#", which browsers never send to any server or log.
    const link = `http://127.0.0.1:${port}/#${token}`;
    console.log(`QA admin panel (this computer only):\n  ${link}\nPress Ctrl+C to stop.`);
    if (process.platform === "win32" && !process.env.QA_NO_OPEN) spawn("cmd", ["/c", "start", "", link], { detached: true, stdio: "ignore" }).unref();
  });
}
