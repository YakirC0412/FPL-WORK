// Compares two poster export libraries against Chrome's own rendering of the same poster.
//   html2canvas   - used by the current pages (loaded from a CDN)
//   html-to-image - installed from npm, bundled with the site
// Run: node qa/trials/export-trial.mjs
// Only Chrome can be tested here. Safari and phones need a person (rules DEV-01 to DEV-03).
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchBrowser } from "../checks/chrome.mjs";
import { startSite } from "../checks/browser.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const REPEATS = 8;
const library = await fs.readFile(path.join(ROOT, "node_modules/html-to-image/dist/html-to-image.js"), "utf8");

// Draws the poster off screen exactly the way the current pages do, then runs one engine.
const ENGINES = `
  window.__mount = () => {
    document.querySelectorAll("#__trial").forEach(node => node.remove());
    const mount = document.createElement("div");
    mount.id = "__trial";
    Object.assign(mount.style, { position: "fixed", left: "0", top: "0", width: "1080px", height: "1350px", overflow: "hidden", zIndex: "2147483000", background: "#000" });
    const copy = document.getElementById("poster").cloneNode(true);
    copy.id = "posterExport";
    Object.assign(copy.style, { width: "1080px", height: "1350px", maxWidth: "none", transform: "none", margin: "0" });
    mount.appendChild(copy);
    document.body.appendChild(mount);
    return copy;
  };
  window.__ready = async copy => {
    await document.fonts.ready;
    await Promise.all([...copy.querySelectorAll("img")].map(i => i.complete && i.naturalWidth ? i.decode().catch(() => {}) : new Promise(r => { i.onload = i.onerror = r; })));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
  window.__run = async engine => {
    const copy = __mount();
    await __ready(copy);
    const started = performance.now();
    const canvas = engine === "html2canvas"
      ? await html2canvas(copy, { width: 1080, height: 1350, scale: 3, backgroundColor: null, useCORS: true, allowTaint: false, logging: false, scrollX: 0, scrollY: 0, windowWidth: 1080, windowHeight: 1350 })
      : await htmlToImage.toCanvas(copy, { width: 1080, height: 1350, pixelRatio: 3, cacheBust: false });
    const ms = Math.round(performance.now() - started);
    document.getElementById("__trial").remove();
    window.__last = canvas;
    return { width: canvas.width, height: canvas.height, ms };
  };
  // How far the last export is from the reference picture (a PNG from Chrome itself).
  window.__compare = async reference => {
    const image = new Image();
    await new Promise(resolve => { image.onload = resolve; image.src = "data:image/png;base64," + reference; });
    const size = [image.naturalWidth, image.naturalHeight];
    const a = document.createElement("canvas"); a.width = size[0]; a.height = size[1];
    const b = document.createElement("canvas"); b.width = size[0]; b.height = size[1];
    const x = a.getContext("2d", { willReadFrequently: true }), y = b.getContext("2d", { willReadFrequently: true });
    x.drawImage(image, 0, 0); y.drawImage(__last, 0, 0, size[0], size[1]);
    const p = x.getImageData(0, 0, size[0], size[1]).data, q = y.getImageData(0, 0, size[0], size[1]).data;
    let total = 0, off = 0, blank = 0, count = p.length / 4;
    for (let i = 0; i < p.length; i += 4) {
      const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]));
      total += (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3;
      if (d > 32) off++;
      if (q[i + 3] === 0) blank++;
    }
    return { meanDiff: +(total / count).toFixed(2), differentPct: +(off / count * 100).toFixed(2), transparentPct: +(blank / count * 100).toFixed(2) };
  };`;

const site = await startSite(path.join(ROOT, "dist"));
const browser = await launchBrowser();
const rows = [];
try {
  for (const [name, url, ready] of [
    ["Gameweek Data", "/app/gameweek-data-v2.html", async page => {
      await page.evaluate(`document.querySelector("#guestNameInput").value = "QA"; document.querySelector("#guestAccessForm").requestSubmit();`);
      await page.waitFor(`!document.querySelector("#leagueLoadPanel").classList.contains("auth-locked")`, "guest entry");
      await page.evaluate(`document.querySelector("#leagueIdInput").value = "1"; document.querySelector("#leagueSetupForm").requestSubmit();`);
      await page.waitFor(`!document.querySelector("#productChoice").hidden`, "league");
      await page.evaluate(`document.querySelector("#openGameweekData").click();`);
      await page.waitFor(`document.querySelectorAll("#poster .captain-row").length`, "poster");
      await page.evaluate(`openAiStatsSelector(); await new Promise(r => setTimeout(r, 400)); document.querySelector("[data-apply-ai-stats]").click();`);
    }],
    ["Gameweek Summary", "/app/gameweek-recap-v2.html?league=1", async page => {
      await page.waitFor(`document.querySelector("#recapImportStatus").classList.contains("success") && document.querySelector("#workspaceLoading").hidden`, "summary");
      await page.evaluate(`state.showSpicy = false; renderPoster();`);
    }]
  ]) {
    for (const theme of ["champions", "plain", "ice", "emerald"]) {
      const page = await browser.newPage({ width: 1366, height: 900 });
      await page.goto(`${site.base}${url}`);
      await ready(page);
      await page.evaluate(`state.palette = ${JSON.stringify(theme)}; (typeof renderPoster === "function") && renderPoster(); await new Promise(r => setTimeout(r, 400));`);
      await page.evaluate(library);
      await page.evaluate(ENGINES);
      const copy = await page.evaluate(`const c = __mount(); await __ready(c); return true;`);
      // Reference: Chrome's own picture of the poster at 3x.
      const reference = await page.capture({ x: 0, y: 0, width: 1080, height: 1350, scale: 3 });
      await page.evaluate(`document.getElementById("__trial").remove();`);
      for (const engine of ["html2canvas", "html-to-image"]) {
        const sizes = new Set(), times = [];
        let failures = 0, quality = null;
        for (let i = 0; i < REPEATS; i++) {
          try {
            const r = await page.evaluate(`return await __run(${JSON.stringify(engine)});`);
            sizes.add(`${r.width}x${r.height}`); times.push(r.ms);
            if (i === 0) quality = await page.evaluate(`return await __compare(${JSON.stringify(reference)});`);
          } catch { failures++; }
        }
        rows.push({ poster: name, theme, engine, sizes: [...sizes].join(","), failures, medianMs: times.sort((a, b) => a - b)[Math.floor(times.length / 2)], ...quality });
        console.log(rows.at(-1));
      }
      page.problems.length = 0;
    }
  }
} finally {
  await browser.close();
  site.close();
}

const summary = engine => {
  const own = rows.filter(row => row.engine === engine);
  const avg = key => +(own.reduce((sum, row) => sum + (row[key] || 0), 0) / own.length).toFixed(2);
  return { engine, runs: own.length * REPEATS, failures: own.reduce((s, r) => s + r.failures, 0), allExactSize: own.every(r => r.sizes === "3240x4050"), meanDiff: avg("meanDiff"), differentPct: avg("differentPct"), transparentPct: avg("transparentPct"), medianMs: avg("medianMs") };
};
console.log("\nSummary");
console.table([summary("html2canvas"), summary("html-to-image")]);
await fs.mkdir(path.join(ROOT, "qa/reports"), { recursive: true });
await fs.writeFile(path.join(ROOT, "qa/reports/export-trial.json"), JSON.stringify({ at: new Date().toISOString(), rows }, null, 2));
