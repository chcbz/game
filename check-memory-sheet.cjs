const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const { boards, pictures } = await import("./public/picture-rules.js");
  const b = await chromium.launch();
  try {
    for (const lang of ["en", "zh"]) {
      const zh = lang === "zh",
        root = (zh ? "/zh/" : "/") + "visual-memory-test/";
      const p = await b.newPage({
        viewport: { width: zh ? 320 : 1280, height: 760 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      await p.addInitScript(() => {
        window.print = () => (window.calls = (window.calls || 0) + 1);
      });
      await p.goto(base + (zh ? "/zh/" : "/") + "family-games/");
      await p.click('a[href$="visual-memory-test/#worksheet"]');
      await p.waitForURL(base + root + "#worksheet");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      assert.ok(
        (await p.locator("#language").getAttribute("href")).endsWith(
          "#worksheet",
        ),
      );
      const [pdf] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#memory-pdf"),
      ]);
      assert.equal(pdf.suggestedFilename(), "memory-" + lang + ".pdf");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.click("#fresh");
      assert.match(p.url(), /#pic\/\d+$/);
      await p.goto(base + root + "#pic/4294967295/7");
      await p.waitForSelector('#print-set:has-text("4294967295")');
      await p.click("#print-set");
      await p.waitForFunction(() => window.calls === 1);
      assert.equal(await p.locator(".ms-page").count(), 5);
      const set = boards(4294967295);
      const items = set.flatMap((b) =>
        b.asks.map((id) => [
          pictures[id][zh ? 1 : 0],
          String(b.cells.indexOf(id) + 1),
        ]),
      );
      for (const page of [3, 4]) {
        const el = p.locator(".ms-page").nth(page);
        assert.deepEqual(
          await el.locator(".ms-item span").allTextContents(),
          items.map((x) => x[0]),
        );
        assert.deepEqual(
          await el.locator(".ms-item b").allTextContents(),
          items.map((x) => (page === 3 ? "" : x[1])),
        );
        assert.equal(
          await el.locator(".ms-replay").getAttribute("href"),
          "https://game.chcbz.net" + root + "#pic/4294967295",
        );
      }
      assert.equal(await p.isVisible("#sheet-pages"), false);
      const out = await p.pdf({
        preferCSSPageSize: true,
        printBackground: true,
        ...(process.env.PDFDIR
          ? { path: process.env.PDFDIR + "/memory-" + lang + ".pdf" }
          : {}),
      });
      assert.equal(out.toString("latin1").match(/\/Type \/Page\b/g)?.length, 5);
      await p.evaluate(() => window.dispatchEvent(new Event("afterprint")));
      assert.equal(await p.locator("#sheet-pages").count(), 0);
      await p.click("#go");
      assert.equal(await p.isVisible("#print-set"), false);
      assert.deepEqual(errors, []);
      console.log(
        lang,
        "static PDF, offline custom sheet, all prompts, key, replay, 5 printed pages and game handoff passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
