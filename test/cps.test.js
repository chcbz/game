import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newRun,
  readHundred,
  hundredRun,
  hundredHit,
  hit,
  readGoal,
  rate,
  intervals,
  paceAt,
} from "../public/cps.js";
test("CPS locks input, counts the first press and excludes the deadline", () => {
  for (const seconds of [1, 5, 10, 30, 60]) {
    const r = newRun(seconds, "space");
    assert.equal(hit(r, "mouse", 200), false);
    assert.equal(r.start, null);
    assert.equal(hit(r, "space", 250.5), true);
    assert.equal(hit(r, "space", 250.4), false);
    assert.equal(hit(r, "touch", 300), false);
    for (let i = 0; i < seconds; i++) {
      assert.ok(hit(r, "space", 250.5 + 1000 * i + 999.9));
    }
    assert.equal(hit(r, "space", 250.5 + 1000 * seconds), false);
    assert.equal(r.taps, seconds + 1);
    assert.deepEqual(r.bins, [2, ...Array(seconds - 1).fill(1)]);
  }
});
test("CPS bounded invitation and decimal rate", () => {
  assert.equal(rate(readGoal("#cps/5/mouse/37")), "7.4");
  assert.deepEqual(
    readGoal("#widget/cps/5/mouse/37"),
    readGoal("#cps/5/mouse/37"),
  );
  assert.equal(readGoal("#widget/cps/1/key/30"), null);
  assert.equal(readGoal("#widget/cps/1/touch/30/foo"), null);
  for (const h of [
    "#cps/0/space/5",
    "#cps/3/touch/2",
    "#cps/1/keys/2",
    "#cps/5/mouse/0",
    "#cps/5/pen/1234567",
    "#cps/5/mouse/2<",
    "#cps/5/mouse/-1",
  ])
    assert.equal(readGoal(h), null);
});

test("CPS compares against whole taps on a bounded, even pace", () => {
  const target = readGoal("#cps/30/touch/150");
  for (let i = 0; i <= 30; i++) assert.equal(paceAt(target, 1000 * i), i * 5);
  assert.equal(paceAt(target, -10), 0);
  assert.equal(paceAt(target, 10999.99), 54);
  assert.equal(paceAt(target, 30010), 150);
  assert.equal(rate(readGoal("#cps/60/right/1")), "0.02");
  assert.equal(readGoal("#cps/61/right/1"), null);
});
test("long tests preserve empty seconds and keep right clicks separate", () => {
  for (const seconds of [30, 60]) {
    const run = newRun(seconds);
    assert.ok(hit(run, "right", 100));
    assert.equal(hit(run, "mouse", 120), false);
    assert.ok(hit(run, "right", seconds * 1000 + 99.9));
    const chunks = intervals(run);
    assert.equal(chunks.length, 6);
    assert.deepEqual(
      chunks.map((g) => g.taps),
      [1, 0, 0, 0, 0, 1],
    );
    assert.equal(chunks[0].cps, seconds === 30 ? "0.2" : "0.1");
    assert.equal(chunks[5].to, seconds);
  }
});

test("battle locks the first input, shares a GO frame and rejects early and late hits", async () => {
  const { battleRound, battleDuration } = await import("../public/cps.js");
  for (const n of [1, 5, 10, 30, 60]) {
    assert.equal(battleDuration("#battle/" + n), n);
    const round = battleRound(n);
    assert.equal(round.press(0, "touch", 10), false);
    assert.equal(round.press(1, "key", 20), false);
    round.go(50);
    assert.equal(round.start, null);
    round.press(1, "touch", 100);
    assert.equal(round.press(1, "touch", 200), false);
    round.go(2020.5);
    round.go(2222);
    assert.equal(round.press(1, "touch", 2020.4), false);
    assert.equal(round.press(0, "key", 2030), false);
    for (const i of [0, 1]) {
      assert.ok(round.press(i, "touch", 2020.5));
      assert.ok(round.press(i, "touch", 2020.49 + n * 1000));
      assert.equal(round.press(i, "touch", 2020.5 + n * 1000), false);
      assert.equal(round.runs[i].taps, 2);
      assert.equal(
        intervals(round.runs[i]).reduce((sum, g) => sum + g.taps, 0),
        2,
      );
    }
  }
  for (const hash of [
    "#battle/0",
    "#battle/01",
    "#battle/60/3",
    "#battle/600",
    "#battle/2",
    "#cps/5",
  ])
    assert.equal(battleDuration(hash), null);
});

test("100 presses use first and final timestamps, not 100 intervals", () => {
  for (const input of ["space", "mouse", "right", "touch", "pen"]) {
    const r = hundredRun(input);
    assert.equal(hundredHit(r, "other", 0), false);
    assert.equal(r.start, null);
    for (let i = 0; i < 100; i++)
      assert.ok(hundredHit(r, input, 100.5 + i * 125));
    assert.deepEqual(r.splits, [3000, 6125, 9250, 12375]);
    assert.equal(hundredHit(r, input, 15000), false);
    assert.equal(r.taps, 100);
    assert.deepEqual(readHundred("#hundred/" + input + "/12375"), {
      input,
      ms: 12375,
    });
  }
  const r = hundredRun();
  assert.ok(hundredHit(r, "mouse", 0));
  assert.equal(hundredHit(r, "space", 40), false);
  assert.equal(hundredHit(r, "mouse", -1), false);
  for (const suffix of [
    "mouse/0",
    "space/01",
    "touch/-5",
    "pen/1.2",
    "right/1234567890",
    "other/33",
    "mouse/2/x",
  ])
    assert.equal(readHundred("#hundred/" + suffix), null);
});
