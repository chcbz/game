const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all(
      ["/zh/", "/"].map(async (root) => {
        const mobile = root === "/zh/";
        const page = await browser.newPage({
          hasTouch: mobile,
          isMobile: mobile,
          viewport: mobile
            ? { width: 375, height: 740 }
            : { width: 1280, height: 800 },
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.setDefaultTimeout(6500);
        const url = base + root + "reaction-time-test/";
        await page.goto(url + "#rt5/1500");
        assert.match(
          await page.locator("#friend-target").innerText(),
          /1500 ms/,
        );
        assert.ok(
          (await page.locator("#language").getAttribute("href")).endsWith(
            "#rt5/1500",
          ),
        );
        await page.evaluate(() =>
          Object.defineProperty(navigator, "share", {
            value: async (payload) => (window.payload = payload),
          }),
        );
        assert.ok(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        const hit = () =>
          mobile ? page.tap("#reaction-pad") : page.keyboard.press("Space");
        await page.click("#measure");
        await hit();
        await page.waitForSelector("#trial-next");
        assert.match(await page.locator(".room").innerText(), /0 \/ 5/);
        await page.click("#trial-next");
        await page.evaluate(() => window.dispatchEvent(new Event("blur")));
        await page.click("#trial-next");
        for (let i = 0; i < 5; i++) {
          await page.waitForSelector("#reaction-pad.go");
          await page.waitForTimeout(120);
          await hit();
          if (i < 4) await page.click("#trial-next");
        }
        const median = await page.locator("#median").innerText();
        assert.ok(parseInt(median) >= 100 && parseInt(median) < 1500, median);
        assert.ok(
          (await page.locator("#comparison").innerText()).includes(
            1500 - parseInt(median) + " ms",
          ),
        );
        await page.click("#send-target");
        const invite = await page.evaluate(() => window.payload.url);
        assert.equal(invite, url + "#rt5/" + parseInt(median));
        await require("./check-card.cjs")(page, invite, "reaction");
        await page.click("#send-score");
        const payload = await page.evaluate(() => window.payload);
        assert.ok(payload.text.includes(median));
        assert.equal(payload.url, url + "#shared");
        await page.click("#repeat-test");
        assert.match(await page.locator(".room").innerText(), /1 \/ 5/);
        await page.click(".exit");
        await page.goto(invite);
        await page.waitForFunction(
          (m) => document.querySelector("#friend-target").innerText.includes(m),
          median,
        );
        await page.click("#friend-target button");
        assert.equal(page.url(), url);
        assert.ok(await page.locator("#friend-target").isHidden());
        await page.reload();
        assert.equal(
          await page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("chcbz-party-v1")).reactionMedian,
          ),
          parseInt(median),
        );
        await page.click("#stats");
        assert.ok(
          (
            await page
              .locator('.recent[href$="/reaction-time-test/"]')
              .innerText()
          ).includes(median),
        );
        assert.deepEqual(errors, []);
        console.log(root, "reaction test passed");
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
