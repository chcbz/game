import test from "node:test";
import assert from "node:assert/strict";
import { square, session, rounds } from "../public/touch-rules.js";
test("touch grid samples only inside the pad and does not interpolate", () => {
  for (const [x, y] of [
    [1, 0],
    [0, 1],
    [-0.1, 0.5],
    [NaN, 0.1],
  ])
    assert.equal(square(x, y), null);
  assert.equal(square(0, 0), 0);
  assert.equal(square(0.999, 0.999), 23);
  const s = session();
  s.down(30, square(0, 0));
  s.move(30, square(0.999, 0.999));
  s.move(30, null);
  s.move(9, 13);
  assert.deepEqual([...s.visited], [0, 23]);
  assert.equal(s.peak, 1);
  s.clear();
  assert.equal(s.points.size, 0);
  assert.equal(s.visited.size, 2);
});
test("two touches in the same square count as two but cannot pass both targets", () => {
  const s = session();
  s.down(1, 6);
  s.down(2, 6);
  assert.equal(s.peak, 2);
  assert.equal(s.advance(), false);
  s.move(2, 17);
  s.down(3, 5);
  assert.equal(s.advance(), false);
  s.up(3);
  assert.ok(s.advance());
  s.up(2);
  s.move(1, 1);
  s.down(3, 22);
  assert.equal(s.advance(), false);
  s.clear();
  assert.equal(s.peak, 3);
  assert.equal(s.round, 1);
});
test("each pair needs distinct contacts and a release, never a sixth round", () => {
  const s = session();
  for (const [a, b] of rounds) {
    s.down(8, a);
    s.move(8, b);
    assert.equal(s.ready, false);
    s.down(7, a);
    assert.ok(s.advance());
    assert.equal(s.advance(), false);
    s.up(8);
    s.up(7);
  }
  assert.equal(s.round, 5);
  assert.equal(s.ready, false);
});
test("full screen scans cover distinct edge positions in both orientations", () => {
  for (const [w, h] of [
    [8, 12],
    [12, 8],
  ]) {
    const visited = new Set();
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++)
        visited.add(square((x + 0.5) / w, (y + 0.5) / h, w, h));
    assert.equal(visited.size, 96);
    assert.equal(square(0, 0, w, h), 0);
    assert.equal(square(0.999999, 0.999999, w, h), 95);
    assert.equal(square(1, 0.5, w, h), null);
  }
});
