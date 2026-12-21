const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    const { bonusBoard } = await import("./public/picture-rules.js");
    const { cells, icon } = bonusBoard(914);
    assert.equal(cells.indexOf(icon), 8);
    assert.equal(icon, 5);
    const answers = [0, 1, 2, 3, 4, 6, 7, 8].map((id) => cells.indexOf(id) + 1);
    for (const [width, height, zh] of [
      [320, 568, true],
      [375, 760, false],
      [1280, 820, true],
    ]) {
      const mobile = width < 600;
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const errors = [],
        mp4 = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().endsWith(".mp4")) mp4.push(r.url());
        if (r.url().includes("/_counts/")) errors.push(r.url());
      });
      p.setDefaultTimeout(6500);
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (value) => (window.shared = value),
        }),
      );
      const root = base + (zh ? "/zh/" : "/"),
        url = root + "5-second-memory-challenge/";
      await p.goto(url + "#score/6");
      await p.waitForSelector("#begin");
      assert.deepEqual(mp4, []);
      assert.ok((await p.innerText("#goal")).includes("6/8"));
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith(
          "/5-second-memory-challenge/#score/6",
        ),
      );
      const check = async (tag) => {
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "rebuild-" + width + tag + ".png",
          });
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
      };
      await check("start");
      const video = await p.locator("video").boundingBox();
      assert.ok(video.y + video.height <= height, JSON.stringify(video));
      await p.click("#begin");
      await p.waitForFunction(
        () => document.querySelector("video").currentTime > 0,
      );
      await p.evaluate(
        () => (document.querySelector("video").currentTime = 12.8),
      );
      await p.waitForSelector("#slots button:enabled");
      await check("grid");
      assert.equal(await p.locator("#slots button:enabled").count(), 8);
      assert.equal(await p.locator("#slots svg").count(), 1);
      const choose = async (n) =>
        mobile
          ? p
              .locator("#slots button")
              .nth(n - 1)
              .tap()
          : p.keyboard.press(String(n));
      await choose(1);
      await p.keyboard.press("1");
      await p.keyboard.press("9");
      assert.equal(await p.locator("#slots button:enabled").count(), 7);
      await p.click("#undo");
      for (const n of answers) await choose(n);
      await p.click("#check");
      assert.match(await p.innerText("#question"), /8\/8/);
      assert.equal(await p.locator(".right").count(), 8);
      await check("win");
      await p.click("#send");
      assert.equal(await p.evaluate(() => window.shared.url), url + "#score/8");
      await p.click("#repeat");
      await p.waitForFunction(() => !document.querySelector("video").paused);
      await p.click("#skip");
      for (const n of [answers[1], answers[0], ...answers.slice(2)])
        await choose(n);
      await p.click("#check");
      assert.match(await p.innerText("#question"), /6\/8.*(Tie|平局)/);
      assert.equal(await p.locator(".wrong").count(), 2);
      const old = await p.locator(".wrong").first().getAttribute("aria-label");
      await p.click("#solution");
      assert.notEqual(
        await p.locator(".wrong").first().getAttribute("aria-label"),
        old,
      );
      await p.click("#solution");
      assert.equal(
        await p.locator(".wrong").first().getAttribute("aria-label"),
        old,
      );
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.clock.install();
      await p.context().setOffline(true);
      await p.goto(root);
      await p.goto(url + "#score/9");
      await p.waitForSelector("#begin");
      assert.equal(await p.isVisible("#goal"), false);
      await p.click("#begin");
      await p.waitForSelector("#still svg");
      await p.clock.fastForward(5100);
      await p.waitForSelector("#slots button:enabled");
      assert.equal(await p.locator("#still").count(), 0);
      assert.deepEqual(errors, []);
      console.log(
        width,
        root,
        "watch, rebuild, undo, lock, 8/8, tie, solution, share, offline timed board passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
