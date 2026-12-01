// One QA run: free checks, then (optionally) read-only agents, then a report in qa/reports/.
// Command line: node qa/runner.mjs            free checks only
//               node qa/runner.mjs --agents   include Claude agents
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { RULES } from "./rules.mjs";
import { runStaticChecks } from "./checks/static.mjs";
import { runBrowserChecks } from "./checks/browser.mjs";
import { runDesignSystemChecks } from "./checks/design-system.mjs";
import { runAgents } from "./agents.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const REPORTS = path.join(ROOT, "qa/reports");
const run = promisify(execFile);
const git = async (...args) => (await run("git", args, { cwd: ROOT, maxBuffer: 20e6 })).stdout.trim();

// Fingerprint of every project file (ignored folders such as qa/reports/ excluded).
export async function fingerprint(root = ROOT) {
  const { stdout } = await run("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, maxBuffer: 20e6 });
  const entries = new Map();
  for (const file of stdout.split("\0").filter(Boolean)) {
    try {
      const stat = await fs.stat(path.join(root, file));
      entries.set(file, `${stat.size}:${stat.mtimeMs}`);
    } catch {}
  }
  return entries;
}

export function changedFiles(before, after) {
  return [...new Set([...before.keys(), ...after.keys()])].filter(file => before.get(file) !== after.get(file));
}

export async function manualResults() {
  try { return JSON.parse(await fs.readFile(path.join(REPORTS, "manual.json"), "utf8")); }
  catch { return {}; }
}

export async function runScan({ useAgents = false, model = "sonnet", emit = () => {}, signal, command } = {}) {
  const startedAt = new Date().toISOString();
  const runId = startedAt.replace(/[:.]/g, "-");
  const directory = path.join(REPORTS, runId);
  await fs.mkdir(directory, { recursive: true });
  const results = new Map();
  const record = (ruleId, result) => {
    const rule = RULES.find(item => item.id === ruleId);
    const entry = { ruleId, title: rule.title, type: rule.type, severity: rule.severity, source: rule.source, ...result };
    results.set(ruleId, entry);
    emit("check", entry);
  };
  const log = message => emit("log", { message });
  emit("start", { runId, useAgents, rules: RULES });
  const before = await fingerprint();

  log("Checking files and calculations");
  await runStaticChecks(ROOT, record);
  if (!signal?.aborted) await runBrowserChecks(ROOT, directory, record, log);
  if (!signal?.aborted) await runDesignSystemChecks(ROOT, record, log);

  const manual = await manualResults();
  for (const rule of RULES.filter(item => item.type === "manual")) {
    const saved = manual[rule.id];
    record(rule.id, saved
      ? { status: saved.status, evidence: [`Recorded by you on ${saved.date.slice(0, 10)} at version ${saved.commit}${saved.note ? `: ${saved.note}` : ""}`] }
      : { status: "not_run", evidence: ["Only you can check this. Record the result in the panel."] });
  }

  let agents = { agents: [], findings: [], ruleResults: [], fixPlan: [], summary: "", error: null };
  if (useAgents && !signal?.aborted) {
    log("Starting read-only Claude agents");
    agents = await runAgents({
      root: ROOT, runDirectory: directory, rules: RULES.filter(item => item.type === "agent"),
      results: [...results.values()].filter(item => item.type !== "manual"), model, emit, signal, command
    });
  }
  for (const rule of RULES.filter(item => item.type === "agent")) {
    const judged = agents.ruleResults.find(item => item.ruleId === rule.id);
    record(rule.id, judged
      ? { status: judged.status, evidence: [judged.note] }
      : { status: "not_run", evidence: [useAgents ? agents.error || "The agent did not judge this rule." : "Agents were not selected for this scan."] });
  }

  // The scan must never change the project.
  const changed = changedFiles(before, await fingerprint());
  const list = RULES.map(rule => results.get(rule.id) || { ruleId: rule.id, title: rule.title, type: rule.type, severity: rule.severity, source: rule.source, status: "not_run", evidence: [] });
  const summary = Object.fromEntries(["pass", "fail", "warn", "error", "not_run"].map(status => [status, list.filter(item => item.status === status).length]));
  const report = {
    runId, startedAt, finishedAt: new Date().toISOString(),
    commit: await git("rev-parse", "--short", "HEAD"), uncommittedChanges: Boolean(await git("status", "--porcelain")),
    cancelled: Boolean(signal?.aborted), usedAgents: useAgents, model: useAgents ? model : null,
    projectFilesChanged: changed, summary, results: list,
    agents: agents.agents, findings: agents.findings, leadSummary: agents.summary, fixPlan: agents.fixPlan
  };
  await fs.writeFile(path.join(directory, "report.json"), JSON.stringify(report, null, 2));
  await fs.writeFile(path.join(directory, "report.md"), markdown(report));
  emit("done", report);
  return report;
}

function markdown(report) {
  const lines = [`# QA report ${report.startedAt.slice(0, 16).replace("T", " ")} UTC`, "",
    `Version ${report.commit}${report.uncommittedChanges ? " (with uncommitted changes)" : ""}.`,
    `Pass ${report.summary.pass}, fail ${report.summary.fail}, warning ${report.summary.warn}, not run ${report.summary.not_run}.`, ""];
  if (report.projectFilesChanged.length) lines.push(`**Project files changed during the scan:** ${report.projectFilesChanged.join(", ")}`, "");
  lines.push("## Rules", "", "| Rule | Status | Check | Evidence |", "| --- | --- | --- | --- |",
    ...report.results.map(item => `| ${item.ruleId} ${item.title} | ${item.status} | ${item.type} | ${item.evidence.join("; ").replaceAll("|", "/").slice(0, 300)} |`));
  if (report.findings.length) lines.push("", "## Findings", "", ...report.findings.map(item => `- **[${item.severity}] ${item.id}** ${item.title} (${item.file}${item.line ? `:${item.line}` : ""}, ${item.confidence}). ${item.evidence} Fix: ${item.suggestedFix}`));
  if (report.fixPlan.length) lines.push("", "## Fix plan", "", ...report.fixPlan.map((item, index) => `${index + 1}. **[${item.priority}] ${item.title}** (${item.findingIds.join(", ")})\n   - ${item.steps.join("\n   - ")}\n   - Files: ${item.files.join(", ")}\n   - Risk: ${item.risk}\n   - Verify: ${item.verify}`));
  return `${lines.join("\n")}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const report = await runScan({
    useAgents: process.argv.includes("--agents"),
    emit: (type, data) => {
      if (type === "log") console.log(data.message);
      if (type === "check") console.log(`  ${data.status.toUpperCase().padEnd(7)} ${data.ruleId} ${data.title}${["fail", "warn", "error"].includes(data.status) ? `\n            ${data.evidence.join("\n            ")}` : ""}`);
      if (type === "agent") console.log(`Agent ${data.id}: ${data.state} ${data.note || ""}`);
    }
  });
  console.log(`\nPass ${report.summary.pass}, fail ${report.summary.fail}, warning ${report.summary.warn}, not run ${report.summary.not_run}.`);
  console.log(`Report: qa/reports/${report.runId}/report.md`);
  if (report.projectFilesChanged.length) console.log(`WARNING: project files changed: ${report.projectFilesChanged.join(", ")}`);
  process.exitCode = report.summary.fail || report.projectFilesChanged.length ? 1 : 0;
}
