const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const [width, height, locale] of [
      [375, 760, "zh/"],
      [320, 568, ""],
      [810, 390, ""],
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
      });
      p.setDefaultTimeout(4500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.method() !== "GET") errors.push(r.method());
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (value) => (window.clip = value) },
        }),
      );
      const c = await p.context().newCDPSession(p);
      const url = base + "/" + locale + "multi-touch-test/";
      await p.goto(url + "?private=1");
      await p.waitForSelector("#surface");
      const shot = async (label) => {
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "touch-" + width + label + ".png",
          });
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
      };
      await shot("first");
      await p.click("#surface");
      assert.equal(await p.innerText("#now"), "0");
      await p
        .locator("#surface")
        .evaluate((e) => e.scrollIntoView({ block: "center" }));
      const points = async (selector, indices) =>
        p.locator(selector).evaluateAll(
          (cells, indices) =>
            (indices ? indices.map((i) => cells[i]) : cells).map((el, i) => {
              const r = el.getBoundingClientRect();
              return {
                id: i + 1,
                x: r.left + r.width / 2,
                y: r.top + r.height / 2,
              };
            }),
          indices,
        );
      const send = (type, touchPoints = []) =>
        c.send("Input.dispatchTouchEvent", { type, touchPoints });
      const at = (ids) => points("#surface span", ids);
      await send("touchStart", await at([1, 3, 9, 17, 22]));
      assert.equal(await p.innerText("#now"), "5");
      assert.equal(await p.innerText("#peak"), "5");
      await shot("five");
      await send("touchMove", await at([2, 3, 9, 17, 22]));
      await p.waitForFunction(
        () => document.querySelectorAll(".visited").length >= 6,
      );
      await send("touchCancel");
      // CDP may acknowledge cancellation before the pointercancel handlers run.
      await p.waitForFunction(
        () => document.querySelectorAll("#surface i").length === 0,
        null,
        { timeout: 1000 },
      );
      assert.equal(await p.innerText("#now"), "0");
      assert.equal(await p.innerText("#peak"), "5");
      await p.click("#reset");
      assert.equal(await p.innerText("#peak"), "0");
      assert.equal(await p.locator(".visited").count(), 0);
      await p.click("#sync");
      await p.click("#copy");
      assert.equal(await p.evaluate(() => window.clip), url + "#sync");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.waitForSelector("#surface .left");
      await p
        .locator("#surface")
        .evaluate((e) => e.scrollIntoView({ block: "center" }));
      const pair = () => points("#surface .left,#surface .right");
      await send("touchStart", await pair());
      await send("touchEnd");
      await p.waitForTimeout(550);
      assert.match(await p.innerText("#progress"), /0\/5/);
      for (let i = 1; i <= 5; i++) {
        await send("touchStart", await pair());
        await p.waitForFunction(
          (n) =>
            document.querySelector("#progress").textContent.endsWith(n + "/5"),
          i,
        );
        assert.equal(await p.locator("#surface .left").count(), 0);
        await send("touchEnd");
      }
      assert.equal(await p.locator("#surface .visited").count(), 10);
      await shot("done");
      assert.match(await p.innerText("#hint"), /5\/5|五组/);
      assert.equal(await p.evaluate(() => localStorage.length), 0);
      await p.click('a[href$="/2-player-rhythm-game/"]');
      await p.waitForSelector("#start-duet:enabled");
      assert.deepEqual(errors, []);
      console.log(
        width,
        "five contacts, move, cancel, reset, interrupted hold, 5/5 offline and handoff passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
