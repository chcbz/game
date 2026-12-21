import test from "node:test";
import assert from "node:assert/strict";
import { games } from "../public/catalog.js";
import {
  newMatch,
  round,
  press,
  advance,
  result,
  deviceBest,
  award,
  bot,
  lit,
  beatAt,
} from "../public/engine.js";

test("rhythm markers meet on the scoring beat and match the green zone", () => {
  for (let i = 0; i < 8; i++) {
    for (const t of [0, 164, 165, 300, 435, 436, 599]) {
      const time = i * 600 + t;
      const beat = beatAt(time);
      assert.equal(beat.left === 50, t === 300);
      assert.equal(beat.slot, i);
      assert.equal(beat.hit, beat.left >= 27.5);
      const r = fixed("beat");
      press(r, 0, time);
      press(r, 0, i * 600 + 599);
      assert.equal(r.p[0].points, t >= 165 && t <= 435 ? 1 : -1);
      assert.equal(r.p[0].hits, Number(beat.hit));
    }
  }
});

test("device records exclude bots, false starts, missed taps and ties", () => {
  const best = {};
  const r = { id: "flash", cue: 1000, p: [{ tap: 999 }, { tap: 1100 }] };
  assert.equal(deviceBest(r, true, best), false);
  assert.equal(deviceBest(r, false, best), true);
  assert.equal(deviceBest(r, false, best), false);
  assert.equal(best.flash, 100);
  r.id = "reverse";
  r.p[0].tap = 1210;
  deviceBest(r, true, best);
  assert.equal(best.reverse, 210);
  r.id = "clock";
  r.p = [
    { tap: null, points: 0 },
    { tap: 2320, points: -320 },
  ];
  deviceBest(r, false, best);
  assert.equal(best.clock, 320);
  r.p[0] = { tap: 2000, points: 0 };
  assert.equal(deviceBest(r, true, best), true);
  assert.equal(best.clock, 0);
  r.id = "tug";
  r.p = [{ points: 0 }, { points: 22 }];
  assert.equal(deviceBest(r, true, best), false);
  deviceBest(r, false, best);
  assert.equal(best.tug, 22);
});

test("all players compete before crowning a winner, byes and draws included", () => {
  for (let n = 3; n <= 8; n++)
    for (let seed = 0; seed < 25; seed++)
      for (let mode of ["cup", "relay"]) {
        let m = newMatch(mode, n, seed);
        let players = new Set();
        const before = m.queue.slice();
        award(m, -1);
        assert.deepEqual(m.queue, before);
        while (m.champ === null) {
          assert.ok(m.turn < 65);
          assert.notEqual(m.queue[0], m.queue[1]);
          players.add(m.queue[0]);
          players.add(m.queue[1]);
          award(m, seed % 3 === 2 ? m.turn % 2 : seed % 2);
        }
        assert.equal(players.size, n);
        if (mode === "cup") assert.equal(m.turn, n);
        else assert.equal(m.score[m.champ], Math.max(3, n - 1));
      }
});
test("daily sequence includes all games and reproduces the same bots", () => {
  const m = newMatch("daily", 2, 20260812),
    seen = new Set();
  for (let i = 0; i < 12; i++) {
    m.turn = i;
    let r = round(m);
    assert.deepEqual(r, round({ ...m }));
    seen.add(r.id);
    const moves = bot(r, m.seed + i);
    assert.deepEqual(moves, bot(r, m.seed + i));
    for (const t of moves) press(r, 1, t);
    advance(r, r.duration);
    assert.ok([-1, 0, 1].includes(result(r)));
  }
  assert.equal(seen.size, 12);
});
function fixed(id) {
  return round(newMatch("duel", 2, 47), id);
}
test("reaction timing and false start", () => {
  for (const id of ["flash", "reverse"]) {
    let r = fixed(id);
    press(r, 0, -1);
    assert.equal(r.end, undefined);
    press(r, 1, r.cue - 1);
    assert.equal(result(r), 0);
    r = fixed(id);
    press(r, 1, r.cue);
    assert.equal(result(r), 1);
  }
});
test("scoring, presses after deadline and per-slot deduplication", () => {
  for (const [id, when] of Object.entries({
    bank: (r) => r.cue - 1,
    stop: (r) => r.target * 10,
    clock: (r) => r.time * 1000,
    tug: () => 2,
    dash: () => 2,
    beat: () => 300,
    odd: (r) => r.values.findIndex((x) => x % 2) * 700,
    match: (r) => r.values.findIndex((x) => x % 2) * 700,
    echo: (r) => r.count * 420,
  })) {
    const r = fixed(id);
    press(r, 0, when(r));
    press(r, 1, r.duration);
    assert.equal(result(r), 0, id);
    if (["beat", "odd", "match"].includes(id)) {
      press(r, 0, when(r));
      assert.equal(r.p[0].points, 1);
    }
  }
  const r = fixed("guard");
  for (let i = 0; i < 6; i++)
    if (r.p[0].shield !== lit(r, i)) press(r, 0, i * 1000 + 200);
  advance(r, 6000);
  assert.equal(r.p[0].points, 6);
});

test("both reactions are scored once, independent of input order and rounded to the displayed millisecond", () => {
  for (const id of ["flash", "reverse"]) {
    for (const [left, right, winner] of [
      [218, 247, 0],
      [411, 245, 1],
      [213.1, 213.4, -1],
      [170.51, 170.49, 1],
    ]) {
      const r = fixed(id);
      press(r, 1, r.cue + right);
      assert.equal(r.done, undefined);
      assert.equal(result(r), 1);
      press(r, 1, r.cue + right + 20);
      assert.equal(r.p[1].tap, r.cue + right);
      press(r, 0, r.cue + left);
      assert.equal(result(r), winner);
      assert.equal(r.done, true);
    }
    const r = fixed(id);
    press(r, 0, r.duration);
    assert.equal(result(r), -1);
  }
});
