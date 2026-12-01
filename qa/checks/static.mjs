// Free checks that only read files (the build writes to the git-ignored dist/).
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { promisify } from "node:util";

const run = promisify(execFile);
const pass = (note = "") => ({ status: "pass", evidence: note ? [note] : [] });
const fail = evidence => ({ status: "fail", evidence: evidence.slice(0, 12) });
const outcome = problems => (problems.length ? fail(problems) : pass());

export async function runStaticChecks(root, report) {
  const read = file => fs.readFile(path.join(root, file), "utf8");
  const git = async (...args) => (await run("git", args, { cwd: root, maxBuffer: 20e6 })).stdout;
  const files = (await git("ls-files", "-co", "--exclude-standard")).split("\n").filter(Boolean);
  const existing = [];
  for (const file of files) {
    try { await fs.access(path.join(root, file)); existing.push(file); } catch {}
  }
  const pages = existing.filter(file => /^web\/.*\.html$/.test(file));
  const code = existing.filter(file => /^(web|core|public\/config|scripts|worker)\/.*\.(html|js|mjs|json|toml)$/.test(file)
    || /^public\/assets\/[^/]+\.js$/.test(file));

  const lines = async (list, pattern) => {
    const hits = [];
    for (const file of list) {
      (await read(file)).split("\n").forEach((line, index) => {
        const match = line.match(pattern);
        if (match) hits.push(`${file}:${index + 1} ${match[0].slice(0, 60)}`);
      });
    }
    return hits;
  };

  const checks = {
    "AG-01": async () => {
      try { await run(process.execPath, ["--test", "test/rules.test.mjs"], { cwd: root }); return pass(); }
      catch (error) { return fail(String(error.stdout || error.message).split("\n").filter(line => /✖|not ok|Error/.test(line))); }
    },
    "AG-02": async () => {
      try {
        // Rebuilt pages are compiled first; the website build copies them from dist-ui/.
        await run(process.execPath, ["node_modules/vite/bin/vite.js", "build"], { cwd: root, maxBuffer: 20e6 });
        return pass((await run(process.execPath, ["scripts/build/build-site.mjs"], { cwd: root })).stdout.trim());
      }
      catch (error) { return fail(String(error.stderr || error.message).split("\n").filter(Boolean)); }
    },
    "AG-03": async () => outcome(await lines(code, /[A-Za-z]:\\\\?Users\\|["'(]\/FPL-WORK\//)),
    "AG-04": async () => {
      const missing = [];
      for (const page of pages) {
        const url = page.replace(/^web\//, "");
        for (const [, target] of (await read(page)).matchAll(/<(?:script|img|link|a)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) {
          if (/^([a-z]+:|\/\/|#)/i.test(target) || target.includes("${")) continue;
          const resolved = path.posix.join(path.posix.dirname(url), target.split(/[?#]/)[0]);
          try { await fs.access(path.join(root, "dist", resolved)); } catch { missing.push(`${page} -> ${target}`); }
        }
      }
      return outcome(missing);
    },
    "AG-05": async () => outcome((await git("status", "--porcelain", "--", "legacy")).split("\n").filter(Boolean)),
    "AG-06": async () => outcome((await git("ls-files", "exports", "imports")).split("\n").filter(file => file && !file.endsWith(".gitkeep"))),
    "AG-07": async () => {
      const errors = [];
      for (const page of pages) {
        for (const [, attributes, source] of (await read(page)).matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (/src=|type="(module|application)/.test(attributes)) continue;
          try { new vm.Script(source); } catch (error) { errors.push(`${page}: ${error.message}`); }
        }
      }
      return outcome(errors);
    },
    "AG-08": async () => {
      const keys = new Set();
      for (const page of [...pages, ...existing.filter(file => file.startsWith("ui/src/pages/") && /[.]tsx?$/.test(file))]) for (const [key] of (await read(page)).matchAll(/["'`]fpl-[a-z0-9-]+(?:-v\d+|-drafts|-active)[a-z0-9-]*["'`]/g)) keys.add(key.slice(1, -1));
      const expected = JSON.parse(await read("qa/storage-keys.json"));
      return outcome(expected.filter(key => !keys.has(key)).map(key => `Storage key no longer used: ${key}`));
    },
    "SEC-01": async () => outcome(await lines(existing.filter(file => !/\.(png|jpe?g|xlsx|pdf)$/i.test(file) && !file.startsWith("qa/checks/")),
      /sk-ant-[A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|CLOUDFLARE_API_TOKEN\s*=\s*\S+/)),
    "SEC-02": async () => ((await read("scripts/fpl/dev-live-server.mjs")).includes('process.env.HOST || "127.0.0.1"')
      ? pass() : fail(["scripts/fpl/dev-live-server.mjs no longer defaults to 127.0.0.1"])),
    "CALC-01": async () => {
      const problems = [];
      for (const file of existing.filter(name => /^public\/data\/(gameweeks|recaps)\/.*\.json$/.test(name))) {
        const found = (await read(file)).match(/"(entry|entry_id|entryId|picks|element|player_name|entry_name)"\s*:/);
        if (found) problems.push(`${file} contains ${found[1]}`);
        if (file.includes("/gameweeks/") && /"manager"\s*:/.test(await read(file))) problems.push(`${file} contains a manager name`);
      }
      return outcome(problems);
    },
    "DEP-01": async () => {
      const problems = await lines(pages, /(href=|location[.a-z]*\s*=\s*|replace\()["'`][^"'`]*gameweek-(data|recap)\.html/);
      for (const file of ["legacy/v1/gameweek-data.html", "legacy/v1/gameweek-recap.html"]) {
        if (!/name="robots"[^>]*noindex/i.test(await read(file))) problems.push(`${file} is missing noindex`);
      }
      return outcome(problems);
    },
    "DEP-02": async () => (/https:\/\/[a-z0-9.-]+\.workers\.dev/.test(await read("public/config/runtime.js"))
      ? pass() : fail(["public/config/runtime.js has no proxy address"]))
  };

  for (const [id, check] of Object.entries(checks)) {
    try { report(id, await check()); }
    catch (error) { report(id, { status: "error", evidence: [error.message] }); }
  }
}
