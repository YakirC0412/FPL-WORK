// A very small driver for the Chrome or Edge already installed (no downloads).
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const CANDIDATES = [
  process.env.QA_BROWSER,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
];

export async function launchBrowser() {
  const executable = CANDIDATES.find(candidate => candidate && existsSync(candidate));
  if (!executable) throw new Error("Chrome or Edge was not found. Set QA_BROWSER to its full path.");
  if (typeof WebSocket === "undefined") throw new Error("Browser checks need Node.js 22 or newer.");
  // A throwaway profile, so the checks never touch your own browser data.
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), "fpl-qa-"));
  const child = spawn(executable, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank"]);
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The browser did not start in time.")), 20000);
    let output = "";
    child.stderr.on("data", chunk => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
    child.on("error", reject);
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error("Could not connect to the browser.")); });
  let nextId = 0;
  const pending = new Map();
  const listeners = new Set();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const request = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) request?.reject(new Error(message.error.message));
      else request?.resolve(message.result);
    } else listeners.forEach(listener => listener(message));
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  async function newPage({ width = 1366, height = 768 } = {}) {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const problems = [];
    listeners.add(message => {
      if (message.sessionId !== sessionId) return;
      const { method, params } = message;
      if (method === "Runtime.exceptionThrown") problems.push(`Error: ${(params.exceptionDetails.exception?.description || params.exceptionDetails.text).split("\n")[0]}`);
      if (method === "Network.responseReceived" && params.response.status >= 400 && !params.response.url.endsWith("favicon.ico")) problems.push(`HTTP ${params.response.status}: ${params.response.url}`);
      if (method === "Page.javascriptDialogOpening") call("Page.handleJavaScriptDialog", { accept: true });
    });
    await call("Runtime.enable");
    await call("Network.enable");
    await call("Page.enable");
    const resize = (w, h) => call("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    await resize(width, height);

    const evaluate = async expression => {
      const result = await call("Runtime.evaluate", { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description?.split("\n")[0] || "Page script failed");
      return result.result.value;
    };
    const waitFor = async (condition, label, timeout = 45000) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        try { if (await evaluate(`return Boolean(${condition});`)) return; } catch {}
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      throw new Error(`Timed out waiting for ${label}`);
    };
    const goto = async url => {
      await call("Page.navigate", { url });
      await waitFor(`location.href.startsWith(${JSON.stringify(url.split("?")[0])}) && document.readyState === "complete"`, url);
    };
    const screenshot = async file => fs.writeFile(file, Buffer.from((await call("Page.captureScreenshot", { format: "png" })).data, "base64"));
    // Real key presses, for keyboard checks. Names follow KeyboardEvent.key ("Tab", "Enter", "Escape", "ArrowDown").
    const press = async (key, { shift = false } = {}) => {
      const codes = { Tab: 9, Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 };
      const base = { key, code: key, windowsVirtualKeyCode: codes[key] || 0, modifiers: shift ? 8 : 0 };
      await call("Input.dispatchKeyEvent", { type: "keyDown", ...base, text: key === "Enter" ? "\r" : undefined});
      await call("Input.dispatchKeyEvent", { type: "keyUp", ...base });
    };
    const type = text => call("Input.insertText", { text });
    // PNG (base64) of a page region, rendered by the browser itself; used as the reference picture.
    const capture = async clip => (await call("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: true })).data;
    return { evaluate, waitFor, goto, resize, screenshot, press, type, capture, problems };
  }

  async function close() {
    try { await send("Browser.close"); } catch {}
    child.kill();
    await new Promise(resolve => setTimeout(resolve, 500));
    await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
  }

  return { newPage, close };
}
