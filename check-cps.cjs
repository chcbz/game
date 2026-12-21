const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const kind of ["touch", "space", "mouse"]) {
      const mobile = kind === "touch";
      const ctx = await b.newContext({
        hasTouch: mobile,
        isMobile: mobile,
        viewport: mobile
          ? { width: 375, height: 780 }
          : { width: 1280, height: 800 },
      });
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      const url = base + (mobile ? "/zh" : "") + "/cps-test/";
      await p.goto(url + "#cps/1/" + kind + "/2");
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => (window.lastShare = data),
        }),
      );
      await p.waitForSelector("#cps-goal:visible");
      assert.match(
        await p.locator("#language").getAttribute("href"),
        /#cps\/1\//,
      );
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      if (mobile && process.env.PREVIEW)
        await p.screenshot({ path: process.env.PREVIEW + "home.png" });
      await p.click("#cps");
      const pad = p.locator("#cps-pad");
      if (kind === "space") {
        await pad.click();
        await p.keyboard.down("Space");
        await p.keyboard.down("Space");
        await p.keyboard.up("Space");
        await p.keyboard.press("Space");
        await p.keyboard.press("Space");
      } else {
        for (let i = 0; i < 3; i++) await (mobile ? pad.tap() : pad.click());
        await p.keyboard.press("Space");
      }
      assert.equal(await p.locator("#cps-score").innerText(), "3.0 CPS");
      assert.match(await p.locator("#cps-comparison").innerText(), /1$/);
      if (mobile && process.env.PREVIEW)
        await p.screenshot({ path: process.env.PREVIEW + "result.png" });
      await p.click("#cps-share");
      await require("./check-card.cjs")(
        p,
        url + "#cps/1/" + kind + "/3",
        "cps",
      );
      assert.equal(
        await p.evaluate(() => window.lastShare.url),
        url + "#cps/1/" + kind + "/3",
      );
      await p.click(".exit");
      if (mobile) {
        await p.goto(url + "#cps/1/mouse/2");
        await p.waitForFunction(() =>
          document.querySelector("#cps-goal").textContent.includes("鼠标"),
        );
        await p.tap("#cps");
        await pad.tap();
        assert.equal(await pad.locator("b").innerText(), "0");
        await p.tap("#cps-practice");
        assert.equal(p.url(), url);
        await pad.tap();
        assert.equal(await p.locator("#cps-score").innerText(), "1.0 CPS");
        assert.equal(await p.locator("#cps-comparison").count(), 0);
        await p.click(".exit");
      }
      await p.click("[data-seconds='10']");
      assert.equal(p.url(), url);
      await p.click("#cps");
      await pad.click();
      await p.evaluate(() => window.dispatchEvent(new Event("blur")));
      await p.waitForSelector("#cps-retry");
      assert.deepEqual(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("chcbz-party-v1")).cps,
        ),
        { [kind + "1"]: 3 },
      );
      if (mobile) {
        await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await ctx.setOffline(true);
        await p.goto(base + "/cps-test/");
        await p.click("#cps");
        await p.tap("#cps-pad");
        await p.waitForSelector("#cps-score", { timeout: 8500 });
        assert.equal(await p.locator("#cps-score").innerText(), "0.2 CPS");
        assert.equal(await p.locator(".cps-bins meter").count(), 5);
        await require("./check-card.cjs")(
          p,
          base + "/cps-test/#cps/5/touch/1",
          "cps",
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        kind,
        "passed: controls, goal, score, share and interruption",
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
