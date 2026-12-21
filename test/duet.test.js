import test from "node:test";
import assert from "node:assert/strict";
import {
  chart,
  tempos,
  makeRun,
  summary,
  judge,
  strike,
  invite,
} from "../public/duet-rules.js";

test("16-beat duet: six doubles and first input per player at each tempo", () => {
  for (const bpm of tempos) {
    const r = makeRun(bpm);
    for (const [i, n] of chart.entries()) {
      const t = i * r.step;
      if (n !== "R") assert.ok(strike(r, 0, t - 60));
      if (n !== "L") assert.ok(strike(r, 1, t + 30));
      assert.equal(strike(r, n === "R" ? 1 : 0, t + 180), false);
    }
    assert.deepEqual(summary(r), {
      hits: 16,
      duos: 6,
      combo: 16,
      best: 16,
      marks: Array(16).fill("hit"),
    });
  }
});
test("sync, timing boundaries, silence and extra taps", () => {
  const r = makeRun(120);
  assert.equal(strike(r, 0, -251), false);
  assert.equal(strike(r, 0, 7750), false);
  assert.equal(strike(r, 1, NaN), false);
  strike(r, 0, -150);
  assert.equal(judge(r, 0), "hit");
  strike(r, 1, 650);
  assert.equal(judge(r, 1), "hit");
  strike(r, 0, 1151);
  assert.equal(judge(r, 2), "late");
  strike(r, 0, 1450);
  strike(r, 1, 1541);
  assert.equal(judge(r, 3), "split");
  strike(r, 1, 1849);
  assert.equal(judge(r, 4), "early");
  strike(r, 0, 2500);
  strike(r, 1, 2500);
  assert.equal(judge(r, 5), "extra");
  strike(r, 1, 3500);
  assert.equal(judge(r, 7), "miss");
  assert.equal(summary(r).best, 2);
  assert.equal(summary(r).combo, 0);
  assert.equal(summary(makeRun(100)).hits, 0);
});
test("only supported tempos and whole team targets are accepted", () => {
  for (const h of [
    "#duet/100/00",
    "#duet/100/17",
    "#duet/100/-1",
    "#duet/60/1",
    "#duet/120/8/x",
  ])
    assert.equal(invite(h), null);
  assert.deepEqual(invite("#duet/80/0"), { bpm: 80, goal: 0 });
  assert.deepEqual(invite("#duet/120/16"), { bpm: 120, goal: 16 });
  assert.deepEqual(invite("#duet/100"), { bpm: 100, goal: null });
  assert.throws(() => makeRun(0));
});

test("custom duet links preserve tempo, score and exactly 16 valid notes", () => {
  const id = "llrbrrlbllrbrrlb";
  const notes = [...id.toUpperCase()];
  for (const bpm of tempos) {
    const link = "#duet/" + bpm + "/" + id;
    assert.deepEqual(invite(link), { bpm, notes, goal: null });
    assert.deepEqual(invite(link + "/0"), { bpm, notes, goal: 0 });
    const run = makeRun(bpm, notes);
    notes.forEach((n, i) => {
      if (n !== "R") strike(run, 0, i * run.step);
      if (n !== "L") strike(run, 1, i * run.step);
    });
    assert.equal(summary(run).hits, 16);
    assert.equal(summary(run).duos, 4);
  }
  for (const invalid of [
    id + "l",
    id.slice(1),
    id.toUpperCase(),
    "l".repeat(16),
    "lr".repeat(8),
    id + "/17",
    id + "/01",
    id + "/16/1",
  ])
    assert.equal(invite("#duet/100/" + invalid), null);
  assert.throws(() => makeRun(80, ["B"]), RangeError);
});
