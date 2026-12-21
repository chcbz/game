const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const { boards, pictures } = await import("./public/picture-rules.js");
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        hasTouch: zh,
        isMobile: zh,
        viewport: zh
          ? { width: 320, height: 640 }
          : { width: 1280, height: 800 },
      });
      p.setDefaultTimeout(7000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().includes("/_counts/")) errors.push(r.url());
      });
      await p.addInitScript(() => {
        Object.defineProperty(navigator, "share", { value: undefined });
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (t) => (window.link = t) },
        });
      });
      const url = base + (zh ? "/zh/" : "/") + "visual-memory-test/";
      const lang = zh ? "zh" : "en";
      const screenshot = async (name) => {
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "visual-" + lang + "-" + name + ".png",
          });
      };
      await p.goto(base + (zh ? "/zh/" : "/"));
      await p.click("#find");
      await p.fill("#query", "#513");
      await p.press("#query", "Enter");
      await p.waitForURL(url + "#card/513");
      await p.waitForSelector("#grid button:enabled");
      assert.equal(await p.locator("#grid svg").count(), 0);
      await p.goto(url + "#pic/513/7");
      await p.waitForSelector("#go:enabled");
      await screenshot("entry");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      const [card] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#poster"),
      ]);
      assert.equal(
        card.suggestedFilename(),
        "hugh-memory-" + lang + "-513.png",
      );
      if (process.env.PREVIEW)
        await card.saveAs(process.env.PREVIEW + card.suggestedFilename());
      if (process.env.VERIFY_QR) {
        const img = require("pngjs").PNG.sync.read(
          await fs.readFile(await card.path()),
        );
        assert.equal(img.width, 1080);
        assert.equal(img.height, 1350);
        assert.equal(
          require("jsqr")(img.data, img.width, img.height)?.data,
          url + "#card/513",
        );
      }
      const set = boards(513);
      for (let i = 0; i < 3; i++) {
        await p.click("#go");
        const { cells, asks } = set[i];
        const labels = await p
          .locator("#grid button")
          .evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
        assert.deepEqual(
          labels,
          cells.map((id, n) => n + 1 + " · " + pictures[id][zh ? 1 : 0]),
        );
        if (!i) await screenshot("study");
        if (i) await p.click("#go");
        await p.waitForSelector("#grid button:enabled");
        assert.equal(await p.locator("#grid svg").count(), 0);
        if (!i) await screenshot("answer");
        const pick = async (n) =>
          zh
            ? p.locator("#grid button").nth(n).tap()
            : p.keyboard.press(String(n + 1));
        await pick(0);
        await p.click("#undo");
        assert.equal(await p.locator("#grid .picked").count(), 0);
        for (const id of asks) {
          assert.ok(
            (await p.innerText("#prompt")).includes(pictures[id][zh ? 1 : 0]),
          );
          await pick(cells.indexOf(id));
        }
        await p.click("#go");
        assert.equal(await p.locator("#grid .hit").count(), asks.length);
      }
      assert.match(await p.innerText("#task"), /9\/9/);
      await screenshot("result");
      await p.click("#score-kit summary");
      await require("./check-card.cjs")(p, url + "#pic/513/9", "memory");
      await p.click("#score-kit summary");
      await p.click("#send");
      assert.equal(await p.evaluate(() => window.link), url + "#pic/513/9");
      await p.goto(url);
      await p.click("#sample summary");
      await p.locator("#sample img").evaluate((i) => i.decode());
      await p.click("#sample-play");
      await p.waitForURL(url + "#card/513");
      await p.waitForSelector("#grid button:enabled");
      assert.ok(await p.isHidden("#sample"));
      assert.equal(await p.locator("#grid svg").count(), 0);
      await p.goto(url);
      await p.click("#lookup summary");
      await p.fill("#number", "513/8");
      await p.click("#join");
      assert.ok(await p.innerText("#error"));
      await p.fill("#number", "#513");
      await p.press("#number", "Enter");
      await p.waitForURL(url + "#card/513");
      await p.waitForSelector("#grid button:enabled");
      assert.equal(await p.locator("#grid svg").count(), 0);
      assert.match(await p.innerText("#prompt"), /Moon|月亮/);
      await p.keyboard.press("1");
      await p.keyboard.press("3");
      await p.click("#go");
      assert.equal(await p.locator("#grid .miss").count(), 2);
      assert.match(await p.innerText("#prompt"), /2.*5/);
      await p.click("#go");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      const r = await p.goto(
        base + (zh ? "/" : "/zh/") + "visual-memory-test/#card/513",
      );
      assert.ok(r.fromServiceWorker());
      await p.waitForSelector("#grid button:enabled");
      assert.equal(
        await p.getAttribute("#language", "href"),
        url + "#card/513",
      );
      assert.equal(await p.locator("#grid svg").count(), 0);
      await p.goto(url);
      await p.waitForSelector("#fresh:enabled");
      await p.click("#fresh");
      assert.match(p.url(), /#pic\/\d+$/);
      assert.deepEqual(errors, []);
      console.log(
        lang,
        "picture grid, timer, undo, 9 hits, wrong answers, QR, target and offline scan passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
