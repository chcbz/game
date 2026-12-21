import test from "node:test";
import assert from "node:assert/strict";
import {
  recentTests,
  summary,
  readTarget,
  soundTarget,
} from "../public/reaction.js";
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

test("classroom compares matched differences, not unrelated group medians", async () => {
  const { groupSummary } = await import("../public/reaction.js");
  assert.equal(groupSummary([]), null);
  const runs = [
    { audio: 300, visual: 200 },
    { audio: 400, visual: 400 },
    { audio: 200, visual: 230 },
  ];
  assert.deepEqual(groupSummary(runs), {
    gap: 0,
    audio: 1,
    visual: 1,
    ties: 1,
  });
  assert.deepEqual(groupSummary([...runs, { audio: 201, visual: 200 }]), {
    gap: 0.5,
    audio: 1,
    visual: 2,
    ties: 1,
  });
});

test("history keeps only the latest ten valid numeric medians and safe dates", () => {
  const rows = Array.from({ length: 12 }, (_, ms) => ({
    day: "2026-01-01",
    ms,
  }));
  assert.deepEqual(recentTests(null), []);
  assert.deepEqual(
    recentTests([
      ...rows,
      null,
      { day: "<img>", ms: 123 },
      { ...rows[1], ms: "=1+1" },
      { ...rows[1], ms: 60001 },
    ]),
    rows.slice(2),
  );
});
