import test from "node:test";
import assert from "node:assert/strict";
import { breakDeck } from "../public/break.js";
test("projector: identical bilingual puzzles, answer keys and one missing digit", () => {
  for (const seed of [
    1,
    513,
    999999,
    ...Array.from({ length: 500 }, (_, i) => i + 1),
  ]) {
    const en = breakDeck(seed, false),
      cn = breakDeck(seed, true);
    assert.equal(en.length, 8);
    for (let i = 1; i < en.length; i++)
      assert.deepEqual(en[i].items, cn[i].items);
    assert.equal(new Set(en[1].items).size, 12);
    assert.deepEqual(
      en[2].marks,
      en[1].items.map((n) => n % 2 === 1),
    );
    assert.deepEqual(
      en[4].marks,
      en[3].items.map((pair) => {
        const [a, b] = pair.split(" · ");
        return a === b;
      }),
    );
    for (const i of [1, 3, 5, 6]) assert.equal(en[i].marks, undefined);
    const gap = en[6].items.indexOf("?");
    assert.ok(gap > 0 && gap < 5);
    assert.equal(new Set(en[5].items).size, 6);
    const restored = [...en[6].items];
    restored[gap] = Number(en[7].title.split(": ")[1]);
    assert.deepEqual(restored, en[5].items);
    assert.equal(en[7].marks[gap], true);
  }
});
