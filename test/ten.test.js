import test from "node:test";
import assert from "node:assert/strict";
import { readTarget, errorMs } from "../public/ten.js";

test("stopwatch ranks early and late presses by equal distance", () => {
  assert.equal(errorMs(10000), 0);
  assert.equal(errorMs(10030), 30);
  assert.equal(errorMs(9970), errorMs(10030));
});
test("stopwatch accepts only a known mode and a bounded whole millisecond", () => {
  assert.deepEqual(readTarget("#ten/blind/30000"), {
    mode: "blind",
    ms: 30000,
  });
  assert.deepEqual(readTarget("#ten/visible/0"), { mode: "visible", ms: 0 });
  for (const value of [
    "#ten/blind/30001",
    "#ten/blind/-1",
    "#ten/other/10500",
    "#ten/blind/10.5",
    "#ten/blind/010",
    "#ten/visible/123/",
  ])
    assert.equal(readTarget(value), null);
});
