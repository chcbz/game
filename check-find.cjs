const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.url().includes("never-transmit-query"))
        errors.push("search left device");
    });
    await p.goto(base + "/zh/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    assert.ok(
      await p.evaluate(
        () =>
          innerWidth === document.body.scrollWidth &&
          document.querySelector("header").scrollWidth <= innerWidth,
      ),
    );
    await p.locator(".fav").nth(1).click();
    await p.tap("#find");
    await p.waitForSelector("#find-list a");
    assert.equal(await p.locator("#find-list a").count(), 23);
    assert.equal(
      await p.locator("#find-list a").first().getAttribute("href"),
      "/zh/play/tug/",
    );
    await p.fill("#query", "never-transmit-query");
    assert.ok(await p.locator("#no-match").isVisible());
    await p.fill("#query", "rhythm");
    await p.press("#query", "Enter");
    await p.waitForURL(base + "/zh/play/beat/");
    await p.click("#find");
    await p.waitForSelector("#find-list a");
    await p.fill("#query", "cps");
    await p.click("#find-list a");
    await p.waitForURL(base + "/zh/cps-test/");
    await p.click("#language");
    await p.waitForURL(base + "/cps-test/");
    await ctx.setOffline(true);
    await p.keyboard.press("/");
    await p.waitForSelector("#find-list a");
    await p.fill("#query", "反应速度");
    await p.press("#query", "ArrowDown");
    await p.keyboard.press("Enter");
    await p.waitForURL(base + "/reaction-time-test/");
    await p.click("#find");
    await p.waitForSelector("#find-list a");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#finder", { state: "hidden" });
    await p.click("#measure");
    await p.waitForSelector("#reaction-pad");
    assert.deepEqual(errors, []);
    console.log(
      "320px header, 23 routes, local favorites, Chinese/English search, keyboard, offline handoff passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
