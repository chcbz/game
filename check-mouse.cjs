const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        hasTouch: true,
        viewport: zh
          ? { width: 320, height: 640 }
          : { width: 1200, height: 800 },
      });
      p.setDefaultTimeout(7500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.method() !== "GET" || r.url().includes("/_counts/"))
          errors.push(r.url());
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (s) => (window.shared = s) },
        }),
      );
      const root = base + (zh ? "/zh/" : "/");
      const url = root + "mouse-double-click-test/";
      await p.goto(url + "?private=1");
      const pad = p.locator("#mouse-pad");
      await p.waitForSelector("#mouse-pad[data-state=ready]");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "mouse-" + zh + ".png",
        });
      await pad.tap();
      await pad.click({ button: "right" });
      assert.equal(await p.innerText("#downs"), "0");
      await p.selectOption("#mode", "free");
      await pad.dblclick();
      assert.equal(await p.innerText("#downs"), "2");
      assert.match(await p.innerText("#note"), /1$/);
      await p.selectOption("#button", "middle");
      await pad.click({ button: "middle" });
      assert.equal(await p.innerText("#downs"), "1");
      await p.selectOption("#limit", "40");
      await p.selectOption("#button", "right");
      await p.selectOption("#mode", "slow");
      await pad.click({ button: "right" });
      await p.click("#reset");
      assert.equal(await p.innerText("#downs"), "0");
      for (let i = 0; i < 10; i++) {
        await p.waitForSelector("#mouse-pad[data-state=ready]");
        if (i === 9) await pad.dblclick({ button: "right" });
        else await pad.click({ button: "right" });
      }
      await p.waitForSelector("#mouse-pad[data-state=done]");
      assert.equal(await p.innerText("#downs"), "11");
      assert.match(await p.innerText("#note"), /1/);
      assert.equal(await p.locator("#history span").count(), 10);
      await pad.click({ button: "right" });
      assert.equal(await p.innerText("#downs"), "11");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.click("#copy-settings");
      const hash = "#mouse/right/40/slow";
      assert.equal(await p.evaluate(() => window.shared), url + hash);
      assert.ok((await p.getAttribute("#language", "href")).endsWith(hash));
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.goto(url + hash);
      await p.reload();
      await p.waitForSelector("#mouse-pad[data-state=ready]");
      assert.equal(await p.inputValue("#button"), "right");
      assert.equal(await p.inputValue("#limit"), "40");
      assert.equal(await p.innerText("#downs"), "0");
      await p.click("#race");
      assert.equal(p.url(), root + "cps-test/#cps/5/right/25");
      await p.click("#cps");
      const cps = p.locator("#cps-pad");
      await cps.click({ button: "right" });
      await cps.click({ button: "right" });
      assert.equal(await p.innerText("#cps-score"), "0.4 CPS");
      assert.deepEqual(errors, []);
      console.log(
        url,
        "touch exclusion, free double, wheel, 10 slow right presses + extra, settings-only share and offline right CPS passed",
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
