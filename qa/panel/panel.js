// Everything from reports and agents is added as text, never as HTML.
const token = location.hash.slice(1) || sessionStorage.getItem("qa-token") || "";
if (token) sessionStorage.setItem("qa-token", token);
history.replaceState(null, "", "/");

const $ = id => document.getElementById(id);
const el = (tag, properties = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children.filter(child => child !== null && child !== undefined));
  return node;
};
const LABELS = { pass: "Pass", fail: "Fail", warn: "Warning", error: "Check error", not_run: "Not run", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped", waiting: "Waiting" };
const HOW = { auto: "Files", browser: "Browser", agent: "Agent", manual: "You" };
const badge = status => el("span", { className: `badge ${status}`, textContent: LABELS[status] || status });

let rules = [], agents = [], results = new Map(), findings = [], plan = [], lanes = new Map(), manual = {};

async function api(path, body) {
  const response = await fetch(path, { method: body ? "POST" : "GET", headers: { "x-qa-token": token, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function renderTiles() {
  const count = status => [...results.values()].filter(item => item.status === status).length;
  $("tiles").replaceChildren(...["fail", "warn", "pass", "not_run"].map(status =>
    el("div", { className: "tile" }, el("b", { className: status, textContent: results.size ? count(status) : "–" }), el("span", { textContent: LABELS[status] }))));
}

function renderLanes() {
  $("lanes").replaceChildren(...agents.map(agent => {
    const lane = lanes.get(agent.id) || { state: "waiting", note: "" };
    return el("article", { className: "lane" },
      el("h3", {}, el("span", { textContent: agent.title }), badge(lane.state)),
      el("p", { textContent: lane.note || "" }));
  }));
}

async function record(ruleId, status) {
  const note = status === "not_run" ? "" : prompt("Note (optional): what did you check, on which device?") ?? null;
  if (note === null) return;
  manual = (await api("/api/manual", { ruleId, status, note })).manual;
  const saved = manual[ruleId];
  results.set(ruleId, saved
    ? { ruleId, status: saved.status, evidence: [`Recorded by you on ${saved.date.slice(0, 10)} at version ${saved.commit}${saved.note ? `: ${saved.note}` : ""}`] }
    : { ruleId, status: "not_run", evidence: [] });
  renderRules();
  renderTiles();
}

function renderRules() {
  const order = { fail: 0, error: 1, warn: 2, not_run: 3, pass: 4 };
  const sorted = [...rules].sort((a, b) => (order[results.get(a.id)?.status] ?? 3) - (order[results.get(b.id)?.status] ?? 3));
  $("rules").replaceChildren(...sorted.map(rule => {
    const result = results.get(rule.id);
    const evidence = result?.evidence?.length ? el("ul", {}, ...result.evidence.map(line => el("li", { textContent: line }))) : null;
    const actions = rule.type === "manual" ? el("div", { className: "record" }, ...[["pass", "Record pass"], ["fail", "Record fail"], ["not_run", "Clear"]].map(([status, label]) =>
      el("button", { type: "button", textContent: label, onclick: () => record(rule.id, status).catch(showError) }))) : null;
    return el("tr", {},
      el("td", { textContent: rule.id }),
      el("td", {}, el("div", { textContent: rule.title }), el("small", { className: "muted", textContent: `${rule.severity} · ${rule.source}` }), evidence, actions),
      el("td", { textContent: HOW[rule.type] }),
      el("td", {}, badge(result?.status || "not_run")));
  }));
}

function renderFindings() {
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  $("findings").replaceChildren(...(findings.length ? [...findings].sort((a, b) => order[a.severity] - order[b.severity]).map(item =>
    el("li", { className: "card" },
      el("h3", {}, el("span", { className: `badge ${item.severity}`, textContent: item.severity }), ` ${item.title}`),
      el("p", { className: "muted", textContent: `${item.id} · ${item.file}${item.line ? `:${item.line}` : ""} · ${item.confidence}` }),
      el("p", { textContent: item.evidence }),
      el("p", { textContent: `Suggested fix: ${item.suggestedFix}` })))
    : [el("li", { className: "muted", textContent: "No agent findings. Run a scan with Claude agents to get them." })]));
}

// The panel never edits code: it prepares the request for you to run in Claude Code.
function fixPrompt(item) {
  const related = findings.filter(finding => item.findingIds.includes(finding.id));
  return [
    `Please fix: ${item.title}`,
    "",
    "Steps proposed by the QA scan:",
    ...item.steps.map(step => `- ${step}`),
    "",
    `Files: ${item.files.join(", ")}`,
    `Risk: ${item.risk}`,
    `Verify: ${item.verify}`,
    ...(related.length ? ["", "Findings:", ...related.map(finding => `- ${finding.title} (${finding.file}:${finding.line}) ${finding.evidence}`)] : []),
    "",
    "Check each finding is real before changing code, run npm test, and do not commit or push without asking me."
  ].join("\n");
}

function renderPlan() {
  $("plan").replaceChildren(...(plan.length ? plan.map((item, index) => {
    const button = el("button", { type: "button", textContent: "Approve and copy request" });
    button.onclick = async () => {
      const text = fixPrompt(item);
      try { await navigator.clipboard.writeText(text); button.textContent = "Copied. Paste it into Claude Code."; }
      catch { button.replaceWith(el("textarea", { value: text, rows: 10, readOnly: true, style: "width:100%" })); }
    };
    return el("li", { className: "card" },
      el("h3", {}, el("span", { className: `badge ${item.priority}`, textContent: item.priority }), ` ${index + 1}. ${item.title}`),
      el("ul", {}, ...item.steps.map(step => el("li", { textContent: step }))),
      el("p", { className: "muted", textContent: `Files: ${item.files.join(", ")} · Risk: ${item.risk}` }),
      el("p", { className: "muted", textContent: `Verify: ${item.verify}` }),
      button);
  }) : [el("li", { className: "muted", textContent: "The fix plan appears after a scan with Claude agents." })]));
}

const renderAll = () => { renderTiles(); renderLanes(); renderRules(); renderFindings(); renderPlan(); };
const showError = error => { $("notice").textContent = error.message; };

function setRunning(running) {
  $("scan").disabled = running;
  $("scan").textContent = running ? "Scanning…" : "Run scan";
  $("cancel").hidden = !running;
}

function showReport(report) {
  results = new Map(report.results.map(item => [item.ruleId, item]));
  findings = report.findings;
  plan = report.fixPlan;
  lanes = new Map(report.agents.map(agent => [agent.id, { state: agent.state, note: agent.summary }]));
  if (!report.usedAgents) agents.forEach(agent => lanes.set(agent.id, { state: "skipped", note: "Not selected for this scan." }));
  $("leadSummary").textContent = report.leadSummary || "";
  $("version").textContent = `Last scan ${new Date(report.finishedAt).toLocaleString()} · version ${report.commit}${report.uncommittedChanges ? " + uncommitted changes" : ""} · report: qa/reports/${report.runId}/report.md`;
  $("notice").textContent = report.projectFilesChanged.length
    ? `Warning: project files changed during the scan: ${report.projectFilesChanged.join(", ")}`
    : report.cancelled ? "The scan was cancelled; results are partial." : "";
  renderAll();
}

function handle({ type, data }) {
  if (type === "start") {
    setRunning(true);
    results = new Map(); findings = []; plan = []; lanes = new Map();
    $("leadSummary").textContent = "";
    $("notice").textContent = "Scan started.";
    renderAll();
  }
  if (type === "log") $("notice").textContent = data.message;
  if (type === "check") { results.set(data.ruleId, data); renderRules(); renderTiles(); }
  if (type === "agent") { lanes.set(data.id, { state: data.state, note: data.note || "" }); renderLanes(); }
  if (type === "activity") { lanes.set(data.id, { state: "running", note: data.text }); renderLanes(); }
  if (type === "finding") { findings.push(data); renderFindings(); }
  if (type === "done") { setRunning(false); showReport(data); }
  if (type === "failed") { setRunning(false); $("notice").textContent = `The scan stopped: ${data.message}`; }
}

$("scan").onclick = async () => {
  try { setRunning(true); await api("/api/scan", { useAgents: $("useAgents").checked, model: $("model").value }); }
  catch (error) { setRunning(false); showError(error); }
};
$("cancel").onclick = () => api("/api/cancel", {}).catch(showError);

(async () => {
  try {
    const state = await api("/api/state");
    ({ rules, agents, manual } = state);
    if (state.report) showReport(state.report); else renderAll();
    setRunning(state.running);
    new EventSource(`/api/events?token=${encodeURIComponent(token)}`).onmessage = event => {
      const message = JSON.parse(event.data);
      // Replayed events belong to the running scan only; a finished one is already shown.
      if (state.running || message.type !== "done") handle(message);
      if (message.type === "start") state.running = true;
    };
  } catch (error) { showError(error); }
})();
