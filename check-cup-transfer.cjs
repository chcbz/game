const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    const { readCup } = await import("./public/bracket.js");
    for (const zh of [false, true]) {
      const url = base + (zh ? "/zh/" : "/") + "party-games/";
      const options = {
        viewport: zh
          ? { width: 320, height: 650 }
          : { width: 1100, height: 780 },
        isMobile: zh,
        hasTouch: zh,
      };
      const errors = [];
      const fresh = async () => {
        const p = await b.newPage(options);
        p.setDefaultTimeout(6000);
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("request", (r) => {
          if (r.method() !== "GET") errors.push(r.method());
        });
        await p.addInitScript(() =>
          Object.defineProperty(navigator, "share", {
            value: async (x) => (window.sent = x.url),
          }),
        );
        return p;
      };
      const p = await fresh();
      await p.goto(url + "?hidden=1");
      await p.click("[data-draw='5']");
      await p.click("#manage-cup");
      assert.equal(await p.locator("[data-win]").count(), 2);
      const opening = await p.locator("[data-win]").allTextContents();
      await p.click('[data-win="1"]');
      await p.click("#undo-cup");
      assert.deepEqual(
        await p.locator("[data-win]").allTextContents(),
        opening,
      );
      await p.click('[data-win="0"]');
      await p.click("#send-cup");
      const first = await p.evaluate(() => window.sent);
      assert.ok(first.startsWith(url + "#cup/5/"));
      const restored = readCup(new URL(first).hash);
      assert.equal(restored.turn, 1);
      assert.equal(
        restored.advancers[0] + 1,
        Number(opening[0].match(/\d+/)[0]),
      );
      await p.click("#transfer summary");
      await p.waitForFunction(
        () =>
          document
            .querySelector("#transfer canvas")
            .getContext("2d")
            .getImageData(0, 0, 1, 1).data[3] === 255,
      );
      assert.ok(
        await p.locator("#transfer canvas").evaluate((canvas) => {
          const r = canvas.getBoundingClientRect();
          const box = canvas.closest("dialog").getBoundingClientRect();
          return r.top >= box.top && r.bottom <= box.bottom;
        }),
      );
      if (process.env.VERIFY_QR) {
        const png = require("pngjs").PNG.sync.read(
          Buffer.from(
            await p
              .locator("#transfer canvas")
              .evaluate((c) => c.toDataURL().split(",")[1]),
            "base64",
          ),
        );
        assert.equal(
          require("jsqr")(png.data, png.width, png.height)?.data,
          first,
        );
      }
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "bracket-transfer-" + zh + ".png",
        });
      assert.ok(
        await p
          .locator("#panel")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      const pairs = await p.locator(".bracket li b").allTextContents();
      const other = await fresh();
      await other.goto(first);
      await other.waitForSelector("#resume-cup");
      assert.deepEqual(
        await other.locator(".bracket li b").allTextContents(),
        pairs,
      );
      assert.ok(
        (await other.getAttribute("#language", "href")).endsWith(
          new URL(first).hash,
        ),
      );
      await other.click("#resume-cup");
      await other.waitForSelector("#start");
      assert.deepEqual(
        await other
          .locator(".pair b")
          .evaluateAll((rows) =>
            rows.map((r) => +r.textContent.match(/\d+/)[0]),
          ),
        restored.queue.slice(0, 2).map((n) => n + 1),
      );
      assert.deepEqual(
        await other.locator(".bracket li b").allTextContents(),
        pairs,
      );
      await other.click("#manage-cup");
      for (let i = 0; i < 3; i++) await other.click('[data-win="0"]');
      assert.ok(await other.isHidden("#resume-cup"));
      await other.click("#send-cup");
      const final = await other.evaluate(() => window.sent);
      assert.ok(readCup(new URL(final).hash).champ !== null);
      assert.equal(
        await other.evaluate(() => localStorage.getItem("chcbz-party-v1")),
        null,
      );
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.goto(final);
      await p.waitForSelector("#organizer h2");
      assert.match(await p.innerText("#organizer h2"), /Champion|冠军/);
      await p.click("#undo-cup");
      await p.waitForSelector("#resume-cup");
      await p.click(".exit");
      await p.goto(url + "#cup/5/513/1/5");
      await p.waitForSelector("#panel[open]");
      assert.match(await p.innerText(".room"), /Invalid|无效/);
      assert.deepEqual(errors, []);
      console.log(
        url,
        "manual winners, undo, QR transfer, clean browser resume, champion, offline and invalid result passed",
      );
      await p.close();
      await other.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
