// Run against an isolated, built site. Freeze the game's clock, not its DOM.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { games } from "./public/catalog.js";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright",
);
const frames = {
  flash: [2630, "GO"],
  tug: [2700, "14", "11"],
  stop: [750, "◎"],
  bank: [1650, "1650"],
  beat: [900, "0"],
  echo: [480, "✹"],
  odd: [910, "5"],
  reverse: [1700, "GO"],
  match: [250, "▲ ■"],
  clock: [180, "GO"],
  dash: [3600, "16", "13"],
  guard: [1300, "▲"],
};
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(5000);
  mkdirSync("public/rounds", { recursive: true });
  for (const zh of [false, true])
    for (const [id] of games) {
      const [at, left, right = left] = frames[id];
      await page.goto(
        "http://127.0.0.1:18817/" +
          (zh ? "zh/" : "") +
          "play/" +
          id +
          "/#v1/duel/2/513",
      );
      await page.waitForSelector("#join");
      const pads = await page.evaluate(
        async ({ id, at }) => {
          await document.fonts.ready;
          let time = 0,
            frame;
          performance.now = () => time;
          window.requestAnimationFrame = (cb) => {
            frame = cb;
            return 1;
          };
          document.querySelector("#join").click();
          document.querySelector("#start").click();
          function advance(t) {
            time = 1800 + t;
            frame(time);
          }
          advance(0);
          if (id === "tug" || id === "dash") {
            const taps = id === "tug" ? 14 : 16;
            for (let i = 0; i < taps; i++) {
              advance((i + 1) * 150);
              for (const code of i < taps - 3 ? ["KeyA", "KeyL"] : ["KeyA"]) {
                const e = new KeyboardEvent("keydown", { code });
                Object.defineProperty(e, "timeStamp", { value: time });
                document.dispatchEvent(e);
              }
            }
          }
          advance(at);
          return [...document.querySelectorAll(".pad b")].map(
            (b) => b.textContent,
          );
        },
        { id, at },
      );
      assert.deepEqual(pads, [left, right], id + " " + pads);
      const path = "public/rounds/" + (zh ? "zh-" : "en-") + id + ".png";
      await page.screenshot({ path });
      console.log(path, pads.join(" / "));
    }
} finally {
  await browser.close();
}
