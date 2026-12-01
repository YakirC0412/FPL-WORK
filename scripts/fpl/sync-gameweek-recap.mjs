// Saves the final summary for the configured league, once FPL confirms the gameweek.
// Calculations live in core/fpl-live-recap.js.
import path from "node:path";
import { PROJECT_ROOT, config, liveData, liveRecap, requestedGameweek, writeStatus, alreadySynced, writeSnapshot } from "../lib/fpl-node.mjs";

const outputDirectory = path.resolve(PROJECT_ROOT, config.recapOutputDirectory || "public/data/recaps");
const allowPendingStatus = process.env.ALLOW_PENDING_STATUS === "1";
const checkCurrentGameweek = process.env.CHECK_CURRENT_GAMEWEEK === "1";
const requested = requestedGameweek();

const bootstrap = await liveData.request("/bootstrap-static/");
const event = requested
  ? bootstrap.events.find(item => item.id === requested)
  : checkCurrentGameweek
    ? bootstrap.events.find(item => item.is_current) || bootstrap.events.find(item => item.is_next)
    : bootstrap.events.filter(item => item.finished && item.data_checked).at(-1);
if (!event) throw new Error("Could not identify the requested gameweek.");

const status = ready => ({
  leagueId: Number(config.leagueId),
  gameweek: Number(event.id),
  ready,
  finished: Boolean(event.finished),
  dataChecked: Boolean(event.data_checked),
  message: ready
    ? `Gameweek ${event.id} final recap is ready.`
    : `Gameweek ${event.id} is not final yet. FPL finished=${Boolean(event.finished)}, data_checked=${Boolean(event.data_checked)}.`
});

if (!event.finished || !event.data_checked) {
  if (!allowPendingStatus) throw new Error(`Gameweek ${event.id} is not final yet. Recap sync requires finished and data-checked FPL results.`);
  await writeStatus(outputDirectory, "FPL_RECAP_STATUS", status(false));
  console.log(status(false).message);
} else if (checkCurrentGameweek && await alreadySynced(outputDirectory, event.id)) {
  console.log(`Gameweek ${event.id} recap is already synchronized.`);
} else {
  const payload = await liveRecap.loadLeague(config.leagueId, { gameweek: event.id });
  delete payload.source.live;
  payload.source.privacy = "Only aggregated player data and the manager/team names required by the recap graphic are stored. Entry IDs, raw squads and individual transfer histories are not stored.";
  const isNewest = await writeSnapshot(outputDirectory, "FPL_RECAP_SNAPSHOT", "recapData", payload);
  if (isNewest) await writeStatus(outputDirectory, "FPL_RECAP_STATUS", status(true));
}
