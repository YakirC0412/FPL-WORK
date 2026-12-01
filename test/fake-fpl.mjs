// A tiny invented league, so calculation rules can be tested without network or real people.
import fs from "node:fs";
import vm from "node:vm";

const root = new URL("..", import.meta.url);

// Players 1-40: ids 1-4 goalkeepers, 5-16 defenders, 17-30 midfielders, 31-40 forwards.
const elements = Array.from({ length: 40 }, (_, index) => {
  const id = index + 1;
  return { id, code: 1000 + id, web_name: `P${String(id).padStart(2, "0")}`, element_type: id <= 4 ? 1 : id <= 16 ? 2 : id <= 30 ? 3 : 4 };
});
const squad = [1, 2, 5, 6, 7, 8, 9, 17, 18, 19, 20, 21, 31, 32, 33];

export function manager(id, options = {}) {
  return { id, captain: 31, chip: null, points: 50, cost: 0, total: 500, transfers: [], missing: false, ...options };
}

// Returns a function that answers FPL API paths for an invented league (null = not found).
export function createFakeFpl({ managers, events, startEvent = 1, leagueName = "Test League" }) {
  const eventList = events || [
    { id: 4, finished: true, data_checked: true, is_current: false },
    { id: 5, finished: true, data_checked: true, is_current: true }
  ];
  return path => {
    if (path === "/bootstrap-static/") return { elements, events: eventList.map(event => ({ deadline_time: "2020-01-01T00:00:00Z", ...event })) };
    if (path.startsWith("/leagues-classic/")) {
      const results = managers.map((m, index) => ({
        entry: m.id, player_name: m.name || `Manager ${m.id}`, entry_name: m.team || `Team ${m.id}`,
        rank: m.rank ?? index + 1, last_rank: m.lastRank ?? index + 1, total: m.currentTotal ?? m.total, event_total: m.points
      }));
      return { league: { name: leagueName, start_event: startEvent }, standings: { results, has_next: false } };
    }
    if (path.startsWith("/event/")) return { elements: elements.map(p => ({ id: p.id, stats: { total_points: p.id % 7 } })) };
    const [, entry, rest] = path.match(/^\/entry\/(\d+)\/(.*)$/);
    const m = managers.find(item => item.id === Number(entry));
    if (rest === "transfers/") return m.transfers.map(([out, into, event = 5]) => ({ element_out: out, element_in: into, event }));
    const event = Number(rest.match(/event\/(\d+)\//)[1]);
    if (m.missing) return null;
    return {
      active_chip: m.chip,
      entry_history: { points: m.points, event_transfers_cost: m.cost, total_points: event === 5 ? m.total : m.pastTotal ?? m.total, points_on_bench: 0 },
      picks: squad.map((element, index) => ({
        element, position: index + 1, is_captain: element === m.captain,
        multiplier: index >= 11 ? 0 : element === m.captain ? 2 : 1
      }))
    };
  };
}

// Loads the real calculation code against the invented league.
export function loadFpl(options) {
  const answer = createFakeFpl(options);
  const requests = [];
  const window = { FPL_RUNTIME_CONFIG: { fplProxyUrl: "fake:{path}" } };
  const fetch = async url => {
    const path = decodeURIComponent(url.slice("fake:".length)).replace(/\?.*$/, "");
    requests.push(path);
    const body = answer(path);
    return new Response(JSON.stringify(body ?? { detail: "Not found." }), { status: body ? 200 : 404, headers: { "content-type": "application/json" } });
  };
  const context = vm.createContext({ window, fetch, AbortSignal, setTimeout, console });
  for (const file of ["core/fpl-live-data.js", "core/fpl-live-recap.js"]) vm.runInContext(fs.readFileSync(new URL(file, root), "utf8"), context);
  return {
    data: async options => (await window.FPLLiveData.loadLeague(1, options)).gameweekData,
    recap: async options => (await window.FPLLiveRecap.loadLeague(1, options)).recapData,
    requests
  };
}
