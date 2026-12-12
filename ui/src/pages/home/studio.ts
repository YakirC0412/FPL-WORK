// Reading the league and the FPL calendar for the home page. The calculations stay in core/ (loaded as
// assets/fpl-live-data.js); this file only asks the three questions the home page needs answered.

type Core = {
  request: (path: string) => Promise<any>;
  checkAvailability?: () => Promise<{ updating: boolean | null }>;
  readLeague: (leagueId: number) => Promise<{ league: { id: number; name: string }; entries: unknown[] }>;
  FplLiveDataError: new (...args: any[]) => Error & { code?: string };
};
declare global { interface Window { FPLLiveData?: Core } }

const core = (): Core => {
  if (!window.FPLLiveData) throw new Error("The FPL data module did not load. Reload the page and try again.");
  return window.FPLLiveData;
};

/** Accepts a number, or the whole standings address copied from the FPL website. */
export function parseLeagueId(input: string): number | null {
  const text = input.trim();
  if (!text) return null;
  const fromUrl = text.match(/leagues(?:-classic)?\/(\d{1,9})(?:\/|$|\?)/i) ?? text.match(/[?&]league(?:_?id)?=(\d{1,9})/i);
  const digits = fromUrl?.[1] ?? (/^\d{1,9}$/.test(text) ? text : "");
  const id = Number(digits);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export type LeagueSummary = { id: number; name: string; managers: number };

/** Confirms the league exists and is readable. Reads the standings only, not every manager's team. */
export async function checkLeague(id: number): Promise<LeagueSummary> {
  const { league, entries } = await core().readLeague(id);
  return { id, name: league.name, managers: entries.length };
}

export type GameweekInfo = { id: number; deadline: string; finished: boolean; dataChecked: boolean };
export type Calendar = {
  /** The gameweek FPL calls current (or next, between gameweeks). */
  current: GameweekInfo | null;
  /** The latest gameweek FPL has finished and checked. Summary can only use these. */
  lastFinal: GameweekInfo | null;
};

export async function readCalendar(): Promise<Calendar> {
  const bootstrap = await core().request("/bootstrap-static/");
  const events: any[] = bootstrap.events ?? [];
  const info = (event: any): GameweekInfo => ({ id: event.id, deadline: event.deadline_time, finished: Boolean(event.finished), dataChecked: Boolean(event.data_checked) });
  const current = events.find(event => event.is_current) ?? events.find(event => event.is_next);
  const finals = events.filter(event => event.finished && event.data_checked);
  const last = finals[finals.length - 1];
  return { current: current ? info(current) : null, lastFinal: last ? info(last) : null };
}

export function friendlyLeagueError(error: unknown): string {
  const code = (error as { code?: string })?.code;
  if (code === "LEAGUE_NOT_FOUND") return "FPL could not find that league. Check the number, and that the league is not private to its members only.";
  if (code === "LEAGUE_TOO_LARGE") return "That league is too large for this studio. Use a private league of up to a few thousand managers.";
  if (code === "EMPTY_LEAGUE") return "That league has no managers yet.";
  if (code === "GAME_UPDATING") return "FPL is updating the game right now. This usually takes 30 to 60 minutes after a gameweek starts. Try again later.";
  if (code === "PROXY_UNAVAILABLE" || code === "PROXY_NOT_CONFIGURED") return "The FPL data service is not reachable right now. Try again in a minute.";
  return (error as Error)?.message || "The league could not be loaded. Please try again.";
}

/* ---------- Recent leagues (this browser only) ---------- */

const RECENT_KEY = "fpl-studio-recent-leagues-v1";

export function readRecent(): LeagueSummary[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as LeagueSummary[];
    return Array.isArray(list) ? list.filter(item => item && Number.isInteger(item.id) && typeof item.name === "string").slice(0, 5) : [];
  } catch { return []; }
}

export function rememberLeague(league: LeagueSummary): LeagueSummary[] {
  const next = [league, ...readRecent().filter(item => item.id !== league.id)].slice(0, 5);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage blocked: the list is simply not kept */ }
  return next;
}

export function forgetLeague(id: number): LeagueSummary[] {
  const next = readRecent().filter(item => item.id !== id);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

/** Where each tool opens. Both editors read the league number from the address. */
export const toolUrl = (tool: "data" | "summary", leagueId: number) =>
  `./app/${tool === "data" ? "gameweek-data-v2" : "gameweek-recap-v2"}.html?league=${leagueId}`;

/** Is FPL in its update window (league data unavailable)? true, false, or null when it could not be told. */
export async function checkFplUpdating(): Promise<boolean | null> {
  const core = window.FPLLiveData;
  if (!core?.checkAvailability) return null;
  return (await core.checkAvailability()).updating;
}
