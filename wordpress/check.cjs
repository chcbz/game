const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const read = (f) => fs.readFileSync(path.join(process.argv[2], f), "utf8");
(async () => {
  const { cases } = await import("./fixtures.js");
  const { frameCode } = await import("../public/widget-code.js");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 760, height: 780 },
    });
    page.setDefaultTimeout(6000);
    const requests = [],
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (req) => {
      if (req.url().startsWith("https://game.chcbz.net/")) requests.push(req);
    });
    await page.route("http://127.0.0.1:18879/*", (r) => {
      const js = r.request().url().endsWith("play.js");
      return r.fulfill({
        contentType: js ? "text/javascript" : "text/html; charset=utf-8",
        body: js
          ? read("play.js")
          : '<!doctype html><meta charset="utf-8">' +
            read("content.html") +
            '<script src="/play.js"></script>',
      });
    });
    await page.goto("http://127.0.0.1:18879/article");
    const blocks = page.locator(".hugh-game");
    assert.equal(await blocks.count(), cases.length);
    assert.equal(await page.locator("iframe").count(), 0);
    assert.equal(requests.length, 0);
    for (const [i, { kind, lang, seconds, width }] of cases.entries()) {
      const b = blocks.nth(i),
        button = b.locator("button");
      const ref = frameCode(kind, lang, seconds, width);
      assert.ok(await button.isVisible());
      assert.equal(
        await button.getAttribute("data-hugh-src"),
        "https://game.chcbz.net" + ref.path,
      );
      assert.equal(await button.getAttribute("data-hugh-title"), ref.title);
      assert.equal(await button.getAttribute("data-hugh-width"), String(width));
    }
    for (const kind of ["ten", "reaction", "cps"]) {
      const i = cases.findIndex(
        (c) => c.kind === kind && c.lang === "zh" && c.width === 320,
      );
      const b = blocks.nth(i);
      await b.locator("button").click();
      const pad = b.frameLocator("iframe").locator("button");
      await pad.waitFor();
      assert.equal(await pad.evaluate(() => window.origin), "null");
      assert.equal(await pad.evaluate(() => document.referrer), "");
      assert.equal(
        await b.locator("iframe").getAttribute("sandbox"),
        frameCode(kind, "zh").sandbox,
      );
      assert.equal((await b.locator("iframe").boundingBox()).width, 320);
      await pad.click();
      if (kind === "cps") assert.equal(await pad.innerText(), "1");
      else
        assert.ok(
          await b
            .frameLocator("iframe")
            .locator(kind === "ten" ? ".running" : ".wait")
            .count(),
        );
    }
    assert.deepEqual(
      requests.map((r) => r.url()),
      ["ten", "reaction", "cps"].map(
        (k) => "https://game.chcbz.net/" + k + "-widget.html",
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "28 settings + fallback, no pre-click loads, 3 playable live embeds passed",
    );
  } finally {
    await browser.close();
  }
})();
