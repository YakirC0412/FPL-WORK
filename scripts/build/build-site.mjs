// Assembles the publishable website into dist/. No dependencies.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOUNTS, REQUIRED_URLS } from "../lib/site-layout.mjs";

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
