const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const lang of ["zh", "en"]) {
      const zh = lang === "zh";
      const ctx = await b.newContext({
        hasTouch: zh,
        isMobile: zh,
        viewport: zh
          ? { width: 320, height: 690 }
          : { width: 1200, height: 800 },
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(7500);
      const url = base + (zh ? "/zh" : "") + "/10-second-challenge/";
      const errors = [],
        loads = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().endsWith(".mp4")) loads.push(r.url());
      });
      await p.goto(url);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.waitForSelector("#pause-toggle");
      assert.deepEqual(loads, []);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.click("#pause-jump");
      await p.waitForFunction(() =>
        document.querySelector("#language").href.endsWith("#pause"),
      );
      const clip = p.locator("#pause video");
      await p.click("#pause-toggle");
      await p.waitForFunction(
        () => document.querySelector("video").currentTime > 0.1,
      );
      await clip.click();
      assert.match(await p.innerText("#pause-score"), /Early|提前/);
      assert.equal(loads[0], base + "/pause/" + lang + ".mp4");
      assert.deepEqual(
        await clip.evaluate((v) => [v.duration, v.videoWidth, v.videoHeight]),
        [15, 1080, 1920],
      );
      for (const frame of [299, 300, 301]) {
        await clip.click();
        await p.waitForFunction(() => !document.querySelector("video").paused);
        await clip.evaluate((v, frame) => {
          v.currentTime = (frame + 0.25) / 30;
          document.querySelector("#pause-toggle").click();
        }, frame);
        await p.waitForFunction(() => !document.querySelector("video").seeking);
        const text = await p.innerText("#pause-score");
        assert.ok(text.includes((frame / 30).toFixed(3) + " s"), text);
        assert.match(text, frame === 300 ? /On target|正中目标/ : /33 ms/);
        if (frame === 300 && process.env.PAUSE_PREVIEW) {
          await p.waitForTimeout(180);
          await p.screenshot({
            path: process.env.PAUSE_PREVIEW + lang + ".png",
          });
        }
      }
      assert.ok(
        await p.evaluate(
          () => !JSON.parse(localStorage.getItem("chcbz-party-v1") || "{}").ten,
        ),
      );
      await p.click("#pause-toggle");
      await p.waitForFunction(() => !document.querySelector("video").paused);
      await p.click("#pause-blind");
      assert.ok(await clip.evaluate((v) => v.paused));
      await p.click("#ten-pad");
      assert.equal(await p.innerText("#ten-pad b"), "?.???");
      await p.click(".exit");
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (info) => (window.shared = info),
        }),
      );
      await p.click("#pause-share");
      assert.equal(await p.evaluate(() => window.shared.url), url + "#pause");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#pause a[download]"),
      ]);
      assert.deepEqual(
        fs.readFileSync(await file.path()),
        fs.readFileSync("public/pause/" + lang + ".mp4"),
      );
      assert.deepEqual(errors, []);
      console.log(
        lang,
        "lazy MP4, pause, frame boundaries, isolated scores, blind handoff & download OK",
      );
      await ctx.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
