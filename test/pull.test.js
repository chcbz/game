import test from "node:test";
import assert from "node:assert/strict";
import { readPull, schedule, total } from "../public/pull.js";
import { round, press, result, signalTime } from "../public/engine.js";
const tug = () => round({ turn: 0, seed: 17 }, "tug");
test("5-second pace links stay bounded and replay their actual five counts", () => {
  for (const hash of [
    "#pull/1-2-3-4",
    "#pull/00-2-3-1-4",
    "#pull/0-0-0-0-0",
    "#pull/1-2-3-4-100",
    "#pull/1-2-3-4-5-6",
    "#pull/1-2-3-4-5?x",
  ])
    assert.equal(readPull(hash), null);
  for (const bins of [
    [9, 7, 6, 5, 3],
    [0, 99, 0, 1, 0],
    [99, 99, 99, 99, 99],
  ]) {
    const pace = readPull("#pull/" + bins.join("-"));
    assert.deepEqual(pace, bins);
    const r = tug();
    const times = schedule(pace);
    assert.equal(times.length, total(bins));
    assert.ok(
      times.every((t, i) => t > 0 && t < 5000 && (!i || t > times[i - 1])),
    );
    times.forEach((t) => press(r, 1, t));
    assert.deepEqual(r.p[1].bins, bins);
    assert.equal(result(r), 1);
  }
});
test("pull starts on a visible frame and credits only the half-open five-second window", () => {
  const r = tug();
  assert.equal(signalTime(r, 100, 500), -1);
  assert.equal(signalTime(r, 100, 600, true), 0);
  for (const t of [-1, 0, 999.99, 1000, 3000, 4999.99, 5000])
    press(r, 0, signalTime(r, 100, 600 + t));
  assert.deepEqual(r.p[0].bins, [2, 1, 0, 1, 1]);
  assert.equal(r.p[0].points, 5);
  for (const t of schedule([1, 1, 1, 1, 1])) press(r, 1, t);
  assert.equal(result(r), -1);
  press(r, 0, 4999.999);
  assert.equal(result(r), 0);
});
