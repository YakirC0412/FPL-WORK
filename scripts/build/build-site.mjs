// Assembles the publishable website into dist/. No dependencies.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOUNTS, REBUILT, REQUIRED_URLS } from "../lib/site-layout.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "dist");

await fs.rm(OUT, { recursive: true, force: true });
// Copies file by file so that two source folders can never publish the same file.
async function copyTree(source, target) {
  await fs.mkdir(target, { recursive: true });
  for (const entry of await fs.readdir(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) await copyTree(from, to);
    else await fs.copyFile(from, to, fs.constants.COPYFILE_EXCL);
  }
}
for (const mount of MOUNTS) await copyTree(path.join(ROOT, mount.dir), path.join(OUT, mount.url));

// Rebuilt pages: each page plus the scripts and styles it links to (never the gallery).
// app/*.html keep their addresses; REBUILT.root maps a built file to a root address (home.html -> index.html).
const pages = [];
try {
  for (const name of await fs.readdir(path.join(ROOT, REBUILT.dir, REBUILT.pages))) {
    if (name.endsWith(".html")) pages.push({ from: path.join(REBUILT.pages, name), to: path.join(REBUILT.pages, name) });
  }
} catch {}
for (const [to, from] of Object.entries(REBUILT.root)) {
  try { await fs.access(path.join(ROOT, REBUILT.dir, from)); pages.push({ from, to }); } catch {}
}
for (const page of pages) {
  const source = path.join(ROOT, REBUILT.dir, page.from);
  const html = await fs.readFile(source, "utf8");
  await fs.mkdir(path.dirname(path.join(OUT, page.to)), { recursive: true });
  await fs.copyFile(source, path.join(OUT, page.to), fs.constants.COPYFILE_EXCL);
  for (const [, file] of html.matchAll(/(?:src|href)="[.]{1,2}[/]assets[/]([^"?#]+)"/g)) {
    if (!/[.](js|css)$/.test(file)) continue; // pictures and the core scripts are already published from public/ and core/
    const bundle = path.join(ROOT, REBUILT.dir, REBUILT.assets, file);
    try { await fs.access(bundle); } catch { continue; }
    await fs.mkdir(path.join(OUT, REBUILT.assets), { recursive: true });
    try { await fs.copyFile(bundle, path.join(OUT, REBUILT.assets, file), fs.constants.COPYFILE_EXCL); } catch (error) { if (error.code !== "EEXIST") throw error; }
  }
}

const missing = [];
for (const url of REQUIRED_URLS) {
  try {
    await fs.access(path.join(OUT, url));
  } catch {
    missing.push(url);
  }
}
if (missing.length) {
  console.error(`Build failed. Missing from dist/:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
console.log(`Website built into dist/ (${REQUIRED_URLS.length} required URLs present).`);
