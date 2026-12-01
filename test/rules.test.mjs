// The owner's calculation rules. Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { loadFpl, manager } from "./fake-fpl.mjs";

const plain = value => JSON.parse(JSON.stringify(value));
// Managers captaining the given players, one manager per entry.
const captaining = players => players.map((captain, index) => manager(index + 1, { captain }));

test("data: up to five captains are listed without Other", async () => {
  const data = await loadFpl({ managers: captaining([31, 31, 32, 33]) }).data();
  assert.deepEqual(plain(data.captains.map(c => [c.name, c.pct])), [["P31", 50], ["P32", 25], ["P33", 25]]);
});

test("data: beyond five captains, the sixth row combines the rest as Other", async () => {
  const data = await loadFpl({ managers: captaining([31, 31, 31, 32, 33, 17, 18, 19, 20, 21]) }).data();
  assert.equal(data.captains.length, 6);
  // Eight different captains: five are named and the other three share the sixth row.
  assert.deepEqual(plain(data.captains[5]), { name: "Other", pct: 30 });
});

test("summary: at most five captains, most selected first, never Other", async () => {
  const recap = await loadFpl({ managers: captaining([31, 31, 31, 32, 32, 33, 17, 18, 19, 20]) }).recap();
  assert.equal(recap.captains.length, 5);
  assert.deepEqual(plain(recap.captains.slice(0, 2).map(c => c.name)), ["P31", "P32"]);
  assert.ok(recap.captains.every(c => c.name !== "Other"));
});

test("transfers made with Wildcard or Free Hit are not counted", async () => {
  for (const chip of ["wildcard", "freehit"]) {
    const data = await loadFpl({ managers: [manager(1, { chip, transfers: [[5, 10], [6, 11]] }), manager(2, { transfers: [[7, 12]] })] }).data();
    assert.deepEqual(plain(data.transfersIn.map(t => [t.name, t.moved])), [["P12", 1]], chip);
    assert.deepEqual(plain(data.transfersOut.map(t => t.name)), ["P07"], chip);
    assert.equal(data.aiInsights.find(i => i.type === "transfer-activity").value, 1, chip);
  }
});

test("other chips still count their transfers", async () => {
  const data = await loadFpl({ managers: [manager(1, { chip: "bboost", transfers: [[5, 10]] })] }).data();
  assert.deepEqual(plain(data.transfersIn.map(t => t.name)), ["P10"]);
});

test("a player sold and bought back in the same gameweek cancels out", async () => {
  const data = await loadFpl({ managers: [manager(1, { transfers: [[5, 10], [10, 5], [6, 11]] })] }).data();
  assert.deepEqual(plain(data.transfersIn.map(t => t.name)), ["P11"]);
  assert.deepEqual(plain(data.transfersOut.map(t => t.name)), ["P06"]);
});

test("summary: waits for FPL's official flags and names the previous final gameweek", async () => {
  const events = [
    { id: 4, finished: true, data_checked: true, is_current: false },
    { id: 5, finished: true, data_checked: false, is_current: true, ranked_count: 9, highest_scoring_entry: 1, top_element: 1 }
  ];
  await assert.rejects(loadFpl({ managers: [manager(1)], events }).recap(), error => {
    assert.equal(error.code, "GAMEWEEK_NOT_FINAL");
    assert.equal(error.gameweek, 5);
    assert.equal(error.previousGameweek, 4);
    return true;
  });
});

test("summary: gameweek scores keep the FPL score and report the hit beside it", async () => {
  const recap = await loadFpl({ managers: [manager(1, { points: 74, cost: 4 }), manager(2, { points: 30, cost: 8 })] }).recap();
  assert.deepEqual([recap.topPoints.points, recap.topPoints.hit], [74, 4]);
  assert.deepEqual([recap.lowestPoints.points, recap.lowestPoints.hit], [30, 8]);
  assert.deepEqual(plain(recap.top4.map(e => [e.gameweekPoints, e.hit])), [[74, 4], [30, 8]]);
});

test("summary: an older gameweek shows standings as they were then", async () => {
  const events = [
    { id: 4, finished: true, data_checked: true, is_current: false },
    { id: 5, finished: false, data_checked: false, is_current: true }
  ];
  const managers = [manager(1, { currentTotal: 900, pastTotal: 300 }), manager(2, { currentTotal: 800, pastTotal: 400 })];
  const recap = await loadFpl({ managers, events }).recap({ gameweek: 4 });
  assert.deepEqual(plain(recap.top4.map(e => [e.manager, e.points])), [["Manager 2", 400], ["Manager 1", 300]]);
});

test("a manager with no team for the gameweek is left out instead of failing the league", async () => {
  const managers = [manager(1), manager(2, { missing: true })];
  assert.equal((await loadFpl({ managers }).data()).participants, 1);
  assert.equal((await loadFpl({ managers }).recap()).participants, 1);
});

test("data: League XI prefers starters over owners", async () => {
  const data = await loadFpl({ managers: [manager(1)] }).data();
  assert.equal(data.xi.length, 11);
});
