import test from "node:test";
import assert from "node:assert/strict";
import { fixtures, standings, leagueSize } from "../public/round-robin.js";
test("round robin: every pair plays once, one game per player per round and balanced sides", () => {
  for (let n = 3; n <= 8; n++) {
    const games = fixtures(n);
    assert.equal(games.length, (n * (n - 1)) / 2);
    assert.equal(
      new Set(games.map(({ a, b }) => [a, b].sort().join("-"))).size,
      games.length,
    );
    assert.equal(games.at(-1).round, n - 1 + (n % 2));
    for (let i = 1; i <= n; i++) {
      const home = games.filter((g) => g.a === i),
        away = games.filter((g) => g.b === i);
      assert.equal(home.length + away.length, n - 1);
      assert.ok(Math.abs(home.length - away.length) <= 1);
      assert.equal(new Set([...home, ...away].map((g) => g.round)).size, n - 1);
    }
    assert.equal(leagueSize("#league/" + n), n);
    games.forEach((_, i) =>
      assert.equal(leagueSize("#league/" + n + "/" + (i + 1)), n),
    );
    for (const i of [0, games.length + 1, "01", "1/2"])
      assert.equal(leagueSize("#league/" + n + "/" + i), null);
    const table = standings(
      n,
      games.map(() => -1),
    );
    assert.ok(table.every((p) => p.rank === 1 && p.pts === n - 1));
  }
  for (const bad of ["#league/2", "#league/9", "#league/03", "#league/5/11"])
    assert.equal(leagueSize(bad), null);
});
test("byes and unplayed matches earn no points; corrections recalculate standings", () => {
  const rows = standings(3, [0, null, null]);
  assert.equal(rows[0].pts, 3);
  assert.deepEqual(
    rows.map((r) => r.rank),
    [1, 2, 2],
  );
  assert.deepEqual(
    standings(3, [1, 1, 1]).map((r) => r.pts),
    [3, 3, 3],
  );
  assert.equal(
    standings(5, []).reduce((a, p) => a + p.pts, 0),
    0,
  );
});
