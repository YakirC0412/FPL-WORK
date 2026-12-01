// Runs the website's calculation code (core/) in Node, so the sync scripts and
// the browser always produce the same numbers.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const config = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, "public/config/fpl.json"), "utf8"));
if (!Number.isInteger(Number(config.leagueId))) throw new Error("public/config/fpl.json must contain a numeric leagueId.");

const API = "https://fantasy.premierleague.com/api";
const MARKER = "node-fpl:";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Pace the requests: a limited number at once, with a short pause after each.
let running = 0;
const waiting = [];
const networkFetch = globalThis.fetch;

async function pacedFetch(url, options = {}) {
  const target = String(url);
  if (!target.startsWith(MARKER)) return networkFetch(url, options);
  const apiPath = decodeURIComponent(target.slice(MARKER.length));
  while (running >= (config.requestConcurrency || 6)) await new Promise(resolve => waiting.push(resolve));
  running += 1;
  try {
    // A fresh timeout, so time spent queueing does not count against the request.
    const response = await networkFetch(`${API}${apiPath}`, {
      headers: { Accept: "application/json", "User-Agent": "FPL-Champions-League-Studio/1.0" },
      signal: AbortSignal.timeout(20000)
    });
    await sleep(config.requestDelayMs || 0);
    return response;
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

globalThis.window = globalThis;
globalThis.FPL_RUNTIME_CONFIG = { fplProxyUrl: `${MARKER}{path}` };
globalThis.fetch = pacedFetch;
await import("../../core/fpl-live-data.js");
await import("../../core/fpl-live-recap.js");

export const liveData = globalThis.FPLLiveData;
export const liveRecap = globalThis.FPLLiveRecap;

export function argumentValue(name) {
  const direct = process.argv.find(value => value.startsWith(`${name}=`));
  if (direct) return direct.slice(name.length + 1);
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

export function requestedGameweek() {
  const gameweek = Number(argumentValue("--gameweek") || process.env.GAMEWEEK || 0);
  if (gameweek && !Number.isInteger(gameweek)) throw new Error("Gameweek must be a positive integer.");
  return gameweek;
}

export async function writeStatus(directory, globalName, status) {
  await fs.mkdir(directory, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(directory, "status.json"), `${JSON.stringify(status, null, 2)}\n`),
    fs.writeFile(path.join(directory, "status.js"), `window.${globalName} = ${JSON.stringify(status, null, 2)};\n`)
  ]);
}

export async function alreadySynced(directory, gameweek) {
  try {
    const previous = JSON.parse(await fs.readFile(path.join(directory, "status.json"), "utf8"));
    return Boolean(previous.ready) && Number(previous.gameweek) === Number(gameweek);
  } catch {
    return false;
  }
}

// Writes gw-NN.json, and latest.* only when this is not older than what is published.
export async function writeSnapshot(directory, globalName, key, payload) {
  const gameweek = Number(payload[key].gameweek);
  const latestFile = path.join(directory, "latest.json");
  let published = 0;
  try {
    const current = JSON.parse(await fs.readFile(latestFile, "utf8"));
    if (Number(current.source?.leagueId) === Number(config.leagueId)) published = Number(current[key]?.gameweek) || 0;
  } catch {}
  const isNewest = gameweek >= published;
  const serialized = `${JSON.stringify(payload, null, 2)}\n`;
  const file = path.join(directory, `gw-${String(gameweek).padStart(2, "0")}.json`);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(file, serialized);
  if (isNewest) {
    await Promise.all([
      fs.writeFile(latestFile, serialized),
      fs.writeFile(path.join(directory, "latest.js"), `window.${globalName} = ${JSON.stringify(payload, null, 2)};\n`)
    ]);
  }
  console.log(`Saved ${path.relative(PROJECT_ROOT, file)}${isNewest ? " and updated latest." : ` only; GW${published} stays the published one.`}`);
  return isNewest;
}
