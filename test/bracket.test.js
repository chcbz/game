import test from "node:test";
import assert from "node:assert/strict";
import { newMatch, award } from "../public/engine.js";
import { plan } from "../public/bracket.js";

test("all cup paths agree with the displayed bracket, including byes, draws and player zero", () => {
  for (let n = 3; n <= 8; n++) {
    for (let decisions = 0; decisions < 2 ** (n - 1); decisions++) {
      const m = newMatch("cup", n, decisions);
      const initial = plan(m);
      assert.equal(initial.rows.length, n - 1);
      assert.equal(initial.rows.at(-1).stage, 2);
      assert.deepEqual(initial.byes, m.waiting);
      for (let i = 0; i < n - 1; i++) {
        const before = plan(m);
        const { a, b } = before.rows[i];
        assert.deepEqual([a, b], m.queue.slice(0, 2));
        award(m, -1);
        assert.deepEqual(plan(m), before);
        const side = (decisions >> i) & 1;
        award(m, side);
        assert.equal(plan(m).rows[i].winner, [a, b][side]);
      }
      assert.equal(plan(m).rows.at(-1).winner, m.champ);
      assert.deepEqual(plan(newMatch("cup", n, m.seed)), initial);
    }
  }
});
