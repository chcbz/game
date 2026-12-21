const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ["zh", "en"]) {
      const zh = lang === "zh";
      const ctx = await browser.newContext({
        viewport: zh
          ? { width: 320, height: 660 }
          : { width: 1200, height: 800 },
        hasTouch: zh,
        isMobile: zh,
      });
      const p = await ctx.newPage();
      const errors = [];
      p.setDefaultTimeout(5000);
      p.on("pageerror", (e) => errors.push(e.message));
      const route = (zh ? "/zh" : "") + "/play/tug/",
        url = base + route;
      await p.addInitScript(() => {
        Object.defineProperty(navigator, "share", {
          value: async (data) => {
            window.sent = data.url;
          },
        });
        window.simulate = (bins, second = []) => {
          let time = 0,
            tick;
          const original = window.requestAnimationFrame,
            now = performance.now;
          performance.now = () => time;
          window.requestAnimationFrame = (fn) => {
            tick = fn;
            return 0;
          };
          document.querySelector("#start").click();
          time = 1900;
          tick();
          for (let i = 0; i < 5; i++) {
            for (const [side, n] of [bins[i], second[i] || 0].entries()) {
              for (let j = 0; j < n; j++) {
                const e = new KeyboardEvent("keydown", {
                  code: side ? "KeyL" : "KeyA",
                });
                Object.defineProperty(e, "timeStamp", {
                  value: 1900 + 1000 * i + j * 10,
                });
                document.dispatchEvent(e);
              }
            }
            time += 1000;
            tick();
          }
          performance.now = now;
          window.requestAnimationFrame = original;
        };
      });
      await p.goto(url + "#pull/9-7-6-5-3");
      await p.waitForSelector("#start");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      assert.match(await p.innerText(".room"), /9 \/ 7 \/ 6 \/ 5 \/ 3/);
      const game = async (bins) => p.evaluate((b) => window.simulate(b), bins);
      await game([3, 5, 7, 7, 9]);
      assert.match(await p.innerText(".room h2"), /You win|挑战成功/);
      const row = (n) =>
        p
          .locator(".pull-report tbody tr")
          .nth(n)
          .locator("td")
          .allTextContents();
      assert.deepEqual(await row(1), ["9", "7", "6", "5", "3", "6.0"]);
      assert.deepEqual(await row(0), ["3", "5", "7", "7", "9", "6.2"]);
      await p.click(".pull-report summary");
      assert.equal(await p.locator(".pull-report button").count(), 1);
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "pull-" + lang + ".png",
        });
      assert.ok(
        await p.evaluate(
          () => document.querySelector("#panel").scrollWidth <= innerWidth,
        ),
      );
      await p.click(".pull-report button");
      const shared = await p.evaluate(() => window.sent);
      assert.equal(
        shared,
        "https://game.chcbz.net" + route + "#pull/3-5-7-7-9",
      );
      await p.click("#pull-retry");
      await game([6, 6, 6, 6, 6]);
      assert.match(await p.innerText(".room h2"), /Draw|平局/);
      await p.click(".exit");
      await p.click(".pull-presets a:last-child");
      await p.waitForSelector("#start");
      await game([0, 0, 0, 0, 0]);
      assert.match(await p.innerText(".room h2"), /Pace wins|未超过/);
      assert.equal(await p.locator(".pull-report details").count(), 0);
      assert.equal(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("chcbz-party-v1") || "{}").played ||
            0,
        ),
        0,
      );
      await ctx.setOffline(true);
      await p.goto(base + "/");
      await p.goto(shared.replace("https://game.chcbz.net", base));
      await p.waitForSelector("#start");
      await game([1, 1, 1, 1, 1]);
      assert.deepEqual(await row(1), ["3", "5", "7", "7", "9", "6.2"]);
      await p.click(".exit");
      await p.click("[data-mode=duel]");
      for (let i = 0; i < 2; i++) {
        await p.evaluate(() =>
          window.simulate([1, 2, 3, 4, 5], [0, 1, 2, 3, 4]),
        );
        await p.click(".pull-report summary");
        await p.locator(".pull-report button").nth(1).click();
        assert.equal(
          await p.evaluate(() => window.sent),
          "https://game.chcbz.net" + route + "#pull/0-1-2-3-4",
        );
        if (!i) await p.click("#next");
      }
      await p.click("#share");
      assert.ok(
        (await p.evaluate(() => window.sent)).includes(route + "#v1/duel/2/"),
      );
      await p.waitForSelector("#challenge-code");
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log(
        lang,
        "5 bins, outcomes, offline replay, side selection, duel sharing passed",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
