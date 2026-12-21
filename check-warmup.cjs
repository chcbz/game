const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const pack = process.env.QUIZ_PACK;
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const { games } = await import("./public/catalog.js");
  if (pack) {
    assert.equal(base, "https://game.chcbz.net");
    assert.equal(process.env.VERIFY_QR, "1");
    await fs.mkdir(pack);
  }
  const browser = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const out = pack + "/" + (zh ? "zh" : "en");
      const key = [];
      if (pack) await fs.mkdir(out);
      const p = await browser.newPage({
        viewport: zh
          ? { width: 320, height: 640 }
          : { width: 1280, height: 800 },
        hasTouch: zh,
        isMobile: zh,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6500);
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (d) => (window.sent = d),
        }),
      );
      const root = base + (zh ? "/zh" : "") + "/play/";
      await p.goto(root + "flash/#quiz");
      for (const [i, [id]] of games.entries()) {
        const url = root + id + "/#quiz";
        await p.waitForURL(url);
        await p.waitForSelector("#quiz-send:enabled");
        await p.locator("#quiz img").evaluate((img) => img.decode());
        assert.equal(
          await p.locator("#quiz img").evaluate((n) => n.naturalWidth),
          1200,
        );
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        assert.ok(
          (await p.getAttribute("#language", "href")).endsWith(
            "/" + id + "/#quiz",
          ),
        );
        assert.equal(await p.locator("#why").evaluate((d) => d.open), false);
        await p.click('[data-correct="false"]');
        assert.ok(await p.isVisible("#why p"));
        assert.match(await p.innerText("#quiz-feedback"), /Try again|再试试/);
        await p.click('[data-correct="true"]');
        assert.match(await p.innerText("#quiz-feedback"), /Correct|答对/);
        if (process.env.PREVIEW && id === "reverse")
          await p.locator("#quiz").screenshot({
            path: process.env.PREVIEW + "quiz-" + (zh ? "zh" : "en") + ".png",
          });
        await p.click("#quiz-send");
        assert.equal(await p.evaluate(() => window.sent.url), url);
        if (process.env.VERIFY_QR) {
          const [d] = await Promise.all([
            p.waitForEvent("download"),
            p.click("#quiz-card"),
          ]);
          assert.equal(d.suggestedFilename(), "hugh-quiz-" + id + ".png");
          const img = require("pngjs").PNG.sync.read(
            await require("node:fs/promises").readFile(await d.path()),
          );
          assert.equal(img.width, 1080);
          assert.equal(img.height, 1350);
          const decoded = require("jsqr")(img.data, img.width, img.height);
          assert.equal(decoded?.data, url);
          if (pack) {
            const name = String(i + 1).padStart(2, "0") + "-" + id;
            await d.saveAs(out + "/" + name + ".png");
            const selected = await p
              .locator("[data-correct=true]")
              .evaluate((n) => (n.previousElementSibling ? "B" : "A"));
            key.push(
              name +
                " · " +
                (await p.innerText("h1")) +
                "\n" +
                (await p.innerText("#quiz-title")) +
                "\n" +
                selected +
                " · " +
                (await p.innerText("[data-correct=true]")) +
                "\n" +
                (await p.innerText("#why p")) +
                "\n" +
                url,
            );
          }
          if (process.env.PREVIEW)
            await d.saveAs(
              process.env.PREVIEW +
                "q-" +
                (zh ? "zh" : "en") +
                "-" +
                id +
                ".png",
            );
        }
        if (!i) {
          await p.click("#quiz-play");
          await p.click("#start");
          assert.equal(await p.getAttribute("#panel", "data-rule"), id);
          assert.ok(await p.isDisabled(".p1"));
          await p.keyboard.press("Escape");
          await p.click("#panel .exit");
        }
        await p.click("#quiz a");
      }
      await p.waitForURL(root + "flash/#quiz");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.goto(root + "dash/#quiz");
      await p.locator("#quiz img").evaluate((img) => img.decode());
      assert.ok(await p.isVisible("#quiz-card"));
      await p.evaluate(async () => {
        const key = (await caches.keys()).find((k) => k.startsWith("arena-"));
        await (
          await caches.open(key)
        ).delete(
          "/rounds/" + document.documentElement.lang.slice(0, 2) + "-guard.png",
        );
      });
      await p.goto(root + "guard/#quiz");
      await p.waitForSelector("#quiz img[hidden]", { state: "attached" });
      assert.ok(await p.isVisible("#quiz figcaption"));
      assert.ok(await p.isHidden("#quiz-card"));
      await p.click("[data-correct=true]");
      assert.ok(await p.isVisible("#why p"));
      assert.deepEqual(errors, []);
      console.log(
        root,
        "12 screenshots, feedback, links, solo game, offline clues passed",
      );
      if (pack)
        await fs.writeFile(out + "/answers.txt", key.join("\n\n") + "\n");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
