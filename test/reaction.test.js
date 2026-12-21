import test from "node:test";
import assert from "node:assert/strict";
import { summary } from "../public/reaction.js";

test("five valid attempts: numeric median, rounded average, best and unchanged history", () => {
  const times = Object.freeze([590, 220, 201, 224, 215]);
  assert.deepEqual(summary(times), { median: 220, mean: 290, best: 201 });
  assert.deepEqual(summary([999, 1000, 9, 10, 10]), {
    median: 10,
    mean: 406,
    best: 9,
  });
});
