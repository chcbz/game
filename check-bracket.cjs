const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const ctx = await b.newContext({
        viewport: zh
          ? { width: 320, height: 680 }
          : { width: 1200, height: 780 },
        isMobile: zh,
        hasTouch: zh,
      });
      const p = await ctx.newPage(),
        errors = [];
      p.setDefaultTimeout(6000);
      p.on("pageerror", (e) => errors.push(e.message));
      const path = (zh ? "/zh" : "") + "/party-games/";
      await p.clock.install();
      await p.goto(base + path);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      assert.equal(await p.locator("[data-draw]").count(), 6);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      const pdf = "/print/brackets-" + (zh ? "zh" : "en") + ".pdf";
      const [sheets] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#print-pdf"),
      ]);
      assert.deepEqual(
        await fs.readFile(await sheets.path()),
        await fs.readFile("public" + pdf),
      );
      assert.deepEqual(
        await p
          .locator(".draw-table a")
          .evaluateAll((as) => as.map((a) => a.getAttribute("href"))),
        Array.from({ length: 6 }, (_, i) => pdf + "#page=" + (i + 1)),
      );
      if (zh) {
        await p.waitForFunction(() => !!navigator.serviceWorker.controller);
        // Force dynamic imports to use the worker, not the HTTP cache.
        const client = await ctx.newCDPSession(p);
        await client.send("Network.clearBrowserCache");
        await ctx.setOffline(true);
      }
      await p.click("[data-draw='5']");
      assert.equal(await p.inputValue("#size"), "5");
      const pairs = p.locator(".bracket li b");
      await p.waitForSelector(".bracket[open]");
      assert.equal(await pairs.count(), 4);
      assert.match(await pairs.last().innerText(), /#2.*#3/);
      await p.click("#redraw");
      await p.selectOption("#size", "8");
      await p.waitForSelector(".bracket li:nth-child(7)");
      assert.equal(await pairs.count(), 7);
      const download = async (n, stage) => {
        const [file] = await Promise.all([
          p.waitForEvent("download"),
          p.click("#cup-png"),
        ]);
        assert.equal(file.suggestedFilename(), "hugh-bracket-" + n + ".png");
        const data = await fs.readFile(await file.path());
        assert.equal(data.readUInt32BE(16), 1080);
        assert.equal(data.readUInt32BE(20), 1350);
        if (process.env.PREVIEW)
          await file.saveAs(
            process.env.PREVIEW +
              "cup-" +
              stage +
              "-" +
              (zh ? "zh" : "en") +
              ".png",
          );
        if (process.env.VERIFY_QR) {
          const png = require("pngjs").PNG.sync.read(data);
          const qr = require("jsqr")(png.data, png.width, png.height);
          const prefix = base + path + "#v1/cup/" + n + "/";
          assert.ok(qr?.data.startsWith(prefix));
          return qr.data;
        }
      };
      const vector = async (n, final = false) => {
        const [file] = await Promise.all([
          p.waitForEvent("download"),
          p.click("#cup-svg"),
        ]);
        assert.equal(file.suggestedFilename(), "hugh-bracket-" + n + ".svg");
        // Open the downloaded file itself, not a blob: image injected into
        // the production page (its CSP intentionally permits only self).
        const dir = await fs.mkdtemp(
          require("node:os").tmpdir() + "/hugh-print-",
        );
        const target = dir + "/" + file.suggestedFilename();
        await file.saveAs(target);
        const viewer = await b.newPage({
          viewport: { width: 1120, height: 790 },
        });
        let rendered;
        try {
          await viewer.goto(require("node:url").pathToFileURL(target).href);
          rendered = await viewer.evaluate(() => ({
            url: document.querySelector("a").getAttribute("href"),
            wins: document.querySelectorAll('rect[fill="#a1e0c3"]').length,
          }));
          rendered.image = await viewer.screenshot();
        } finally {
          await viewer.close();
          await fs.unlink(target);
          await fs.rmdir(dir);
        }
        assert.equal(rendered.wins, final ? n - 1 : 0);
        if (process.env.VERIFY_QR) {
          const png = require("pngjs").PNG.sync.read(rendered.image);
          assert.equal(
            require("jsqr")(png.data, png.width, png.height)?.data,
            rendered.url,
          );
        }
        return rendered.url;
      };
      await vector(8);
      await download(8, "draw");
      await p.selectOption("#size", "5");
      await p.waitForSelector(".bracket[open]");
      assert.ok(
        await p
          .locator("#panel")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      );
      const draw = await pairs.allTextContents();
      const downloaded = await download(5, "start");
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async (x) => (window.shared = x),
        }),
      );
      await p.click("#cup-share");
      const link = await p.evaluate(() => window.shared.url);
      assert.ok(link.startsWith(base + path + "#v1/cup/5/"));
      if (downloaded) assert.equal(downloaded, link);
      assert.equal(await vector(5), link);
      await p.click("#begin");
      await p.waitForSelector(".bracket summary");
      assert.deepEqual(await pairs.allTextContents(), draw);
      for (let i = 0; i < 4; i++) {
        const matchup = await p
          .locator(".bracket li[aria-current] b")
          .textContent();
        const players = await p.locator(".pair b").allTextContents();
        assert.deepEqual(
          matchup.match(/\d+/g),
          players.map((t) => t.match(/\d+/)[0]),
        );
        await p.click("#start");
        await p.clock.fastForward(2200);
        await p.keyboard.press("a");
        await p.clock.fastForward(8600);
        await p.waitForSelector(".bracket summary");
        assert.match(await pairs.nth(i).textContent(), /→/);
        if (i !== 3) await p.click("#next");
      }
      assert.match(
        await p.locator(".bracket summary").innerText(),
        zh ? /冠军/ : /Champion/,
      );
      await p.click(".bracket summary");
      assert.equal(await download(5, "final"), downloaded);
      assert.equal(await vector(5, true), link);
      await p.click("#manage-cup");
      await p.waitForSelector("#send-cup");
      await p.click("#send-cup");
      const progress = await p.evaluate(() => window.shared.url);
      assert.ok(progress.startsWith(base + path + "#cup/5/"));
      const winners = await p.locator(".bracket li b").allTextContents();
      await p.goto(progress);
      await p.reload();
      await p.waitForSelector("#send-cup");
      assert.equal(await p.locator("#resume-cup").count(), 0);
      assert.deepEqual(
        await p.locator(".bracket li b").allTextContents(),
        winners,
      );
      if (link) {
        await p.goto(base + path + new URL(link).hash);
        await p.reload();
        await p.click("#join");
        await p.waitForSelector(".bracket summary");
        assert.deepEqual(await pairs.allTextContents(), draw);
      }
      assert.deepEqual(errors, []);
      console.log(
        path,
        "5/8 player draw, byes, semifinal, final, PDF, SVG, PNG" +
          (downloaded ? ", QR replay" : ", link replay") +
          (zh ? ", offline" : "") +
          " passed",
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
