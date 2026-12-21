const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const mobile of [true, false]) {
      const p = await browser.newPage({
        isMobile: mobile,
        hasTouch: mobile,
        viewport: mobile
          ? { width: 320, height: 640 }
          : { width: 1280, height: 800 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      const url = base + (mobile ? "/zh" : "") + "/10-second-challenge/";
      const kind = mobile ? "blind" : "visible";
      await p.goto(url + "#ten/" + kind + "/9950");
      await p.waitForSelector("#ten-goal:visible");
      assert.ok(
        (await p.locator("#language").getAttribute("href")).endsWith(
          "#ten/" + kind + "/9950",
        ),
      );
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => (window.shared = data),
        }),
      );
      if (mobile && process.env.PREVIEW)
        await p.screenshot({ path: process.env.PREVIEW + "ten-page.png" });
      await p.click("#ten");
      const pad = p.locator("#ten-pad");
      if (mobile) await pad.tap();
      else {
        await p.keyboard.down("Space");
        await p.keyboard.down("Space");
        await p.keyboard.up("Space");
      }
      await p.waitForTimeout(280);
      if (mobile) assert.equal(await pad.locator("b").innerText(), "?.???");
      else assert.ok(Number(await pad.locator("b").innerText()) > 0);
      if (!mobile) await p.waitForTimeout(9650);
      if (mobile) await pad.tap();
      else await p.keyboard.press("Space");
      const ms = Math.round(
        parseFloat(await p.locator("#ten-result").innerText()) * 1000,
      );
      assert.ok(mobile ? ms >= 250 && ms < 3000 : ms >= 9800 && ms < 12000, ms);
      const miss = Math.abs(ms - 10000);
      assert.ok(
        (await p.locator("#ten-compare").innerText()).includes(
          miss === 50 ? "Draw" : String(Math.abs(50 - miss)),
        ),
      );
      await p.click("#ten-share");
      const link = url + "#ten/" + kind + "/" + ms;
      assert.equal(await p.evaluate(() => window.shared.url), link);
      await require("./check-card.cjs")(p, link, "ten");
      await p.click("#ten-retry");
      await pad.click();
      await p.evaluate(() => window.dispatchEvent(new Event("blur")));
      await p.waitForSelector("#ten-retry");
      await p.click(".exit");
      assert.deepEqual(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("chcbz-party-v1")).ten,
        ),
        { [kind]: miss },
      );
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.goto(url + "#ten/visible/9970");
      await p.waitForFunction(() =>
        document.querySelector("#ten-goal").textContent.includes("9.970"),
      );
      await p.reload();
      await p.click("#ten");
      // Fix two input timestamps in the same frame. A frame-based score would be zero.
      await pad.evaluate((el) => {
        const start = performance.now();
        for (const delta of [0, 10030]) {
          const e = new KeyboardEvent("keydown", { code: "Space" });
          Object.defineProperty(e, "timeStamp", { value: start + delta });
          el.dispatchEvent(e);
        }
      });
      assert.equal(await p.locator("#ten-result").innerText(), "10.030 s");
      assert.equal(
        await p.locator("#ten-compare").innerText(),
        mobile ? "平局" : "Draw",
      );
      await p.click(".exit");
      await p.click('[data-ten="blind"]');
      assert.equal(p.url(), url);
      await p.click("#find");
      await p.fill("#query", "10秒挑战");
      assert.equal(
        await p
          .locator("#find-list a")
          .first()
          .evaluate((a) => a.href),
        url,
      );
      await p.goto(url + "#half");
      await p.reload();
      await p.click("#practice-half");
      if (mobile) await pad.tap();
      else await p.keyboard.press("Space");
      await p.waitForFunction(
        () => Number(document.querySelector("#ten-pad b").innerText) > 0.1,
      );
      await p.waitForFunction(
        () => document.querySelector("#ten-pad b").innerText === "?.???",
        null,
        { timeout: 8000 },
      );
      await p.evaluate(() => window.dispatchEvent(new Event("blur")));
      await p.click("#ten-retry");
      for (const ms of [9800, 9940, 10050]) {
        await pad.evaluate((el, ms) => {
          const start = performance.now();
          for (const delta of [0, ms]) {
            const e = new KeyboardEvent("keydown", { code: "Space" });
            Object.defineProperty(e, "timeStamp", { value: start + delta });
            el.dispatchEvent(e);
          }
        }, ms);
        if (ms !== 10050) {
          assert.equal(await p.locator("#ten-bias").count(), 0);
          await p.click("#ten-retry");
        }
      }
      assert.match(
        await p.innerText("#ten-bias"),
        mobile ? /提前 60/ : /60 ms early/,
      );
      assert.equal(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("chcbz-party-v1")).ten.half,
        ),
        50,
      );
      assert.ok(
        await p
          .locator("#panel")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => (window.shared = data),
        }),
      );
      await p.click("#ten-share");
      const invitation = url + "#ten/half/10050";
      assert.equal(await p.evaluate(() => window.shared.url), invitation);
      await require("./check-card.cjs")(p, invitation, "ten");
      await p.click(".exit");
      await p.goto(invitation);
      await p.waitForSelector("#ten-goal:visible");
      assert.equal(
        await p.getAttribute('[data-ten="half"]', "aria-pressed"),
        "true",
      );
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith("#ten/half/10050"),
      );
      await p.click("#ten");
      await pad.click();
      await pad.click();
      await p.waitForSelector("#ten-compare");
      await p.click("#ten-next");
      assert.equal(
        await p.getAttribute('[data-ten="blind"]', "aria-pressed"),
        "true",
      );
      assert.equal(p.url(), url);
      assert.deepEqual(errors, []);
      await p.context().close();
      console.log(
        kind,
        ms +
          " ms: live timer, invitation, card, blur, offline draw, search, disappearing timer, median, QR and blind transition passed",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
