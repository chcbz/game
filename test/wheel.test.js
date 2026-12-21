import test from "node:test";
import assert from "node:assert/strict";
import { games } from "../public/catalog.js";
import { selection, maskOf, drawState, readDraw } from "../public/wheel.js";
test("every wheel subset draws all candidates once and points to the correct sector", () => {
  const full = maskOf(games.map((g) => g[0]));
  assert.equal(full, 4095);
  for (let mask = 0; mask <= full; mask++) {
    const selected = selection(mask);
    assert.equal(maskOf(selected), mask);
    if (selected.length < 2) {
      assert.equal(drawState(mask, 513, 1), null);
      continue;
    }
    const seen = [];
    for (let i = 1; i <= selected.length; i++) {
      const result = drawState(mask, 513, i);
      assert.deepEqual(
        result.sectors,
        selected.filter((id) => !seen.includes(id)),
      );
      const index = result.sectors.indexOf(result.winner);
      assert.ok(index >= 0);
      assert.ok(
        Math.abs(result.angle + (index * 360) / result.sectors.length + 90) <
          1e-8,
      );
      seen.push(result.winner);
      assert.deepEqual(seen, result.picked);
      assert.deepEqual(readDraw(result.hash), result);
    }
    assert.equal(drawState(mask, 513, seen.length + 1), null);
  }
});
test("draw fragments reject invalid seeds, unknown games and out of range positions", () => {
  for (const bad of [
    "#spin/0/1/1",
    "#spin/1/1/1",
    "#spin/4096/1/1",
    "#spin/3/1/3",
    "#spin/3/4294967296/1",
    "#spin/3/01/1",
    "#spin/3/0/0",
    "#spin/3/0/1/evil",
  ])
    assert.equal(readDraw(bad), null);
  assert.equal(readDraw("#spin/3/0/2").step, 2);
  assert.equal(readDraw("#spin/3/4294967295/1").step, 1);
});

test("published full wheel example keeps its playing order", () => {
  assert.deepEqual(
    readDraw("#spin/4095/513/12").picked,
    "dash beat clock odd bank reverse tug stop guard flash match echo".split(
      " ",
    ),
  );
});
