// Free checks that use the built website in dist/ with an invented league, so
// results do not depend on the FPL website. Fonts and export libraries still load online.
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { createFakeFpl, manager } from "../../test/fake-fpl.mjs";
import { launchBrowser } from "./chrome.mjs";

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };

// Deliberately long and non-Latin names, to catch clipping.
const NAMES = ["Maximilian Featherstonehaugh", "Aleksandrina Vandersteenhoven", "אביחי בן-אברהם הלוי", "Bartholomew Montgomery-Smythe"];
const managers = Array.from({ length: 12 }, (_, index) => manager(index + 1, {
  name: NAMES[index % NAMES.length], team: "The Extraordinarily Long Team Name FC",
  points: 90 - index * 4, cost: index % 3 === 0 ? 4 : 0, total: 1200 - index * 9,
  captain: [31, 32, 33, 17, 18, 19, 20][index % 7], transfers: [[5, 10]]
}));

export async function startSite(dist) {
  let unfinished = false;
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    if (url.pathname === "/api/fpl") {
      const answer = createFakeFpl({
        managers, leagueName: "The Remarkably Long Named Premier League of Friends",
        events: [
          { id: 4, finished: true, data_checked: true, is_current: false },
          { id: 5, finished: !unfinished, data_checked: !unfinished, is_current: true }
        ]
      });
      const body = answer((url.searchParams.get("path") || "").replace(/\?.*$/, ""));
      response.writeHead(body ? 200 : 404, { "content-type": "application/json" });
      response.end(JSON.stringify(body ?? { detail: "Not found." }));
      return;
    }
    const file = path.join(dist, path.posix.normalize(decodeURIComponent(url.pathname)));
    try {
      const body = await fs.readFile(file);
      response.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
      response.end(body);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return { base: `http://127.0.0.1:${server.address().port}`, setUnfinished: value => { unfinished = value; }, close: () => server.close() };
}

const WATCH_EXPORTS = `window.__exports = [];
  const toBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (...args) { if (this.width > 2000) __exports.push(this.width + " x " + this.height); return toBlob.apply(this, args); };
  HTMLAnchorElement.prototype.click = function () {};
  window.confirm = () => true;`;

const LAYOUT = `
  const visible = element => { const r = element.getBoundingClientRect(), s = getComputedStyle(element);
    return r.width > 1 && r.height > 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !element.closest("[hidden],[aria-hidden=true],[inert]"); };
  const name = element => (element.id ? "#" + element.id : element.tagName.toLowerCase() + " '" + element.textContent.trim().slice(0, 24) + "'");
  const covered = [];
  // While a dialog or the sign-in screen is open, only its own controls are reachable.
  const dialog = [...document.querySelectorAll("[aria-modal=true], .modal-overlay")].filter(visible).at(-1);
  for (const element of (dialog || document).querySelectorAll("button, input, select")) {
    if (!visible(element) || element.type === "file" || element.disabled) continue;
    // Scroll to it first: only something still covered then is really unreachable.
    element.scrollIntoView({ block: "center", inline: "nearest" });
    const r = element.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
    const top = document.elementFromPoint(x, y);
    if (top && top !== element && !element.contains(top) && !top.contains(element) && !(top.closest("label")?.contains(element))) covered.push(name(element) + " is under " + name(top));
  }
  window.scrollTo(0, 0);
  const tiny = [...document.querySelectorAll("button, label, input, p, small, span")].filter(element => visible(element) && !element.closest("#poster, .poster") &&
    [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()) && parseFloat(getComputedStyle(element).fontSize) < 10);
  return { overflow: document.documentElement.scrollWidth - innerWidth, covered: covered.slice(0, 6), tiny: tiny.length, tinyExample: tiny.slice(0, 3).map(name) };`;

const CLIPPED = `const poster = document.querySelector("#poster, .poster");
  return [...poster.querySelectorAll("*")].filter(element => element.children.length === 0 && element.textContent.trim() &&
    element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflow !== "visible")
    .map(element => (element.className || element.tagName) + ": " + element.textContent.trim().slice(0, 40)).slice(0, 8);`;

export async function runBrowserChecks(root, outputDirectory, report, log) {
  const ids = ["PG-01", "PG-02", "PG-03", "PG-04", "PG-05", "PG-06", "PG-07", "PG-08", "UI-01", "UI-02", "UI-03", "UI-04"];
  const done = new Set();
  const set = (id, status, evidence = []) => { done.add(id); report(id, { status, evidence: evidence.slice(0, 12) }); };
  let site;
  let browser;
  const overflow = [], covered = [], clipped = [], problems = [];
  let tiny = null;
  try {
    site = await startSite(path.join(root, "dist"));
    browser = await launchBrowser();

    const inspect = async (page, label) => {
      for (const [width, height] of [[390, 844], [768, 1024], [1366, 768], [1920, 1080]]) {
        await page.resize(width, height);
        await new Promise(resolve => setTimeout(resolve, 600));
        const result = await page.evaluate(LAYOUT);
        if (result.overflow > 1) overflow.push(`${label} @${width}: ${result.overflow}px too wide`);
        covered.push(...result.covered.map(item => `${label} @${width}: ${item}`));
        if (width === 390 && result.tiny) tiny = [...(tiny || []), `${label}: ${result.tiny} elements, e.g. ${result.tinyExample.join(", ")}`];
        await page.screenshot(path.join(outputDirectory, `${label}-${width}.png`));
      }
      await page.resize(1366, 768);
    };
    const step = async (id, work) => {
      try { await work(); }
      catch (error) { set(id, "fail", [error.message]); }
    };

    const page = await browser.newPage();
    log("Browser: home page and league loading");
    await step("PG-01", async () => {
      await page.goto(`${site.base}/app/gameweek-data-v2.html`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      await inspect(page, "home");
      await page.evaluate(`document.querySelector("#guestNameInput").value = "QA"; document.querySelector("#guestAccessForm").requestSubmit();`);
      await page.waitFor(`!document.querySelector("#leagueLoadPanel").classList.contains("auth-locked")`, "guest entry");
      await page.evaluate(`document.querySelector("#leagueIdInput").value = "1"; document.querySelector("#leagueSetupForm").requestSubmit();`);
      await page.waitFor(`!document.querySelector("#productChoice").hidden`, "the league to load");
      set("PG-01", "pass");
    });

    log("Browser: Gameweek Data layout, draft and export");
    await step("PG-06", async () => {
      await page.evaluate(`document.querySelector("#openGameweekData").click();`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      await inspect(page, "data");
      clipped.push(...(await page.evaluate(CLIPPED)).map(item => `Data poster: ${item}`));
      await page.evaluate(`${WATCH_EXPORTS} document.querySelector("#downloadButton").click();`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      const held = await page.evaluate(`return __exports.length === 0 && Boolean(document.querySelector("[data-apply-ai-stats]"));`);
      set("PG-06", held ? "pass" : "fail", held ? [] : ["Download started without Data Stories"]);
    });
    await step("PG-04", async () => {
      await page.evaluate(`${WATCH_EXPORTS} document.querySelector("[data-apply-ai-stats]")?.click(); await new Promise(r => setTimeout(r, 800)); document.querySelector("#downloadButton").click();`);
      await page.waitFor(`__exports.length`, "the Data PNG", 90000);
      const size = await page.evaluate(`return __exports[0];`);
      set("PG-04", size === "3240 x 4050" ? "pass" : "fail", [size]);
    });
    await step("PG-03", async () => {
      await page.evaluate(`document.querySelector("#saveDraftButton").click();`);
      await page.goto(`${site.base}/app/gameweek-data-v2.html`);
      const count = await page.evaluate(`return JSON.parse(localStorage.getItem("fpl-gameweek-data-v2-drafts") || "[]").length;`);
      set("PG-03", count ? "pass" : "fail", count ? [] : ["No draft after reload"]);
    });

    log("Browser: Gameweek Summary");
    await step("PG-05", async () => {
      await page.goto(`${site.base}/app/gameweek-recap-v2.html?league=1`);
      await page.waitFor(`document.querySelector("#recapImportStatus").classList.contains("success") && document.querySelector("#workspaceLoading").hidden`, "the Summary to load");
      await new Promise(resolve => setTimeout(resolve, 800));
      await inspect(page, "summary");
      clipped.push(...(await page.evaluate(CLIPPED)).map(item => `Summary poster: ${item}`));
      await page.evaluate(`${WATCH_EXPORTS} state.showSpicy = false; renderPoster(); document.querySelector("#downloadButton").click();`);
      await page.waitFor(`__exports.length`, "the Summary PNG", 90000);
      const size = await page.evaluate(`return __exports[0];`);
      set("PG-05", size === "3240 x 4050" ? "pass" : "fail", [size]);
    });
    await step("PG-07", async () => {
      site.setUnfinished(true);
      await page.evaluate(`localStorage.removeItem("fpl-recap-mockup-v1");`);
      await page.goto(`${site.base}/app/gameweek-recap-v2.html?league=1`);
      await page.waitFor(`document.querySelector("[data-open-drafts]")`, "the not-finished message");
      const ok = await page.evaluate(`return Boolean(document.querySelector("[data-load-previous]"));`);
      set("PG-07", ok ? "pass" : "fail", ok ? [] : ["No option to load the previous gameweek"]);
      site.setUnfinished(false);
    });
    problems.push(...page.problems);

    log("Browser: new home page");
    await step("RB-02", async () => {
      const home = await browser.newPage();
      await home.goto(`${site.base}/index.html`);
      await home.waitFor(`document.querySelector(".hm")`, "the home page");
      await inspect(home, "start");
      const type = (label, value) => `const i = [...document.querySelectorAll("input")].find(i => i.labels?.[0]?.textContent.includes("${label}")); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "${value}"); i.dispatchEvent(new Event("input", { bubbles: true }));`;
      await home.evaluate(type("Your name", "QA") + `document.querySelectorAll(".hm__row")[0].requestSubmit();`);
      await home.waitFor(`document.querySelector(".hm__step[data-state='done']")`, "guest sign-in");
      await home.evaluate(type("League ID", "https://fantasy.premierleague.com/leagues/1/standings/c") + `document.querySelectorAll(".hm__row")[1].requestSubmit();`);
      await home.waitFor(`document.querySelectorAll(".hm__step[data-state='done']").length === 2`, "the league check");
      await home.waitFor(`document.querySelectorAll(".hm__tool").length === 2`, "the tool cards");
      const links = await home.evaluate(`return [...document.querySelectorAll(".hm__tool")].map(a => a.getAttribute("href"));`);
      const ok = links.every(link => /[?]league=1$/.test(link)) && links.length === 2;
      problems.push(...home.problems);
      set("RB-02", ok ? "pass" : "fail", ok ? [] : ["Tool links do not carry the league id: " + links.join(", ")]);
    });

    log("Browser: FPL update notice");
    await step("RB-03", async () => {
      const notice = await browser.newPage();
      await notice.goto(`${site.base}/index.html?qa=fpl-updating`);
      await notice.waitFor(`document.querySelector(".hm__notice")`, "the FPL update notice");
      const text = await notice.evaluate(`return document.querySelector(".hm__notice").innerText;`);
      const ok = /updating the game/i.test(text) && /30 to 60 minutes/.test(text);
      set("RB-03", ok ? "pass" : "fail", ok ? [] : ["Notice text: " + text.slice(0, 120)]);
    });

    set("PG-02", problems.length ? "fail" : "pass", [...new Set(problems)]);
    set("UI-01", overflow.length ? "fail" : "pass", overflow);
    set("UI-02", covered.length ? "fail" : "pass", [...new Set(covered)]);
    set("UI-03", tiny ? "warn" : "pass", tiny || []);
    set("UI-04", clipped.length ? "warn" : "pass", clipped);
  } catch (error) {
    log(`Browser checks stopped: ${error.message}`);
    for (const id of ids) if (!done.has(id)) set(id, "not_run", [error.message]);
  } finally {
    await browser?.close();
    site?.close();
  }
}
