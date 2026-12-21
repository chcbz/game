import test from "node:test";
import assert from "node:assert/strict";
import {
  score,
  compare,
  readChallenge,
  judge,
  keys,
  labOrder,
  labCSV,
  pool,
} from "../public/choice-rules.js";
test("choice errors never improve accuracy or enter median", () => {
  const errors = [
    judge(null, "F", 0),
    judge("J", "F", 20),
    judge("J", "J", 2000),
    judge("J", null, 2001),
  ];
  assert.deepEqual(
    errors.map((r) => r.status),
    ["early", "wrong", "late", "late"],
  );
  assert.deepEqual(score(errors), { correct: 0, median: 0 });
  const hits = [404, 101, 204, 307].map((t) => judge("J", "J", t));
  assert.deepEqual(score([...errors, ...hits]), { correct: 4, median: 256 });
  assert.equal(score(hits.slice(1)).median, 204);
  assert.equal(compare(score(hits), score(hits.slice(1))), 1);
  assert.equal(compare(score(hits), score(hits)), 0);
  assert.equal(compare(score(hits), { correct: 4, median: 255 }), -1);
});
test("choice challenges round-trip and reject impossible results", () => {
  for (const size of [2, 4]) {
    assert.equal(keys(size).length, size);
    assert.deepEqual(readChallenge("#choice/" + size), { size, target: null });
    for (let correct = 0; correct <= 12; correct++) {
      const median = correct ? 2000 : 0;
      assert.deepEqual(
        readChallenge("#choice/" + size + "/" + correct + "/" + median),
        { size, target: { correct, median } },
      );
    }
  }
  for (const tail of [
    "4/13/200",
    "3/2/150",
    "4/0/1",
    "2/12/2001",
    "2/7/20?x",
    "2/7",
  ])
    assert.equal(readChallenge("#choice/" + tail), null);
});
test("guided experiment pools trials, not block medians; errors never supply times", () => {
  assert.deepEqual(labOrder(4), [4, 2, 2, 4]);
  assert.deepEqual(labOrder(2), [2, 4, 4, 2]);
  assert.throws(() => labOrder(3));
  const hit = (ms) => ({ status: "hit", key: "F", expected: "F", ms });
  const missed = { status: "early", expected: null, key: "J" };
  const blocks = [
    { size: 2, rows: [hit(300), hit(500), hit(501)] },
    { size: 4, rows: [missed] },
    { size: 4, rows: [missed] },
    { size: 2, rows: [missed, hit(900)] },
  ];
  assert.deepEqual(pool(blocks, 2), { correct: 4, median: 501 });
  assert.deepEqual(pool(blocks, 4), { correct: 0, median: 0 });
  assert.ok(
    labCSV(blocks).endsWith("4,2,1,,J,early,\r\n4,2,2,F,F,hit,900\r\n"),
  );
});
