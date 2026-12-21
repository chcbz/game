import { test } from "node:test";
import assert from "node:assert/strict";
import { newRun, hit, readGoal, rate } from "../public/cps.js";
test("CPS locks input, counts the first press and excludes the deadline", () => {
  for (const seconds of [1, 5, 10]) {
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
