const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    {
      // Pin frame time so we verify the visible cue and the input handler together.
      const p = await browser.newPage();
      await p.goto(base + "/play/beat/");
      await p.evaluate(() => {
        let time = 0;
        performance.now = () => time;
        window.requestAnimationFrame = (callback) => {
          window.frame = callback;
          return 1;
        };
        window.move = (t) => {
          time = 1800 + t;
          window.frame();
        };
        document.querySelector("[data-mode=duel]").click();
        document.querySelector("#start").click();
      });
      for (let i = 0; i < 8; i++) {
        for (const [offset, key, positions] of [
          [0, "l", ["0%", "100%"]],
          [300, "a", ["50%", "50%"]],
        ]) {
          const t = i * 600 + offset;
          await p.evaluate((t) => window.move(t), t);
          assert.deepEqual(
            await p
              .locator(".p0 .meter>*")
              .evaluateAll((nodes) => nodes.map((e) => e.style.left)),
            positions,
          );
          await p.keyboard.press(key);
          await p.evaluate((t) => window.move(t), t);
        }
      }
      assert.deepEqual(await p.locator(".pad b").allTextContents(), [
        "8",
        "-8",
      ]);
      await p.evaluate(() => window.move(4800));
      assert.match(
        await p.locator(".room small").innerText(),
        /8 pts \(8\/8 hits\) : -8 pts \(0\/8 hits\)/,
      );
      await p.close();
      console.log("Eight rhythm cues aligned with scoring");
    }
    {
      let ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      });
      let p = await ctx.newPage();
      p.setDefaultTimeout(5000);
      let errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (e) => {
        if (e.type() === "error") errors.push(e.text());
      });
      await p.goto(base + "/zh/");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.locator(".fav").first().click();
      await p.reload();
      await p.click("#filter");
      assert.equal(await p.locator("article:visible").count(), 1);
      await p.goto(base + "/zh/play/tug/");
      await p.click("[data-mode=duel]");
      await p.click("#start");
      await p.waitForFunction(() =>
        document.querySelector(".pad em")?.textContent.includes("连点"),
      );
      let cdp = await ctx.newCDPSession(p);
      for (let points of [
        [
          { x: 156, y: 622, id: 1 },
          { x: 174, y: 185, id: 2 },
        ],
        [{ x: 156, y: 622, id: 1 }],
      ]) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: points,
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      }
      await p.waitForTimeout(150);
      assert.deepEqual(await p.locator(".pad b").allTextContents(), ["2", "1"]);
      await p.waitForSelector("#next", { timeout: 7000 });
      await p.click("#next");
      await p.click("#start");
      await p.waitForFunction(() =>
        document.querySelector(".pad em")?.textContent.includes("连点"),
      );
      await p.keyboard.press("a");
      await p.waitForSelector("#poster", { timeout: 7000 });
      console.log(
        "touch + keyboard duel passed",
        await p.locator("dialog h2").innerText(),
      );
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          value: async ({ url }) => (window.testLink = url),
        }),
      );
      await p.click("#share");
      assert.match(
        await p.evaluate(() => window.testLink),
        /\/zh\/play\/tug\/#v1\/duel\/2\/\d+$/,
      );
      const dl = p.waitForEvent("download");
      await p.waitForSelector("#challenge-code");
      await p.click("#poster");
      const card = await dl;
      assert.equal(card.suggestedFilename(), "party-arena.png");
      if (process.env.CARD_PATH) {
        await card.saveAs(process.env.CARD_PATH);
        console.log("Expected QR:", await p.evaluate(() => window.testLink));
      }
      await p.click(".exit");
      await p.reload();
      await p.click("#stats");
      assert.match(await p.locator(".room").innerText(), /能量拔河 · 2 次/);
      await p.goto(base + "/#v1/cup/5/789");
      await p.click("#join");
      await p.click("#start");
      await p.keyboard.press("Escape");
      await p.click("#resume");
      await p.click(".exit");
      await p.click("[data-mode=daily]");
      await p.click("#start");
      assert.equal(await p.locator(".pad:disabled").count(), 1);
      await p.keyboard.press("Escape");
      await p.click(".exit");
      await p.click("[data-mode=relay]");
      await p.selectOption("#size", "8");
      await p.click("#begin");
      assert.match(await p.locator(".room").innerText(), /Wins needed: 7/);
      await ctx.setOffline(true);
      await p.goto(base + "/play/dash/");
      await p.click("[data-mode=solo]");
      await p.click("#start");
      assert.equal(await p.locator(".pad").count(), 2);
      await ctx.setOffline(false);
      console.log("challenge, pause, relay, CPU, offline and poster passed");
      await p.goto(base + "/classic/");
      await p.click("[data-game=tiles]");
      assert.equal(await p.locator(".tile").count(), 16);
      assert.deepEqual(errors, []);
    }
    {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 800 },
      });
      page.setDefaultTimeout(3000);
      let errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const links = [
        ...require("fs")
          .readFileSync("dist/sitemap.xml", "utf8")
          .matchAll(/<loc>([^<]+)/g),
      ].map((x) => new URL(x[1]).pathname);
      assert.equal(links.length, 64);
      assert.equal(
        links.filter(
          (p) =>
            !p.endsWith("/mouse-double-click-test/") && !p.endsWith("/multi-touch-test/") && !p.endsWith("/keyboard-ghosting-test/") && !p.endsWith("/2-player-rhythm-game/") && !p.endsWith("/visual-memory-test/") && !p.endsWith("/choice-reaction-time-test/") && !p.endsWith("/embed-games/") && !p.endsWith("/random-game-picker/"),
        ).length,
        48,
      );
      await page.clock.install();
      for (const path of links) {
        await page.goto(base + path);
        assert.equal(
          await page.locator('link[rel="canonical"]').getAttribute("href"),
          "https://game.chcbz.net" + path,
        );
        if (path.endsWith("/mouse-double-click-test/")) {
          await page.waitForSelector('#mouse-pad[data-state="ready"]');
          assert.equal(await page.innerText("#downs"),"0");
          continue;
        }
        if (path.endsWith("/multi-touch-test/")) {
          await page.waitForSelector("#surface");
          assert.match(await page.innerText("#progress"),/0\/24/);
          continue;
        }
        if (path.endsWith("/keyboard-ghosting-test/")) {
          await page.waitForSelector("#board .goal");
          continue;
        }
        if (path.endsWith("/2-player-rhythm-game/")) {
          await page.waitForSelector("#start-duet:enabled");
          continue;
        }
        if (path.endsWith("/visual-memory-test/")) {
          await page.waitForSelector("#go:enabled");
          assert.equal(await page.locator("#grid svg").count(),1);
          continue;
        }
        if (path.endsWith("/choice-reaction-time-test/")) {
          await page.waitForSelector("#begin:enabled");
          assert.equal(await page.locator("#tiles button").count(),2);
          continue;
        }
        if (path.endsWith("/random-game-picker/")) {
          await page.waitForSelector("#spin:enabled");
          assert.equal(await page.locator("#disc svg g").count(), 12);
          continue;
        }
        if (path.endsWith("/embed-games/")) {
          await page.waitForSelector("#stage iframe");
          assert.equal(await page.locator("[data-widget]").count(), 3);
          continue;
        }
        const deck = await page.evaluate(() => document.body.dataset.deck);
        const mode = (await page.locator("[data-mode=solo]").count())
          ? "solo"
          : (await page.locator("[data-mode=duel]").count())
            ? "duel"
            : (await page.locator("[data-mode=daily]").count())
              ? "daily"
              : "cup";
        await page.click("[data-mode=" + mode + "]");
        if (mode === "cup") await page.click("#begin");
        if (deck)
          assert.ok(
            deck
              .split(" ")
              .includes(
                await page.evaluate(
                  () =>
                    document.querySelector(".room h2").textContent &&
                    [...document.querySelectorAll("article")].find((a) =>
                      document
                        .querySelector(".room h2")
                        .textContent.includes(
                          a.querySelector("strong").textContent,
                        ),
                    )?.dataset.card,
                ),
              ),
            path,
          );

        await page.click("#start");
        await page.clock.fastForward(2200);
        await page.keyboard.press("a");
        await page.clock.fastForward(8000);
        assert.equal(await page.locator("#next").count(), 1, path);
      }
      assert.deepEqual(errors, []);
      console.log("48 pages: bot, keyboard, canonical and scores passed");
      await page.goto(base + "/");
      await page.click("[data-mode=daily]");
      for (let i = 0; i < 12; i++) {
        await page.click("#start");
        assert.equal(await page.locator(".p1 span").innerText(), "CPU");
        // A stalled frame must show the signal before a timeout or CPU win.
        await page.clock.fastForward(12000);
        if (await page.locator(".playing").count())
          await page.clock.fastForward(8000);
        if (await page.locator("#poster").count()) break;
        await page.click("#next");
      }
      assert.match(await page.locator(".room").innerText(), /No player input/);
      const stats = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("chcbz-party-v1")),
      );
      assert.equal(stats.days.length, 0);
      assert.equal(stats.played, 0);
      console.log("Idle matches do not earn stats or a daily streak");
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
