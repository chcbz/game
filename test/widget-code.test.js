import { test } from "node:test";
import assert from "node:assert/strict";
import {
  shortcode,
  widgetConfig,
  frameCode,
  durations,
} from "../public/widget-code.js";
test("publisher settings round-trip only supported, sandboxed game combinations", () => {
  const variants = new Set();
  for (const kind of ["ten", "reaction", "cps"])
    for (const lang of ["zh", "en"])
      for (const width of [320, 520])
        for (const seconds of kind === "cps" ? durations : [5]) {
          const hash =
            "#" +
            kind +
            "/" +
            lang +
            "/" +
            (kind === "cps" ? seconds + "/" : "") +
            width;
          assert.deepEqual(widgetConfig(hash), { kind, lang, width, seconds });
          const { html } = frameCode(kind, lang, seconds, width);
          assert.match(
            html,
            /sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"/,
          );
          assert.ok(html.includes("max-width:" + width + "px"));
          assert.equal(
            shortcode(kind, lang, seconds, width),
            `[hugh_game game="${kind}" lang="${lang}" width="${width}"${kind === "cps" ? ' seconds="' + seconds + '"' : ""}]`,
          );
          variants.add(html);
        }
  assert.equal(variants.size, 28);
  for (const hash of [
    "#cps/zh/320",
    "#ten/en/5/320",
    "#reaction/zh/123",
    "#bad/en/320",
    "#cps/en/30/520/extra",
  ])
    assert.equal(widgetConfig(hash), null);
  assert.throws(() => frameCode("ten", "en", 5, "520px"), RangeError);
});
