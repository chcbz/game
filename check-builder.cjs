const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        viewport: { width: zh ? 320 : 1280, height: zh ? 760 : 900 },
        isMobile: zh,
        hasTouch: zh,
      });
      p.setDefaultTimeout(6000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().includes("/_counts/")) errors.push(r.url());
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (text) => (window.clip = text) },
        }),
      );
      const url = base + (zh ? "/zh/" : "/") + "embed-games/";
      await p.goto(url);
      const frame = p.frameLocator("#stage iframe");
      await frame.locator("button").waitFor();
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "builder-" + (zh ? "zh" : "en") + ".png",
        });
      for (const game of ["ten", "reaction", "cps"]) {
        await p.click('[data-widget="' + game + '"]');
        assert.equal(await p.isVisible("#duration"), game === "cps");
        for (const lang of ["en", "zh"]) {
          await p.selectOption("#locale", lang);
          if (game === "cps") await p.selectOption("#duration", "10");
          const target =
            "/" + game + "-widget.html#" + lang + (game === "cps" ? "/10" : "");
          await frame.locator("button").waitFor();
          assert.equal(
            await frame
              .locator("button")
              .evaluate(() => location.pathname + location.hash),
            target,
          );
          assert.equal(
            await frame.locator("button").evaluate(() => window.origin),
            "null",
          );
          await p.selectOption("#width", "320");
          assert.ok((await p.locator("iframe").boundingBox()).width <= 320);
          await p.click("#copy");
          const html = await p.inputValue("#snippet");
          assert.equal(await p.evaluate(() => window.clip), html);
          assert.ok(
            html.includes('src="https://game.chcbz.net' + target + '"'),
          );
          assert.ok(html.includes("max-width:320px"));
          const setup = p.url();
          await p.click("#md-jump");
          await p.selectOption("#difficulty", "2");
          assert.equal(p.url(), setup + "/badge/2");
          await p.click("#md-copy");
          const md = await p.inputValue("#md-code");
          assert.equal(await p.evaluate(() => window.clip), md);
          const href = await p.getAttribute("#md-preview", "href");
          assert.ok(md.endsWith("](https://game.chcbz.net" + href + ")"));
          assert.ok(
            href.endsWith(
              {
                ten: "#ten/visible/9990",
                reaction: "#rt5/220",
                cps: "#cps/10/space/80",
              }[game],
            ),
          );
          await p.locator("#md-preview img").evaluate((i) => i.decode());
          assert.ok(
            await p.evaluate(() => document.body.scrollWidth <= innerWidth),
          );
          if (
            process.env.PREVIEW &&
            game === "reaction" &&
            lang === (zh ? "zh" : "en")
          )
            await p
              .locator("#readme")
              .screenshot({
                path: process.env.PREVIEW + "badge-" + lang + ".png",
              });
          await p.selectOption("#difficulty", "1");
          await p.click("#wp-jump");
          await p.click("#wp-copy");
          assert.equal(p.url(), setup);
          assert.equal(
            await p.evaluate(() => window.clip),
            `[hugh_game game="${game}" lang="${lang}" width="320"${game === "cps" ? ' seconds="10"' : ""}]`,
          );
          await p.click("#copy-link");
          assert.equal(await p.evaluate(() => window.clip), p.url());
        }
      }
      await p.selectOption("#difficulty", "0");
      const config = p.url();
      await p.reload();
      assert.equal(await p.inputValue("#duration"), "10");
      await p.click("#language");
      await p.waitForSelector("#duration:visible");
      assert.ok(p.url().endsWith("#cps/zh/10/320/badge/0"));
      assert.equal(await p.inputValue("#difficulty"), "0");
      assert.equal(await p.inputValue("#locale"), "zh");
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#example"),
      ]);
      assert.equal(d.suggestedFilename(), "hugh-cps-zh.html");
      const example = await fs.readFile(await d.path(), "utf8");
      assert.ok(example.includes(await p.inputValue("#snippet")));
      const demo = await b.newPage();
      demo.setDefaultTimeout(5000);
      demo.on("console", (m) => {
        if (m.type() === "error") console.error(m.text());
      });
      const host = require("node:http").createServer((_, res) => {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(example.replace("https://game.chcbz.net", base));
      });
      await new Promise((resolve) => host.listen(0, "127.0.0.1", resolve));
      try {
        const loaded = demo.waitForResponse((r) =>
          r.url().includes("/cps-widget.html"),
        );
        await demo.goto("http://127.0.0.1:" + host.address().port + "/sample");
        assert.equal((await loaded).status(), 200);
        const pad = demo.frameLocator("iframe").locator("button");
        await pad.click();
        assert.equal(await pad.innerText(), "1");
      } finally {
        await demo.close();
        host.close();
      }
      await p.goto(base + "/");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      const offline = await p.goto(config);
      assert.ok(offline.fromServiceWorker());
      await p.waitForSelector("#duration:visible");
      // Chromium can report online on the first service worker navigation.
      // A real offline transition must also drop the remote preview, not the code.
      await p.context().setOffline(false);
      await p.context().setOffline(true);
      await pageOffline();
      async function pageOffline() {
        await p.waitForFunction(
          () => !navigator.onLine && !document.querySelector("iframe"),
        );
      }
      assert.ok((await p.inputValue("#md-code")).includes("#cps/10/space/40"));
      assert.ok((await p.inputValue("#snippet")).includes("#zh/10"));
      await p.context().setOffline(false);
      await p.click('[data-widget="reaction"]');
      await frame.locator("button").waitFor();
      assert.deepEqual(errors, []);
      console.log(
        url,
        "widgets, language, width, copy, link, demo and offline code passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
