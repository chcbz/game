const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const [seconds, method, goal] of [
      [60, "right", 240],
      [30, "touch", 150],
      [10, "space", 60],
    ]) {
      const mobile = method === "touch",
        lang = mobile ? "/zh" : "";
      const url = base + lang + "/cps-test/";
      const ctx = await browser.newContext({
        viewport: mobile
          ? { width: 320, height: 680 }
          : { width: 1200, height: 740 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      const real = method === "right" && process.env.REAL_TIME;
      if (!real) await p.clock.install();
      await p.goto(url);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      if (mobile) {
        await p.waitForFunction(
          () => navigator.serviceWorker.controller !== null,
        );
        await ctx.setOffline(true);
        await p.reload();
      }
      await p.click("#make-pace summary");
      await p.selectOption("#pace-input", "space");
      await p.selectOption("#pace-time", "5");
      for (const bad of ["", "0", "3.5", "1000000"]) {
        await p.fill("#pace-taps", bad);
        assert.ok(await p.isDisabled("#pace-go"));
        assert.ok(await p.isDisabled("#pace-share"));
      }
      await p.fill("#pace-taps", "33");
      assert.equal(await p.innerText("#pace-rate"), "6.6 CPS");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => {
            window.shared = data;
          },
        }),
      );
      await p.click("#pace-share");
      const custom = await p.evaluate(() => window.shared.url);
      assert.equal(custom, url + "#cps/5/space/33");
      assert.equal(p.url(), url);
      if (mobile && process.env.PREVIEW) {
        await p.locator("#make-pace").scrollIntoViewIfNeeded();
        await p.screenshot({ path: process.env.PREVIEW + "maker.png" });
      }
      await p.click("#pace-go");
      assert.equal(p.url(), custom);
      assert.match(await p.innerText("#cps-race span"), /33.*6.6 CPS/);
      await p.click(".exit");
      await p.click("#make-pace summary");
      const preset = "#cps/" + seconds + "/" + method + "/" + goal;
      const pick = p.locator('[data-pace="' + preset + '"]');
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await pick.click();
      assert.equal(p.url(), url + preset);
      assert.ok((await p.getAttribute("#language", "href")).endsWith(preset));
      const pad = p.locator("#cps-pad");
      if (method === "right") {
        await pad.click();
        await pad.click({ button: "middle" });
        await p.keyboard.press("Space");
        assert.equal(await pad.locator("b").innerText(), "0");
        await pad.click({ button: "right" });
        await pad.click();
        await pad.click({ button: "right" });
      } else if (mobile) {
        await pad.tap();
        await pad.tap();
        await p.keyboard.press("Space");
      } else {
        await p.keyboard.down("Space");
        await p.keyboard.down("Space");
        await p.keyboard.up("Space");
        await p.keyboard.press("Space");
      }
      assert.equal(await pad.locator("b").innerText(), "2");
      const wait = (ms) =>
        real ? p.waitForTimeout(ms) : p.clock.fastForward(ms);
      await wait(seconds * 500);
      const [actual, par] = await p
        .locator("#cps-race progress")
        .evaluateAll((nodes) => nodes.map((n) => n.value));
      assert.equal(actual, 2);
      assert.ok(Math.abs(par - goal / 2) < 6, par);
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + method + "-race.png",
        });
      if (method === "right") await pad.click({ button: "right" });
      else if (mobile) await pad.tap();
      else await p.keyboard.press("Space");
      await wait(seconds * 500 + 120);
      await p.waitForSelector("#cps-score");
      assert.equal(
        await p.locator(".cps-bins meter").count(),
        seconds === 10 ? 10 : 6,
      );
      const bins = await p
        .locator(".cps-bins meter")
        .evaluateAll((nodes) => nodes.map((n) => n.value));
      assert.equal(
        bins.reduce((a, b) => a + b),
        3,
      );
      assert.equal(bins[0], 2);
      assert.equal(bins[bins.length / 2], 1);
      assert.ok(
        (await p.innerText("#cps-comparison")).includes(String(goal - 3)),
      );
      if (seconds > 10) {
        await p.click("#cps-breakdown summary");
        assert.equal(await p.locator("#cps-breakdown p").count(), 6);
        assert.ok(
          await p
            .locator("#panel")
            .evaluate((n) => n.scrollWidth <= n.clientWidth),
        );
        await p.click("#cps-breakdown summary");
      }
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + method + "-done.png",
        });
      await p.waitForSelector("#challenge-code");
      await wait(560);
      await require("./check-card.cjs")(
        p,
        url + "#cps/" + seconds + "/" + method + "/3",
        "cps",
      );
      assert.deepEqual(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("chcbz-party-v1")).cps,
        ),
        { [method + seconds]: 3 },
      );
      assert.deepEqual(errors, []);
      console.log(
        method,
        seconds,
        real ? "wall clock" : "controlled clock",
        mobile ? "offline" : "online",
        bins,
        await p.innerText("#cps-score"),
        "QR passed",
      );
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
