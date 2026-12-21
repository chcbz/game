const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const lang of ["en", "zh"]) {
      const mobile = lang === "zh";
      const p = await b.newPage({
        viewport: mobile
          ? { width: 320, height: 680 }
          : { width: 1150, height: 840 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const path = (mobile ? "/zh" : "") + "/daily-challenge/";
      const url = base + path,
        published = "https://game.chcbz.net" + path;
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(5500);
      await p.clock.install({ time: new Date("2028-02-29T10:00:00Z") });
      await p.goto(url + "#daily-card");
      await p.waitForSelector("#daily-card[open]");
      const image = p.locator("#daily-card img");
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((i) => i.decode());
      assert.equal(await image.evaluate((i) => i.naturalWidth), 720);
      if (process.env.PREVIEW)
        await image.screenshot({
          path: process.env.PREVIEW + "daily-" + lang + ".png",
        });
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (s) => (window.copied = s) },
        }),
      );
      for (const format of ["Markdown", "HTML"]) {
        await p.click('[data-card-copy="' + format + '"]');
        const snippet = await p.evaluate(() => window.copied);
        assert.ok(
          snippet.includes(published + "lineup.svg") &&
            snippet.includes(published + "#today"),
        );
        if (format === "HTML")
          assert.match(snippet, /^<a href="https:.*"><img .*><\/a>$/);
        else assert.match(snippet, /^\[!\[.*\]\(.*\)\]\(.*\)$/);
      }
      await image.click();
      await p.waitForSelector("#start");
      assert.match(await p.innerText(".room small"), /20280229/);
      assert.equal(p.url(), url);
      await p.click(".exit");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.goto(base + "/");
      await p.clock.fastForward(15 * 3600000);
      if (mobile) await p.context().setOffline(true);
      await p.goto(url + "#today");
      await p.waitForSelector("#start");
      assert.match(await p.innerText(".room small"), /20280301/);
      assert.ok(
        (await p.innerText(".room h2")).includes(
          await p.locator("#warmup a").first().textContent(),
        ),
      );
      await p.click(".exit");
      await p.reload();
      await p.waitForSelector("#week button");
      assert.equal(await p.locator("#panel[open]").count(), 0);
      assert.deepEqual(errors, []);
      console.log(
        lang,
        "card, clipboard, leap-day, UTC rollover, match handoff passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
