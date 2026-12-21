import test from "node:test";
import assert from "node:assert/strict";
import { week } from "../public/daily.js";
import {
  compareDaily,
  dailyStreak,
  recordDaily,
  round,
} from "../public/engine.js";
import { games } from "../public/catalog.js";
import { collections } from "../content.js";

test("calendar crosses leap day and preserves the original daily deck order", () => {
  const daily = collections.find((c) => c.slug === "daily-challenge");
  const deck = daily.ids.split(" ");
  assert.deepEqual(
    deck,
    games.map((g) => g[0]),
  );
  const entries = week("2028-03-01");
  assert.equal(entries.length, 7);
  assert.equal(entries[1].iso, "2028-02-29");
  assert.equal(entries[6].seed, 20280224);
  for (const { opening, seed } of entries)
    assert.deepEqual(
      opening,
      [0, 1, 2].map((turn) => round({ seed, turn }, null, deck).id),
    );
  assert.equal(week("2027-01-01")[1].seed, 20261231);
});
test("practice, idle or unfinished games cannot backfill a day; wins counted once and best score retained", () => {
  const state = { days: [], dailyWins: 0 };
  const today = "2027-01-01";
  const win = {
    mode: "daily",
    champ: 0,
    score: [2, 1],
    seed: 20270101,
    started: "beat",
  };
  for (const change of [
    { mode: "solo" },
    { started: null },
    { champ: null },
    { seed: 20261231 },
  ]) {
    recordDaily(state, { ...win, ...change }, today);
    assert.deepEqual(state, { days: [], dailyWins: 0 });
  }
  const loss = { ...win, champ: 1, score: [0, 2] };
  recordDaily(state, loss, today);
  assert.equal(state.dailyWins, 0);
  assert.equal(dailyStreak(state.days, today), 1);
  recordDaily(state, win, today);
  recordDaily(state, { ...win, score: [2, 0] }, today);
  recordDaily(state, loss, today);
  assert.equal(state.dailyWins, 1);
  assert.deepEqual(state.days, [today]);
  assert.deepEqual(state.dailyScores[today], [2, 0]);
  assert.equal(dailyStreak(["2026-12-31", today], "2027-01-02"), 2);
  assert.equal(dailyStreak(state.days, "2027-01-03"), 0);
});

test("daily comparison ranks narrow losses ahead of shutouts and keeps ties", () => {
  const scores = [
    [0, 2],
    [1, 2],
    [2, 1],
    [2, 0],
  ];
  for (const [i, score] of scores.entries())
    for (const [j, target] of scores.entries())
      assert.equal(compareDaily(score, target), Math.sign(i - j));
});
