// Test origin and consent without recording production requests.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const dnt of [false, true]) {
      const page = await browser.newPage({ serviceWorkers: "block" });
      page.setDefaultTimeout(3000);
      const events = [];
      await page.addInitScript((dnt) => {
        Object.defineProperty(navigator, "webdriver", { value: false });
        Object.defineProperty(navigator, "doNotTrack", {
          value: dnt ? "1" : "0",
        });
      }, dnt);
      await page.route("**/*", async (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (url.pathname.startsWith("/_counts/")) {
          events.push([
            url.pathname,
            req.method(),
            req.headers().origin,
            req.headers().referer,
          ]);
          return route.fulfill({ status: 204 });
        }
        const path =
          "dist" +
          url.pathname +
          (url.pathname.endsWith("/") ? "index.html" : "");
        if (fs.existsSync(path)) return route.fulfill({ path });
        return route.abort();
      });
      await page.goto("https://game.chcbz.net/party-games/?ignored=yes#shared");
      assert.equal(events.length, 0);
      await page.click("#privacy");
      await page.click("#consent");
      await page.click("[data-mode=cup]");
      await page.click("#begin");
      await page.waitForTimeout(200);
      assert.deepEqual(
        events.map((x) => x[0]),
        dnt
          ? []
          : [
              "/_counts/en/party-games/share/view/none/none",
              "/_counts/en/party-games/share/setup/cup/none",
            ],
      );
      for (const [, method, origin, ref] of events) {
        assert.equal(method, "POST");
        assert.equal(origin, "https://game.chcbz.net");
        assert.equal(ref, "https://game.chcbz.net/");
      }
      await page.click(".exit");
      await page.goto("https://game.chcbz.net/play/beat/", {
        referer: "https://github.com/chcbz/game",
      });
      await page.waitForTimeout(200);
      if (!dnt)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/beat/github/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/zh/10-second-challenge/#ten/blind/9950",
      );
      await page.waitForTimeout(200);
      if (!dnt) {
        assert.equal(
          events.at(-1)[0],
          "/_counts/zh/10-second-challenge/invite/view/none/none",
        );
        assert.equal(events.at(-1)[3], "https://game.chcbz.net/");
      }
      await page.goto(
        "https://game.chcbz.net/10-second-challenge/#widget/ten/visible/9980",
      );
      await page.waitForTimeout(200);
      if (!dnt)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/10-second-challenge/widget/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/zh/10-second-challenge/#blind3/170",
      );
      await page.waitForSelector("#ten-pad");
      await page.waitForTimeout(200);
      if (!dnt) {
        assert.deepEqual(
          events.slice(-2).map((x) => x[0]),
          [
            "/_counts/zh/10-second-challenge/invite/view/none/none",
            "/_counts/zh/10-second-challenge/invite/setup/solo/clock",
          ],
        );
        assert.equal(events.at(-1)[3], "https://game.chcbz.net/");
      }
      await page.goto("https://game.chcbz.net/reaction-time-test/#widget");
      await page.waitForTimeout(200);
      if (!dnt) {
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/reaction-time-test/widget/view/none/none",
        );
        await page.click("#privacy");
        await page.click("#consent");
      }
      await page.reload();
      assert.equal(events.length, dnt ? 0 : 8);
      await page.close();
    }
    console.log("Default off, opt-in, origin, opt-out and DNT passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
