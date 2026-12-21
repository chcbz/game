import test from "node:test";
import assert from "node:assert/strict";
import { games } from "../public/catalog.js";
import {
  newMatch,
  round,
  press,
  advance,
  result,
  award,
  bot,
  lit,
} from "../public/engine.js";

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
