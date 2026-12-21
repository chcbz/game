import test from "node:test";
import assert from "node:assert/strict";
import { summary, readTarget, soundTarget } from "../public/reaction.js";
test("target accepts only a five-trial median within the timer bounds", () => {
  assert.equal(readTarget("#rt5/0"), 0);
  assert.equal(readTarget("#rt5/257"), 257);
  assert.equal(readTarget("#rt5/60000"), 60000);
  for (const value of [
    "#rt5/-1",
    "#rt5/60001",
    "#rt5/1.5",
    "#rt5/01",
    "#rt5/3?x",
    "#shared",
    "#rt5/<img>",
  ])
    assert.equal(readTarget(value), null);
});

test("five valid attempts: numeric median, rounded average, best and unchanged history", () => {
  const times = Object.freeze([590, 220, 201, 224, 215]);
  assert.deepEqual(summary(times), { median: 220, mean: 290, best: 201 });
  assert.deepEqual(summary([999, 1000, 9, 10, 10]), {
    median: 10,
    mean: 406,
    best: 9,
  });
});

test("sound challenges never set visual targets", () => {
  assert.equal(soundTarget("#sound/251"), 251);
  assert.equal(readTarget("#sound/251"), null);
  for (const hash of [
    "#sound",
    "#rt5/251",
    "#sound/01",
    "#sound/-1",
    "#sound/60001",
    "#sound/20/2",
  ])
    assert.equal(soundTarget(hash), null);
});
