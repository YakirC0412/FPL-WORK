// Checks the React design system (ui/): colour contrast, sizes, keyboard use, dialogs,
// text fitting, export size and the editor layout at each screen width.
// Needs the npm packages (`npm install`); without them these rules show as "not run".
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { promisify } from "node:util";
import { launchBrowser } from "./chrome.mjs";

const run = promisify(execFile);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };
const IDS = ["AG-09", "DS-01", "DS-02", "DS-03", "DS-04", "DS-05", "DS-06", "DS-07", "RB-01"];

export async function runDesignSystemChecks(root, report, log) {
  if (!existsSync(path.join(root, "node_modules/vite"))) {
    for (const id of IDS) report(id, { status: "not_run", evidence: ["Run `npm install` first."] });
    return;
  }
  // Run the tools directly with Node, so no shell is involved.
  const tsc = path.join(root, "node_modules/typescript/bin/tsc");
  const vite = path.join(root, "node_modules/vite/bin/vite.js");
  const opts = { cwd: root, maxBuffer: 20e6 };

  log("Design system: TypeScript and build");
  try { await run(process.execPath, [tsc, "--noEmit"], opts); report("AG-09", { status: "pass", evidence: [] }); }
  catch (error) { report("AG-09", { status: "fail", evidence: String(error.stdout || error.message).split("\n").filter(Boolean).slice(0, 8) }); }
  try { await run(process.execPath, [vite, "build"], opts); }
  catch (error) {
    for (const id of IDS.slice(1)) report(id, { status: "not_run", evidence: ["The design system did not build."] });
    return;
  }

  const dist = path.join(root, "dist-ui");
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const file = path.join(dist, url.pathname === "/" ? "index.html" : path.posix.normalize(decodeURIComponent(url.pathname)));
    try {
      const body = await fs.readFile(file);
      response.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
      response.end(body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const outcomes = new Map(IDS.slice(1).map(id => [id, []]));
  const check = (id, ok, detail = "") => outcomes.get(id).push({ ok, detail });
  let browser;
  try {
    log("Design system: keyboard, contrast, layout");
    browser = await launchBrowser();
    const page = await browser.newPage({ width: 1366, height: 900 });
    await page.goto(`${base}/#/components`);
    await page.waitFor(`document.querySelector(".fs-button")`, "the gallery");

    const contrast = await page.evaluate(`
      const probe = document.createElement("span"); document.body.append(probe);
      const rgb = value => { probe.style.color = value; return getComputedStyle(probe).color.match(/[\\d.]+/g).slice(0, 4).map(Number); };
      const token = name => getComputedStyle(document.documentElement).getPropertyValue("--color-" + name).trim();
      const flat = (fg, bg) => { const a = fg[3] ?? 1; return [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a)); };
      const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const pairs = [];
      for (const fg of ["text", "text-muted", "text-subtle", "accent", "success", "warning", "danger", "info"])
        for (const bg of ["bg", "chrome", "surface", "surface-raised", "surface-hover"]) pairs.push([fg + " on " + bg, ratio(rgb(token(fg)), rgb(token(bg)))]);
      pairs.push(["dark text on gold", ratio(rgb(token("text-on-accent")), rgb(token("accent")))]);
      pairs.push(["gold on selected", ratio(rgb(token("accent")), flat(rgb(token("accent-soft")), rgb(token("surface"))))]);
      probe.remove();
      return pairs;`);
    const weak = contrast.filter(([, value]) => value < 4.5);
    check("DS-01", weak.length === 0, weak.map(([name, value]) => `${name} ${value.toFixed(2)}`).join(", "));

    const sizes = await page.evaluate(`
      const tiny = [...document.querySelectorAll("body *")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12 && !e.closest(".fs-poster"));
      return { tiny: tiny.length, minInput: Math.min(...[...document.querySelectorAll(".fs-input")].map(e => parseFloat(getComputedStyle(e).fontSize))), height: document.querySelector(".fs-button:not(.fs-button--compact)").getBoundingClientRect().height };`);
    check("DS-02", sizes.tiny === 0, `${sizes.tiny} text elements under 12px`);
    check("DS-02", sizes.minInput >= 16, `inputs ${sizes.minInput}px`);
    check("DS-02", sizes.height >= 44, `buttons ${sizes.height}px tall`);

    await page.evaluate(`const i = document.querySelector('[role=combobox]'); i.scrollIntoView({block:"center"}); i.focus(); i.select();`);
    await page.type("Ha");
    await new Promise(resolve => setTimeout(resolve, 300));
    const open = await page.evaluate(`const i = document.querySelector('[role=combobox]'); const l = document.getElementById(i.getAttribute('aria-controls')); return { expanded: i.getAttribute('aria-expanded'), shown: l.matches(':popover-open'), options: l.querySelectorAll('[role=option]').length };`);
    check("DS-03", open.expanded === "true" && open.shown && open.options >= 1, "list did not open in the top layer");
    await page.press("Enter");
    await new Promise(resolve => setTimeout(resolve, 200));
    check("DS-03", (await page.evaluate(`return document.querySelector('[role=combobox]').value;`)) === "Haaland", "Enter did not choose the option");

    await page.evaluate(`const b = [...document.querySelectorAll("button")].find(b => b.textContent === "Open dialog"); b.scrollIntoView({block:"center"}); b.focus();`);
    await page.press("Enter");
    await new Promise(resolve => setTimeout(resolve, 400));
    const dialog = await page.evaluate(`const d = document.querySelector("dialog[open]"); return { open: Boolean(d), inside: d?.contains(document.activeElement), modal: d?.matches(":modal") };`);
    check("DS-04", dialog.open && dialog.inside && dialog.modal, "dialog is not a modal with focus inside");
    let escaped = false;
    for (let i = 0; i < 25 && !escaped; i++) {
      await page.press("Tab");
      escaped = !(await page.evaluate(`const a = document.activeElement; return a === document.body || document.querySelector("dialog[open]").contains(a);`));
    }
    check("DS-04", !escaped, "Tab moved focus out of the dialog");
    await page.evaluate(`document.querySelector("dialog[open] .fs-button--primary").click();`);
    await new Promise(resolve => setTimeout(resolve, 500));
    check("DS-04", (await page.evaluate(`const t = document.querySelector(".fs-toast"); if (!t) return false; const r = t.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(".fs-toast") === t;`)) === true, "toast is covered by the dialog");
    if (!(await page.evaluate(`return Boolean(document.querySelector("dialog[open]"));`))) {
      await page.evaluate(`const b = [...document.querySelectorAll("button")].find(b => b.textContent === "Open dialog"); b.focus(); b.click();`);
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    await page.press("Escape");
    await new Promise(resolve => setTimeout(resolve, 300));
    const closed = await page.evaluate(`return { open: Boolean(document.querySelector("dialog[open]")), focus: document.activeElement?.textContent };`);
    check("DS-04", !closed.open && closed.focus === "Open dialog", "Escape did not close it and return focus");

    await page.goto(`${base}/#/poster`);
    await page.waitFor(`document.querySelector(".gx-sample__row")`, "the poster demo");
    await new Promise(resolve => setTimeout(resolve, 800));
    const fit = await page.evaluate(`return [...document.querySelectorAll(".gx-sample__name > span")].map(e => parseFloat(e.style.fontSize));`);
    check("DS-05", fit[0] === 44 && fit[1] < 44, `sizes ${fit.join(", ")}`);
    check("DS-05", !(await page.evaluate(`return /cut off/i.test(document.body.innerText);`)), "reported a name that fits");
    await page.evaluate(`const i = [...document.querySelectorAll("input")].find(i => i.labels?.[0]?.textContent.includes("manager name")); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Supercalifragilisticexpialidocious-".repeat(6)); i.dispatchEvent(new Event("input", { bubbles: true }));`);
    await new Promise(resolve => setTimeout(resolve, 800));
    check("DS-05", await page.evaluate(`return /cut off/i.test(document.body.innerText);`), "an impossible name was not reported");

    await page.evaluate(`window.__sizes = []; const t = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (...a) { __sizes.push(this.width + " x " + this.height); return t.apply(this, a); }; HTMLAnchorElement.prototype.click = function () {};`);
    await page.evaluate(`[...document.querySelectorAll("button")].find(b => b.textContent.includes("Export PNG")).click();`);
    await page.waitFor(`__sizes.length`, "the export", 60000);
    const exported = await page.evaluate(`return __sizes[0];`);
    check("DS-06", exported === "3240 x 4050", `exported ${exported}`);

    await page.goto(`${base}/#/editor`);
    await page.waitFor(`document.querySelector(".fs-shell")`, "the editor shell");
    for (const [width, mode] of [[390, "compact"], [768, "compact"], [1000, "medium"], [1366, "wide"], [1920, "wide"]]) {
      await page.resize(width, 800);
      await new Promise(resolve => setTimeout(resolve, 500));
      const layout = await page.evaluate(`const shell = document.querySelector(".fs-shell"); return { mode: [...shell.classList].find(c => c.startsWith("fs-shell--")).replace("fs-shell--", ""), overflow: document.documentElement.scrollWidth - innerWidth };`);
      check("DS-07", layout.mode === mode && layout.overflow <= 0, `${width}px gave ${layout.mode}, overflow ${layout.overflow}`);
    }
    await page.resize(390, 800);
    await new Promise(resolve => setTimeout(resolve, 400));
    const tabs = await page.evaluate(`[...document.querySelectorAll(".fs-bottomnav__item")].find(i => i.textContent.includes("Edit")).click(); await new Promise(r => setTimeout(r, 200)); return { editor: Boolean(document.querySelector(".fs-shell__editor:not([hidden])")), actions: document.querySelectorAll(".fs-shell__bar-actions .fs-button").length };`);
    check("DS-07", tabs.editor && tabs.actions === 2, "phone tabs or export bar broken");
    const problems = page.problems.filter(item => !/fonts\.g/.test(item));
    check("DS-01", problems.length === 0, problems.slice(0, 2).join(" | "));

    // The first rebuilt page (Phase 5). It must work on the real build, like the gallery.
    log("Rebuilt page: Top 3 Differentials");
    const top3 = await browser.newPage({ width: 1366, height: 900 });
    await top3.goto(`${base}/app/top-3-differentials.html`);
    await top3.waitFor(`document.querySelector(".t3 .player-card")`, "the Top 3 poster");
    await top3.evaluate(`localStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase("fpl-champions-studio-v1"); q.onsuccess = q.onerror = q.onblocked = () => r(); });`);
    await top3.goto(`${base}/app/top-3-differentials.html`);
    await top3.waitFor(`document.querySelector(".t3 .player-card")`, "the Top 3 poster");
    const typeInto = label => `const i = [...document.querySelectorAll("input")].find(i => i.labels?.[0]?.textContent.trim() === "${label}"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "QA League"); i.dispatchEvent(new Event("input", { bubbles: true }));`;
    await top3.evaluate(typeInto("League name"));
    await new Promise(resolve => setTimeout(resolve, 400));
    check("RB-01", (await top3.evaluate(`return document.querySelector(".t3 .kicker").textContent;`)) === "QA League", "editing a field did not change the poster");
    await top3.goto(`${base}/app/top-3-differentials.html`);
    await top3.waitFor(`document.querySelector(".t3 .player-card")`, "the reloaded Top 3 poster");
    check("RB-01", (await top3.evaluate(`return document.querySelector(".t3 .kicker").textContent;`)) === "QA League", "an edit was lost on reload");
    await top3.evaluate(`[...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Save draft").click();`);
    await new Promise(resolve => setTimeout(resolve, 900));
    await top3.goto(`${base}/app/top-3-differentials.html`);
    await top3.waitFor(`document.querySelector(".t3 .player-card")`, "the Top 3 poster after saving");
    await top3.evaluate(`[...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Drafts").click();`);
    await new Promise(resolve => setTimeout(resolve, 600));
    check("RB-01", await top3.evaluate(`return Boolean(document.querySelector("dialog[open] .t3d__item"));`), "a saved draft was not listed after reload");
    await top3.press("Escape");
    await top3.evaluate(`window.__sizes = []; const t = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (...a) { __sizes.push(this.width + " x " + this.height); return t.apply(this, a); }; HTMLAnchorElement.prototype.click = function () {};`);
    await top3.evaluate(`[...document.querySelectorAll("button")].find(b => b.textContent.includes("Download PNG")).click();`);
    await top3.waitFor(`__sizes.length`, "the Top 3 export", 90000);
    check("RB-01", (await top3.evaluate(`return __sizes[0];`)) === "3240 x 4050", "the Top 3 export is not 3240 x 4050");
    for (const width of [390, 768, 1000, 1366, 1920]) {
      await top3.resize(width, 800);
      await new Promise(resolve => setTimeout(resolve, 500));
      const overflow = await top3.evaluate(`return document.documentElement.scrollWidth - innerWidth;`);
      check("RB-01", overflow <= 0, `${width}px scrolls sideways by ${overflow}px`);
    }
    const t3problems = top3.problems.filter(item => !/fonts.g|cdnjs/.test(item));
    check("RB-01", t3problems.length === 0, t3problems.slice(0, 2).join(" | "));
  } catch (error) {
    for (const id of IDS.slice(1)) if (!outcomes.get(id).length) outcomes.get(id).push({ ok: null, detail: error.message });
  } finally {
    await browser?.close();
    server.close();
    await fs.rm(dist, { recursive: true, force: true });
  }
  for (const [id, list] of outcomes) {
    const failed = list.filter(item => item.ok === false);
    if (!list.length || list.some(item => item.ok === null)) report(id, { status: "not_run", evidence: list.filter(item => item.ok === null).map(item => item.detail) });
    else report(id, failed.length ? { status: "fail", evidence: failed.map(item => item.detail) } : { status: "pass", evidence: [] });
  }
}
