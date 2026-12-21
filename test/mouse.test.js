import { test } from "node:test";
import assert from "node:assert/strict";
import { sample, settings } from "../public/mouse-rules.js";

test("mouse links contain only a known button, threshold and mode", () => {
  assert.deepEqual(settings("#mouse/right/40/free"), {
    button: "right",
    limit: 40,
    mode: "free",
  });
  for (const invalid of [
    "#mouse/left/0/slow",
    "#mouse/extra/80/slow",
    "#mouse/right/80/free/25",
    "#mouse/left/080/free",
    "#mouse/middle/40/live",
  ])
    assert.equal(settings(invalid), null);
});
test("guided clicks include extras on first and last cue without advancing the prompt", () => {
  const r = sample(settings("#mouse/right/80/slow"));
  for (let i = 0; i < 10; i++) {
    assert.equal(r.press(0, 1000 * i), false);
    assert.equal(r.press(2, 1000 * i), true);
    if (i === 0 || i === 9) assert.ok(r.press(2, 1000 * i + 23));
    assert.equal(r.stats.cues, i + 1);
    r.ready();
  }
  assert.equal(r.stats.downs, 12);
  assert.equal(r.stats.short, 2);
  assert.equal(r.stats.last, 23);
  assert.equal(r.stats.min, 23);
  assert.equal(r.stats.done, true);
  assert.equal(r.press(2, 20000), false);
  assert.equal(r.stats.recent.length, 10);
});
test("mouse timestamps include zero, ignore invalid order and use strict boundaries", () => {
  const r = sample(settings("#mouse/middle/120/free"));
  for (const t of [0, 0, 120, 239.9]) assert.ok(r.press(1, t));
  for (const t of [-1, NaN, Infinity, 239]) assert.equal(r.press(1, t), false);
  assert.equal(r.stats.short, 2);
  assert.equal(r.stats.min, 0);
  assert.equal(r.stats.downs, 4);
  r.disconnect();
  r.press(1, 240);
  assert.equal(r.stats.short, 2);
  assert.equal(r.stats.waiting, false);
});
