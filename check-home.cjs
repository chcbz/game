const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [
      [320, 568],
      [375, 760],
      [768, 800],
      [1280, 800],
    ]) {
      const mobile = width <= 375;
      const ctx = await browser.newContext({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(6000);
      p.on("pageerror", (err) => errors.push(err.message));
      p.on("request", (r) => {
        if (r.url().endsWith(".mp4")) errors.push("unexpected clip load");
      });
      for (const locale of ["", "zh/"]) {
        const home = base + "/" + locale;
        await p.goto(home);
        const top = await p.locator("#pause-entry").boundingBox();
        assert.ok(
          top.y + top.height <= height,
          `${width} ${locale} ${JSON.stringify(top)}`,
        );
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        assert.ok(
          (await p.locator("[data-mode=duel]").boundingBox()).y < top.y,
        );
        for (const [selector, slug] of [
          ["#duet-entry", "2-player-rhythm-game"],
          ["#memory-entry", "5-second-memory-challenge"],
        ]) {
          const link = p.locator(selector);
          const box = await link.boundingBox();
          assert.ok(box && box.height >= 44);
          if (width >= 375) assert.ok(box.y + box.height <= height);
          assert.equal(await link.evaluate((a) => a.href), home + slug + "/");
        }
        console.log(
          locale || "en",
          width,
          "pause entry",
          Math.floor(top.y),
          Math.ceil(top.y + top.height),
        );
        if (process.env.HOME_PREVIEW && width === 375 && locale)
          await p.screenshot({ path: process.env.HOME_PREVIEW });
      }
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      if (mobile) await ctx.setOffline(true);
      await p.click("#blind-entry");
      await p.waitForSelector("#ten-pad");
      const url = base + "/zh/10-second-challenge/";
      assert.equal(p.url(), url + "#blind3");
      const times = async (seq) => {
        for (const [index, ms] of seq.entries()) {
          await p.locator("#ten-pad").evaluate((pad, ms) => {
            const t = performance.now();
            for (const delta of [0, ms]) {
              const event = new KeyboardEvent("keydown", { code: "Space" });
              Object.defineProperty(event, "timeStamp", { value: t + delta });
              pad.dispatchEvent(event);
              if (!delta && pad.querySelector("b").textContent !== "?.???")
                throw Error("Not blind");
            }
          }, ms);
          if (index !== 2) await p.click("#triple-next");
          if (index === 0) {
            await p.keyboard.press("Space");
            await p.evaluate(() => window.dispatchEvent(new Event("blur")));
            await p.click("#triple-resume");
            assert.match(await p.innerText(".room strong"), /2 \/ 3/);
          }
        }
      };
      await times([9900, 10050, 10020]);
      assert.equal(await p.innerText("#triple-total"), "170 ms");
      assert.equal(await p.locator("#triple-times div").count(), 3);
      assert.ok(
        await p
          .locator("#panel")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      );
      if (process.env.TRIPLE_PREVIEW && width === 375)
        await p.screenshot({ path: process.env.TRIPLE_PREVIEW });
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (x) => (window.shared = x),
        }),
      );
      await p.click("#triple-share");
      const invite = await p.evaluate(() => window.shared.url);
      assert.equal(invite, url + "#blind3/170");
      assert.ok(
        !(await p.evaluate(() => window.shared.text)).includes("9.900"),
      );
      if (width === 375) await require("./check-card.cjs")(p, invite, "blind3");
      await p.click("#triple-swap");
      await times([9990, 10000, 10010]);
      assert.equal(await p.innerText("#triple-compare"), "领先 150 ms");
      await p.click(".exit");
      await p.waitForURL(url);
      const best = await p.evaluate(() =>
        JSON.parse(localStorage.getItem("chcbz-party-v1")),
      );
      assert.equal(best.tenTriple, 20);
      assert.equal(best.ten, undefined);
      await p.goto(invite);
      await p.waitForSelector("#ten-pad");
      assert.match(await p.innerText(".room"), /170 ms/);
      await p.click(".exit");
      await p.waitForURL(url);
      await p.click("#triple-jump");
      await p.waitForSelector("#ten-pad");
      await p.click(".exit");
      await p.waitForURL(url);
      await p.goto(base + "/");
      await p.click("#pause-entry");
      await p.waitForURL(base + "/pause-at-10/");
      await p.waitForSelector("#pause-toggle");
      assert.equal(await p.locator("#panel[open]").count(), 0);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
