const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        isMobile: zh,
        hasTouch: zh,
        viewport: zh
          ? { width: 320, height: 568 }
          : { width: 1280, height: 800 },
        reducedMotion: zh ? "reduce" : "no-preference",
      });
      const errors = [];
      p.setDefaultTimeout(7500);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().includes("/_counts/")) errors.push("unexpected counts");
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (d) => (window.sent = d.url),
        }),
      );
      const root = base + (zh ? "/zh/" : "/"),
        url = root + "random-game-picker/";
      await p.goto(root);
      await p.click(".wheel-entry");
      await p.waitForSelector("#spin:enabled");
      assert.equal(p.url(), url);
      assert.ok(
        await p.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            document.querySelector("#spin").getBoundingClientRect().bottom <=
              innerHeight,
        ),
      );
      await p.click("#spin");
      if (!zh) assert.ok(await p.isDisabled("#spin"));
      await p.waitForSelector("#duel:visible");
      assert.match(p.url(), /#spin\/4095\/\d+\/1$/);
      await p.click("#custom summary");
      await p.click("[data-set=clear]");
      await p.check("input[value=flash]");
      assert.ok(await p.isDisabled("#spin"));
      await p.check("input[value=tug]");
      assert.equal(await p.innerText("#size"), "2");
      assert.ok(p.url().endsWith("#pool/3"));
      await p.reload();
      await p.waitForSelector("#spin:enabled");
      assert.equal(await p.locator("input:checked").count(), 2);
      await p.click("#spin");
      await p.waitForSelector("#launch:visible");
      const first = p.url();
      const link = await p.getAttribute("#duel", "href");
      assert.match(link, /\/play\/(flash|tug)\/#v1\/duel\/2\/\d+$/);
      const winner = link.split("/play/")[1].split("/")[0];
      assert.ok(
        (await p.getAttribute("#solo", "href")).includes(
          "/" + winner + "/#v1/solo/2/",
        ),
      );
      await p.click("#send-draw");
      await p.waitForSelector("#draw-code:visible");
      assert.equal(await p.evaluate(() => window.sent), first);
      if (process.env.VERIFY_QR) {
        const img = require("pngjs").PNG.sync.read(
          await p.locator("#draw-code").screenshot(),
        );
        assert.equal(
          require("jsqr")(img.data, img.width, img.height)?.data,
          first,
        );
      }
      await p.click("#language");
      await p.waitForSelector("#duel:visible");
      assert.ok(p.url().endsWith(new URL(first).hash));
      assert.ok(
        (await p.getAttribute("#duel", "href")).includes("/" + winner + "/"),
      );
      await p.click("#spin");
      await p.waitForSelector("#duel:visible");
      assert.ok(await p.isDisabled("#spin"));
      const second = await p.getAttribute("#duel", "href");
      assert.ok(!second.includes("/" + winner + "/"));
      assert.equal(await p.locator("#disc g").count(), 1);
      await p.goto(first);
      await p.waitForSelector("#duel:visible");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.waitForSelector("#duel:visible");
      assert.equal(await p.getAttribute("#duel", "href"), link);
      await p.click("#spin");
      await p.waitForSelector("#duel:visible");
      assert.equal(
        (await p.getAttribute("#duel", "href")).split("/play/")[1],
        second.split("/play/")[1],
      );
      await p.click("#duel");
      await p.click("#join");
      await p.click("#start");
      assert.equal(
        await p.getAttribute("#panel", "data-rule"),
        winner === "flash" ? "tug" : "flash",
      );
      await p.goBack();
      await p.click("#reset");
      assert.equal(await p.locator("#disc g").count(), 2);
      assert.ok(await p.isHidden("#launch"));
      await p.goto(url + "#spin/1/0/3");
      await p.waitForFunction(() => location.hash === "");
      assert.equal(await p.locator("#disc g").count(), 12);
      assert.deepEqual(errors, []);
      console.log(
        url,
        "wheel, preset persistence, no repeats, QR, language switch, offline match and back passed",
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
