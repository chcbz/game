import test from "node:test";
import assert from "node:assert/strict";
import { boards, invitation, evaluate } from "../public/picture-rules.js";
test("picture cards and timed targets preserve each layout and question order", () => {
  const first = boards(513);
  assert.deepEqual(
    first.map((b) => b.asks.map((id) => b.cells.indexOf(id) + 1)),
    [
      [2, 5],
      [1, 4, 2],
      [2, 5, 4, 7],
    ],
  );
  assert.deepEqual(first[0].cells, [5, 2, 4, 7, 1, 8, 0, 6, 3]);
  for (const seed of [0, 1, 513, 914, 628, 20261221, 4294967295]) {
    const { scan, goal, seed: n } = invitation("#card/" + seed);
    assert.ok(scan);
    assert.equal(goal, null);
    const other = invitation("#pic/" + seed + "/0");
    assert.equal(other.goal, 0);
    assert.equal(other.scan, false);
    assert.deepEqual(boards(n), boards(other.seed));
    for (const [i, b] of boards(n).entries()) {
      assert.equal(new Set(b.cells).size, 9);
      assert.equal(new Set(b.asks).size, 2 + i);
      const correct = b.asks.map((id) => b.cells.indexOf(id));
      assert.ok(evaluate(b, correct).every((x) => x.hit));
      assert.ok(
        evaluate(
          b,
          correct.map((x) => (x + 1) % 9),
        ).every((x) => !x.hit),
      );
    }
  }
});
test("picture links reject unsupported modes, numbers and scores", () => {
  for (const h of [
    "#pic/00",
    "#card/1/0",
    "#card/-4",
    "#pic/4294967296",
    "#pic/1/10",
    "#pic/1/1.1",
    "#other/1",
    "#card/1?x",
  ])
    assert.equal(invitation(h), null);
});
