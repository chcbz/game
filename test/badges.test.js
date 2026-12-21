import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { badges, badge, presetBadge } from "../public/badges.js";
import { durations, widgetConfig } from "../public/widget-code.js";
import { badgeArt } from "../badge-art.js";
import { readGoal } from "../public/cps.js";
import { readTarget as timer } from "../public/ten.js";
import { readTarget as reaction } from "../public/reaction.js";

test("README targets open valid games in each language and use static images", () => {
  const seen = new Set();
  for (const lang of ["en", "zh"])
    for (const level of [0, 1, 2]) {
      for (const kind of ["reaction", "ten", "cps"])
        for (const seconds of kind === "cps" ? durations : [5]) {
          const b = presetBadge(kind, lang, seconds, level);
          const hash = b.href.slice(b.href.indexOf("#"));
          assert.equal(b.src, "/badges/" + lang + "-" + kind + ".svg");
          assert.equal(b.href.startsWith("/zh/"), lang === "zh");
          if (kind === "reaction")
            assert.equal(reaction(hash), [400, 300, 220][level]);
          if (kind === "ten")
            assert.deepEqual(timer(hash), {
              mode: "visible",
              ms: [9500, 9900, 9990][level],
            });
          if (kind === "cps")
            assert.deepEqual(readGoal(hash), {
              seconds,
              input: "space",
              taps: seconds * [4, 6, 8][level],
            });
          seen.add(b.href);
        }
    }
  assert.equal(seen.size, 42);
  const readme = readFileSync("README.md", "utf8");
  for (const kind of ["reaction", "cps", "ten"])
    assert.ok(
      readme.includes(presetBadge(kind, kind === "ten" ? "zh" : "en").markdown),
    );
});
test("local SVG badges contain no external dependencies", () => {
  for (const lang of ["en", "zh"])
    for (const kind of Object.keys(badges)) {
      const svg = badgeArt(kind, lang);
      assert.ok(
        svg.includes("Hugh Games · " + badges[kind][lang === "zh" ? 1 : 0]),
      );
      assert.match(svg, /width="\d+" height="30"/);
      assert.doesNotMatch(svg, /href|script|url\(|<image|foreignObject/i);
    }
});
test("badge and setup inputs stay within supported formats", () => {
  assert.throws(() => presetBadge("cps", "en", 4));
  assert.throws(() => presetBadge("ten", "fr"));
  assert.throws(() => presetBadge("ten", "zh", 5, 3));
  assert.throws(() => badge("reaction", "en", "#rt5/300?source=x", "ok"));
  assert.throws(() => badge("reaction", "en", "#rt5/300", "x](other)"));
  for (const level of [0, 2])
    assert.equal(widgetConfig("#reaction/en/320/badge/" + level).level, level);
  assert.equal(widgetConfig("#reaction/en/320/badge/9"), null);
});
