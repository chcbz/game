const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
const write = process.env.WRITE_DECK === "1";
if (write) assert.equal(new URL(base).hostname, "127.0.0.1");
(async () => {
  const browser = await chromium.launch();
  try {
    const { games } = await import("./public/catalog.js");
    const all = games.map((g) => g[0]);
    for (const lang of ["en", "zh"]) {
      const root = lang === "en" ? "/" : "/zh/";
      const path = root + "random-game-picker/";
      const pdf = "/print/game-cards-" + lang + ".pdf";
      const p = await browser.newPage({
        viewport: { width: 320, height: 600 },
        deviceScaleFactor: write ? 3 : 1,
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(6000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(
        () => (window.print = () => (window.printed = true)),
      );
      await p.goto(base + path + "#cards");
      await p.waitForSelector("#print-picked:enabled");
      assert.equal(p.url(), base + path + "#cards");
      assert.equal(await p.getAttribute("#deck-pdf", "href"), pdf);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      async function verify(button, ids, full = false) {
        const before = p.url();
        await p.click(button);
        await p.waitForFunction(() => window.printed);
        await p.emulateMedia({ media: "print" });
        const links = await p
          .locator(".card-sheet a")
          .evaluateAll((nodes) => nodes.map((a) => a.href));
        assert.deepEqual(
          links,
          ids.map(
            (id) => "https://game.chcbz.net" + root + "play/" + id + "/#shared",
          ),
        );
        assert.equal(
          await p.locator(".card-sheet").count(),
          Math.ceil(ids.length / 6),
        );
        assert.ok(await p.isHidden("main"));
        assert.deepEqual(
          await p
            .locator(".card-sheet article")
            .evaluateAll((cards) =>
              cards
                .filter(
                  (c) =>
                    c.scrollHeight > c.clientHeight + 1 ||
                    c.scrollWidth > c.clientWidth + 1 ||
                    c.querySelector("p").getBoundingClientRect().bottom >
                      c.querySelector("a").getBoundingClientRect().top,
                )
                .map((c) => c.innerText),
            ),
          [],
        );
        if (full && process.env.PREVIEW)
          await p
            .locator(".card-sheet")
            .first()
            .screenshot({
              path: process.env.PREVIEW + "deck-" + lang + ".png",
            });
        if (full && write) {
          await p
            .locator(".card-sheet article")
            .first()
            .screenshot({
              path: "public/rounds/" + lang + "-deck.png",
            });
          await p.pdf({
            path: "public" + pdf,
            preferCSSPageSize: true,
            printBackground: true,
          });
        } else {
          await p.evaluate(() => window.dispatchEvent(new Event("afterprint")));
        }
        await p.emulateMedia({ media: "screen" });
        await p.evaluate(() => (window.printed = false));
        assert.equal(await p.locator("#game-deck").count(), 0);
        assert.equal(p.url(), before);
      }
      await verify("#print-picked", all, true);
      if (!write) {
        const download = await p.request.get(base + pdf);
        assert.ok(download.ok());
        if (process.env.VERIFY_QR) {
          const sample = await p.request.get(
            base + "/rounds/" + lang + "-deck.png",
          );
          const image = require("pngjs").PNG.sync.read(await sample.body());
          assert.equal(
            require("jsqr")(image.data, image.width, image.height)?.data,
            "https://game.chcbz.net" + root + "play/flash/#shared",
          );
        }
        assert.deepEqual(
          await download.body(),
          require("node:fs").readFileSync("public" + pdf),
        );
      }
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.click("#custom summary");
      await p.click("[data-set=clear]");
      assert.ok(await p.isDisabled("#print-picked"));
      await p.check("[value=flash]");
      await verify("#print-picked", ["flash"]);
      await p.check("[value=tug]");
      await p.click("#spin");
      await p.waitForSelector("#duel:visible");
      const left = ["flash", "tug"];
      const winner = (await p.getAttribute("#duel", "href"))
        .split("/play/")[1]
        .split("/")[0];
      await verify(
        "#print-rest",
        left.filter((id) => id !== winner),
      );
      await verify("#print-picked", left);
      await p.click("#spin");
      assert.ok(await p.isHidden("#print-rest"));
      assert.deepEqual(errors, []);
      console.log(
        lang,
        "all 12 links, print layout, offline custom and remaining decks, draw preservation passed",
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
