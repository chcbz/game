const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const zh of [false, true]) {
      const lang = zh ? "zh" : "en",
        base =
          (process.env.BASE || "http://127.0.0.1:18817") +
          (zh ? "/zh/" : "/") +
          "team-building-games/";
      const p = await browser.newPage({
        viewport: zh
          ? { width: 320, height: 620 }
          : { width: 1366, height: 768 },
        hasTouch: zh,
        isMobile: zh,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6500);
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (payload) => (window.sent = payload.url),
        }),
      );
      await p.goto(base + "#break");
      await p.waitForSelector("#break-play:enabled");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      for (const ext of ["pptx", "pdf"]) {
        const [d] = await Promise.all([
          p.waitForEvent("download"),
          p.click("#break-" + ext),
        ]);
        assert.equal(d.suggestedFilename(), "team-break-" + lang + "." + ext);
        assert.deepEqual(
          await fs.readFile(await d.path()),
          await fs.readFile("public/print/" + d.suggestedFilename()),
        );
      }
      await p.click("#break-play");
      for (let i = 0; i < 8; i++) {
        assert.ok(
          (await p.innerText(".break-top")).includes("0" + (i + 1) + " / 08"),
        );
        assert.ok(
          await p.evaluate(() => {
            const d = document.querySelector("#panel");
            return (
              d.scrollWidth <= d.clientWidth + 1 &&
              d.scrollHeight <= d.clientHeight + 1
            );
          }),
          lang + " " + i,
        );
        if ([2, 4, 7].includes(i)) {
          if (!zh && process.env.VERIFY_QR) {
            const image = require("pngjs").PNG.sync.read(
              await p.locator("#break-stage canvas").screenshot(),
            );
            assert.equal(
              require("jsqr")(image.data, image.width, image.height)?.data,
              await p.getAttribute("#break-stage a", "href"),
            );
          }
          assert.ok((await p.locator(".yes").count()) > 0);
          assert.ok(
            (await p.getAttribute("#break-stage a", "href")).endsWith(
              (zh ? "/zh/" : "/") +
                "play/" +
                { 2: "odd", 4: "match", 7: "echo" }[i] +
                "/",
            ),
          );
        } else assert.equal(await p.locator(".yes").count(), 0);
        if (i === 4 && process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "break-" + lang + ".png",
          });
        if (zh) await p.tap("#next-slide");
        else await p.keyboard.press("ArrowRight");
      }
      await p.keyboard.press("Escape");
      await p.click("#break-new");
      await p.click("#next-slide");
      const question = await p.innerText(".break-grid");
      await p.keyboard.press("ArrowLeft");
      await p.click("#exit-slides");
      await p.click("#break-send");
      const url = await p.evaluate(() => window.sent);
      assert.ok(url.endsWith(new URL(p.url()).hash) && !url.endsWith("/513"));
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith(new URL(url).hash),
      );
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.click("#break-play");
      await p.click("#next-slide");
      assert.equal(await p.innerText(".break-grid"), question);
      await p.click("#exit-slides");
      await p.click("#stats");
      assert.ok(!(await p.locator("#panel.projector").count()));
      assert.deepEqual(errors, []);
      await p.close();
      console.log(
        lang,
        "8 slides, both downloads, share, offline replay and dialog cleanup passed",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
