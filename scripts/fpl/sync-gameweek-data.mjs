// Saves the post-deadline snapshot for the configured league.
// Calculations live in core/fpl-live-data.js.
import path from "node:path";
import { PROJECT_ROOT, config, liveData, requestedGameweek, writeStatus, alreadySynced, writeSnapshot } from "../lib/fpl-node.mjs";

const outputDirectory = path.resolve(PROJECT_ROOT, config.outputDirectory || "public/data/gameweeks");
const allowPendingStatus = process.env.ALLOW_PENDING_STATUS === "1";
const requested = requestedGameweek();

const bootstrap = await liveData.request("/bootstrap-static/");
const event = requested
  ? bootstrap.events.find(item => item.id === requested)
  : bootstrap.events.find(item => item.is_current) || bootstrap.events.find(item => item.is_next);
if (!event) throw new Error("Could not identify the requested gameweek.");

const status = ready => ({
  leagueId: Number(config.leagueId),
  gameweek: Number(event.id),
  ready,
  deadlinePassed: new Date(event.deadline_time).getTime() <= Date.now(),
  message: ready
    ? `Gameweek ${event.id} post-deadline data is ready.`
    : `Gameweek ${event.id} data is not available until its deadline (${event.deadline_time}).`
});

if (new Date(event.deadline_time).getTime() > Date.now()) {
  if (!allowPendingStatus) throw new Error(`Gameweek ${event.id} picks are private until the deadline (${event.deadline_time}).`);
  await writeStatus(outputDirectory, "FPL_GAMEWEEK_STATUS", status(false));
  console.log(status(false).message);
} else if (!requested && allowPendingStatus && await alreadySynced(outputDirectory, event.id)) {
  console.log(`Gameweek ${event.id} data is already synchronized.`);
} else {
  const payload = await liveData.loadLeague(config.leagueId, { gameweek: event.id });
  delete payload.source.live;
  payload.source.privacy = "Aggregated data only. Manager IDs, manager names and the raw league roster are not stored.";
  const isNewest = await writeSnapshot(outputDirectory, "FPL_GAMEWEEK_SNAPSHOT", "gameweekData", payload);
  if (isNewest) await writeStatus(outputDirectory, "FPL_GAMEWEEK_STATUS", status(true));
}
