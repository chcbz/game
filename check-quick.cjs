const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height, locale] of [
      [320, 568, ""],
      [375, 760, "zh/"],
      [1280, 800, ""],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        isMobile: width < 500,
        hasTouch: width < 500,
      });
      p.setDefaultTimeout(6000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.clock.install();
      const home = base + "/" + locale;
      await p.goto(home);
      await p.evaluate(() => {
        navigator.share = async ({ url }) => {
          window.shared = url;
        };
      });
      const jump = await p.locator("#choose-game").boundingBox();
      assert.ok(jump.y + jump.height <= height);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.click("#choose-game");
      assert.equal(p.url(), home + "#games");
      assert.ok((await p.locator(".cards").boundingBox()).y < 100);
      const cards = p.locator("[data-card]");
      assert.equal(await cards.count(), 12);
      for (const card of await cards.all()) {
        const name = await card.locator("strong").innerText();
        for (const mode of ["duel", "solo"]) {
          await card.locator("[data-quick=" + mode + "]").click();
          assert.ok((await p.innerText(".room h2")).includes(name));
          assert.equal(
            (await p.innerText(".room .pair")).includes("CPU"),
            mode === "solo",
          );
          assert.ok(await p.isVisible("#start"));
          assert.equal(p.url(), home + "#games");
          await p.click(".exit");
        }
      }
      for (const id of ["tug", "odd"])
        await p.click("[data-card=" + id + "] .fav");
      await p.click("#filter");
      assert.equal(await p.locator("[data-card]:visible").count(), 2);
      const tug = await p.innerText("[data-card=tug] strong");
      await p.click("[data-card=tug] [data-quick=duel]");
      for (let i = 0; i < 2; i++) {
        for (let round = 0; round < 2; round++) {
          assert.ok((await p.innerText(".room h2")).includes(tug));
          await p.click("#start");
          await p.clock.fastForward(2200);
          await p.keyboard.press("a");
          await p.clock.fastForward(8000);
          if (!round) await p.click("#next");
        }
        if (!i) await p.click("#next");
      }
      await p.click("#share");
      const url = await p.evaluate(() => window.shared);
      assert.ok(url.startsWith(home + "play/tug/#v1/duel/2/"), url);
      if (process.env.VERIFY_QR) {
        const png = require("pngjs").PNG.sync.read(
          Buffer.from(
            await p
              .locator("#challenge-code")
              .evaluate((c) => c.toDataURL().split(",")[1]),
            "base64",
          ),
        );
        assert.equal(
          require("jsqr")(png.data, png.width, png.height).data,
          url,
        );
      }
      await p.click("#switch-game");
      assert.ok(
        (await p.innerText(".room h2")).includes(
          await p.innerText("[data-card=odd] strong"),
        ),
      );
      await p.click(".exit");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.click("[data-card=tug] [data-quick=solo]");
      assert.ok((await p.innerText(".room .pair")).includes("CPU"));
      await p.context().setOffline(false);
      await p.goto(url);
      await p.click("#join");
      assert.ok((await p.innerText(".room h2")).includes(tug));
      assert.deepEqual(errors, []);
      console.log(
        width,
        home,
        "24 starts, favorites, rematch, switch, offline and invitation passed",
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
