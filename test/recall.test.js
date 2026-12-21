import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cards, challenge, recall } from "../public/recall.js";
import { boards } from "../public/picture-rules.js";
test("README GIFs use the right answers, language, delays and local assets", () => {
  const readme = readFileSync("README.md", "utf8");
  for (const card of cards) {
    const { cells, asks } = boards(card.seed)[0];
    assert.ok(card.slots.includes(1 + cells.indexOf(asks[0])));
    assert.ok(!card.slots.includes(1 + cells.indexOf(asks[1])));
    for (const zh of [true, false]) {
      const { src, links, markdown, html } = challenge(card, zh);
      const bytes = readFileSync("public" + src);
      assert.equal(bytes.toString("ascii", 0, 6), "GIF89a");
      assert.equal(bytes.readUInt16LE(6), 720);
      assert.equal(bytes.readUInt16LE(8), 300);
      const delays = [];
      for (let i = 0; i < bytes.length - 8; i++) {
        if (
          bytes[i] === 33 &&
          bytes[i + 1] === 249 &&
          bytes[i + 2] === 4 &&
          bytes[i + 7] === 0
        )
          delays.push(bytes.readUInt16LE(i + 4));
      }
      assert.deepEqual(delays, [100, 100, 100, 100, 100, 600]);
      for (const { n, url } of links) {
        assert.ok(markdown.includes(url) && html.includes(url));
        assert.equal(
          new URL(url).pathname,
          (zh ? "/zh/" : "/") + "visual-memory-test/",
        );
        assert.deepEqual(recall(new URL(url).hash), {
          seed: card.seed,
          slot: n,
        });
        if (card.seed === 513)
          assert.ok(readme.includes(url) && readme.includes("public" + src));
      }
    }
  }
});
test("unpublished memory guesses never preselect a square", () => {
  for (const h of [
    "#recall/513/5",
    "#recall/513/02",
    "#recall/628/3/4",
    "#recall/914/9?x",
    "#recall/122/1",
    "#card/513",
  ])
    assert.equal(recall(h), null);
});
