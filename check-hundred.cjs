const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const input of ["space", "touch", "right"]) {
      const touch = input === "touch";
      const page = await b.newPage({
        isMobile: touch,
        hasTouch: touch,
        viewport: touch
          ? { width: 320, height: 670 }
          : { width: 1200, height: 800 },
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(6500);
      const url = base + (touch ? "/zh" : "") + "/cps-test/";
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (payload) => (window.invite = payload.url),
        }),
      );
      await page.goto(url + "#hundred/" + input + "/60000");
      await page.waitForSelector("#hundred-start.dark");
      assert.ok(
        (await page.getAttribute("#language", "href")).endsWith(
          "#hundred/" + input + "/60000",
        ),
      );
      assert.match(await page.innerText("#cps-goal"), /60.000 s/);
      assert.ok(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      assert.ok(
        await page
          .locator("#hundred-start")
          .evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight),
      );
      await page.click("#hundred-start");
      const pad = page.locator("#cps-pad");
      await pad.click();
      assert.equal(await pad.locator("b").innerText(), "0");
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      await page.click("#cps-retry");
      if (input === "space") {
        await page.keyboard.down("Space");
        await page.keyboard.down("Space");
        await page.keyboard.up("Space");
        assert.equal(await pad.locator("b").innerText(), "1");
      }
      const { x, y, width, height } = await pad.boundingBox();
      const cx = x + width / 2,
        cy = y + height / 2;
      for (let i = input === "space" ? 1 : 0; i < 100; i++) {
        if (i === 99) assert.equal(await pad.locator("b").innerText(), "99");
        if (touch) await page.touchscreen.tap(cx, cy);
        else if (input === "space") await page.keyboard.press("Space");
        else await page.mouse.click(cx, cy, { button: "right" });
      }
      const score = await page.innerText("#hundred-score");
      const ms = Math.round(parseFloat(score) * 1000);
      assert.ok(ms > 0 && ms < 60000);
      assert.equal(await page.locator("#hundred-splits b").count(), 4);
      assert.equal(
        await page.locator("#hundred-splits b").last().innerText(),
        score,
      );
      assert.ok(
        (await page.innerText("#hundred-diff")).includes(
          ((60000 - ms) / 1000).toFixed(3),
        ),
      );
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector("#panel").scrollWidth <=
            document.querySelector("#panel").clientWidth,
        ),
      );
      if (process.env.PREVIEW && touch)
        await page.screenshot({
          path: process.env.PREVIEW + "race-mobile.png",
        });
      await page.click("#hundred-share");
      const invite = url + "#hundred/" + input + "/" + ms;
      assert.equal(await page.evaluate(() => window.invite), invite);
      await require("./check-card.cjs")(page, invite, "hundred");
      await page.click("#hundred-retry");
      assert.equal(await pad.locator("b").innerText(), "0");
      await page.click(".exit");
      await page.context().setOffline(true);
      await page.goto(invite);
      await page.reload();
      await page.waitForSelector("#hundred-start.dark");
      assert.ok((await page.innerText("#cps-goal")).includes(score));
      const saved = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("chcbz-party-v1")),
      );
      assert.deepEqual(saved.hundred, { [input]: ms });
      assert.equal(saved.cps, undefined);
      await page.click("#hundred-play");
      await page.click("#cps-practice");
      assert.equal(page.url(), url);
      await pad.click();
      assert.equal(await pad.locator("b").innerText(), "1");
      await page.click(".exit");
      await page.click("#cps");
      assert.equal(await page.innerText("#cps-clock"), "5.0 s");
      assert.deepEqual(errors, []);
      await page.close();
      console.log(
        input,
        "100 inputs, splits, comparison, QR, offline rematch and isolated records passed",
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
