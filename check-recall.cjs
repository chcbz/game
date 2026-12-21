const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const { cards, challenge } = await import("./public/recall.js");
  const { boards, pictures } = await import("./public/picture-rules.js");
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        viewport: { width: zh ? 375 : 320, height: 760 },
        hasTouch: true,
        isMobile: true,
      });
      const errors = [],
        gifs = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().endsWith(".gif")) gifs.push(r.url());
        if (r.url().includes("_counts")) errors.push("count");
      });
      p.setDefaultTimeout(6000);
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (text) => (window.copied = text) },
        }),
      );
      const root = base + (zh ? "/zh/" : "/");
      await p.goto(root + "embed-games/#memory-gif");
      await p.waitForSelector("#recall-links a");
      assert.deepEqual(gifs, []);
      for (const card of cards) {
        await p.selectOption("#recall-set", String(card.seed));
        const codes = challenge(card, zh);
        for (const format of ["html", "markdown"]) {
          await p.selectOption("#recall-format", format);
          await p.click("#recall-copy");
          assert.equal(await p.evaluate(() => window.copied), codes[format]);
        }
        await p.click("#recall-preview");
        await p.locator("#recall-art img").evaluate((i) => i.decode());
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        assert.equal(
          await p.locator("#recall-art img").getAttribute("src"),
          codes.src,
        );
        if (process.env.PREVIEW && card.seed === 513)
          await p
            .locator("#memory-gif")
            .screenshot({ path: process.env.PREVIEW + "recall" + zh + ".png" });
        await p.click("#recall-preview");
      }
      await p.click("#recall-links a:first-child");
      await p.waitForSelector("#grid .picked");
      assert.equal(p.url(), root + "visual-memory-test/#recall/914/1");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      for (const card of cards) {
        const { cells, asks } = boards(card.seed)[0];
        for (const n of card.slots) {
          const hash = "#recall/" + card.seed + "/" + n;
          await p.goto(root + "visual-memory-test/" + hash);
          await p.waitForFunction(
            ({ seed, n }) =>
              document
                .querySelector("#progress")
                .textContent.includes("#" + seed + " ") &&
              document
                .querySelector("#grid button:nth-child(" + n + ")")
                ?.classList.contains("picked"),
            { seed: card.seed, n },
          );
          assert.equal(await p.locator("#grid svg").count(), 1);
          assert.ok(
            (await p.innerText("#prompt")).includes(
              pictures[asks[1]][zh ? 1 : 0],
            ),
          );
          assert.ok((await p.getAttribute("#language", "href")).endsWith(hash));
          if (n === card.slots[0]) {
            if (process.env.PREVIEW && card.seed === 513)
              await p.screenshot({
                path: process.env.PREVIEW + "guess" + zh + ".png",
              });
            await p.tap("#undo");
            assert.equal(await p.locator("#grid svg").count(), 0);
            await p
              .locator("#grid button")
              .nth(n - 1)
              .tap();
          }
          await p.locator("#grid button").nth(cells.indexOf(asks[1])).tap();
          await p.tap("#go");
          assert.equal(
            await p.locator("#grid .hit").count(),
            n === 1 + cells.indexOf(asks[0]) ? 2 : 1,
          );
        }
      }
      assert.deepEqual(errors, []);
      console.log(
        root,
        "three GIFs, HTML/Markdown, 9 guesses, undo, scoring and offline passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
