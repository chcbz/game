const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const [root, width, height] of [
      ["/zh/", 320, 568],
      ["/", 375, 760],
      ["/", 1280, 800],
    ]) {
      const mobile = width < 700;
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
      });
      p.setDefaultTimeout(6000);
      const errors = [],
        media = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().endsWith(".mp4")) media.push(r.url());
      });
      await p.goto(base + root + "pause-at-10/");
      const toggle = p.locator("#pause-toggle"),
        video = p.locator("video");
      await toggle.waitFor();
      assert.deepEqual(media, []);
      const rect = await toggle.boundingBox();
      console.log(width, rect.y + rect.height);
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "watch" + width + ".png",
        });
      assert.ok(rect.y + rect.height < height);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      const turn = async (frame) => {
        if (mobile) await video.tap();
        else await p.keyboard.press("Space");
        await p.waitForFunction(
          () =>
            document.querySelector("video").currentTime > 0.05 &&
            !document.querySelector("video").paused,
        );
        await video.evaluate((v, f) => {
          v.currentTime = (f + 0.25) / 30;
          document.getElementById("pause-toggle").click();
        }, frame);
        await p.waitForFunction(() => !document.querySelector("video").seeking);
      };
      await turn(299);
      assert.match(await toggle.innerText(), /P2|玩家 2/);
      await turn(301);
      assert.match(await p.innerText("#duel"), /Draw|平局/);
      await turn(301);
      await turn(300);
      assert.match(await p.innerText("#duel"), /P2 wins|P2 获胜/);
      await turn(300);
      await turn(295);
      assert.match(await p.innerText("#duel"), /P1 wins|P1 获胜/);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => (window.sent = data.url),
        }),
      );
      await p.click("#share");
      assert.equal(
        await p.evaluate(() => window.sent),
        "https://game.chcbz.net" + root + "pause-at-10/#frames/0",
      );
      const watch = base + root + "pause-at-10/";
      const openGoal = async (n) => {
        await p.goto(watch + "#frames/" + n);
        await p.waitForFunction(
          (n) => document.querySelector("#language").hash === "#frames/" + n,
          n,
        );
        assert.ok(await video.evaluate((v) => v.paused));
      };
      await openGoal(0);
      await turn(299);
      assert.match(await p.innerText("#duel"), /Friend wins|好友获胜/);
      await turn(300);
      assert.match(await p.innerText("#duel"), /Draw|平局/);
      await openGoal(3);
      await turn(298);
      assert.match(await p.innerText("#duel"), /You win|你赢了/);
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => (window.sent = data.url),
        }),
      );
      await p.click("#share");
      assert.equal(
        await p.evaluate(() => window.sent),
        "https://game.chcbz.net" + root + "pause-at-10/#frames/2",
      );
      await p.click("#language");
      await p.waitForFunction(
        () => document.querySelector("#language").hash === "#frames/3",
      );
      await p.click("#local");
      await p.waitForURL(
        watch.replace(
          root + "pause-at-10/",
          (root === "/" ? "/zh/" : "/") + "pause-at-10/",
        ),
      );
      await p.waitForSelector("#pause-toggle");
      await p.goto(watch + "#frames/301");
      await toggle.waitFor();
      assert.equal(await p.locator("#local").isVisible(), false);
      await p.click('a[href$="#blind3"]');
      await p.waitForSelector("#ten-pad");
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
