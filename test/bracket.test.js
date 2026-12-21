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

import { sheet } from "../public/sheet.js";
test("print trees retain every numbered match through all rounds and show the champion", () => {
  for (let n = 3; n <= 8; n++) {
    const m = newMatch("cup", n, 513);
    const link = "https://game.chcbz.net/party-games/#v1/cup/" + n + "/513";
    for (let step = 0; step < n; step++) {
      const svg = sheet(plan(m), n, link, false);
      assert.ok(svg.includes('href="' + link + '"'));
      assert.equal((svg.match(/fill="#a1e0c3"/g) || []).length, step);
      for (let i = 1; i < n; i++)
        assert.equal(svg.split(">#" + i + "  ").length, 2);
      assert.equal(
        (svg.match(/>#\d+<\/text>/g) || []).length,
        Math.max(0, n - step - 2),
      );
      if (m.champ !== null)
        assert.ok(
          svg.includes(
            'y="405" font-size="22" font-weight="800">P' +
              (m.champ + 1) +
              "</text>",
          ),
        );
      else award(m, step % 2);
    }
  }
});

import { cupHash, readCup, undoCup } from "../public/bracket.js";
test("every cup path transfers wins, byes, ties, next round and champion without player input history", () => {
  for (let n = 3; n <= 8; n++) {
    for (let path = 0; path < 2 ** (n - 1); path++) {
      const m = newMatch("cup", n, path ? 4294967295 : 0);
      assert.deepEqual(readCup(cupHash(m)), m);
      for (let i = 0; i < n - 1; i++) {
        award(m, -1);
        const prior = structuredClone(m);
        award(m, (path >> i) & 1);
        const restored = readCup(cupHash(m));
        assert.deepEqual(restored, m);
        assert.deepEqual(undoCup(restored), prior);
      }
    }
  }
});
test("cup links reject an ineligible winner, corrupt seed, extra matches and invalid turn", () => {
  for (const h of [
    "#cup/5/513/1/5",
    "#cup/5/513/0/4",
    "#cup/5/513/2/44",
    "#cup/5/513/3/888",
    "#cup/5/4294967296/0/-",
    "#cup/4/513/4/1111",
    "#cup/5/513/1/4?x",
    "#cup/3/0/0/0",
  ])
    assert.equal(readCup(h), null);
  assert.deepEqual(readCup("#cup/5/513/1/4").queue, [4, 1, 0, 3]);
});
