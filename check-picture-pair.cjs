const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const { boards } = await import("./public/picture-rules.js");
  const b = await chromium.launch();
  try {
    await Promise.all(
      [true, false].map(async (zh) => {
        const p = await b.newPage({
          isMobile: zh,
          hasTouch: zh,
          viewport: zh
            ? { width: 320, height: 640 }
            : { width: 1280, height: 800 },
        });
        const errors = [];
        p.setDefaultTimeout(8500);
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("request", (r) => {
          if (r.url().includes("/_counts/")) errors.push(r.url());
        });
        await p.addInitScript(() => {
          Object.defineProperty(navigator, "share", { value: undefined });
          Object.defineProperty(navigator, "clipboard", {
            value: { writeText: async (text) => (window.link = text) },
          });
        });
        const url = base + (zh ? "/zh/" : "/") + "visual-memory-test/";
        const shot = async (name) => {
          if (process.env.PREVIEW)
            await p.screenshot({
              path:
                process.env.PREVIEW +
                "pair-" +
                (zh ? "zh" : "en") +
                name +
                ".png",
            });
        };
        await p.goto(url + "#pair");
        await p.waitForSelector("#pair-mode[aria-pressed=true]");
        await p.click("#solo-mode");
        await p.waitForSelector("#poster:visible");
        await p.goto(url + "#pic/513/8");
        await p.waitForSelector("#prompt:text('8/9')");
        await p.click("#pair-mode");
        assert.equal(p.url(), url + "#pair/513");
        assert.ok(
          (await p.getAttribute("#language", "href")).endsWith("#pair/513"),
        );
        await shot("start");
        assert.ok(await p.isHidden("#poster"));
        const set = boards(513);
        for (let i = 0; i < 3; i++) {
          const { cells, asks } = set[i];
          let first;
          for (let j = 0; j < 2; j++) {
            const player = (i + j) % 2;
            await p.click("#go");
            const t = Date.now();
            assert.ok(await p.isHidden("#go"));
            assert.ok(
              (await p.innerText("#progress")).endsWith(String(player + 1)),
            );
            const layout = await p
              .locator("#grid button")
              .evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
            if (!j) first = layout;
            else assert.deepEqual(first, layout);
            await p.waitForSelector("#grid button:enabled");
            assert.ok(Date.now() - t > 4550);
            for (const id of asks) {
              const n = (cells.indexOf(id) + (!zh || player ? 0 : 1)) % 9;
              if (zh) await p.locator("#grid button").nth(n).tap();
              else await p.keyboard.press(String(n + 1));
            }
            await p.click("#go");
            if (j === 0) {
              assert.equal(await p.locator("#grid .covered").count(), 9);
              assert.equal(
                await p
                  .locator("#grid svg,#grid [aria-label],#points div")
                  .count(),
                0,
              );
              assert.ok(await p.isHidden("#points"));
              assert.ok(await p.isHidden("#sharing"));
              assert.ok(await p.isHidden("#score-kit"));
              if (!i) await shot("handoff");
            }
          }
          assert.equal(await p.locator("#points div").count(), asks.length);
          assert.equal(
            await p.locator(zh ? "#grid .split" : "#grid .both").count(),
            asks.length,
          );
        }
        assert.equal(await p.innerText("#task"), zh ? "玩家 2 获胜" : "Draw");
        assert.match(await p.innerText("#prompt"), zh ? /0 : 9/ : /9 : 9/);
        await shot("result");
        await p.click("#send");
        assert.equal(await p.evaluate(() => window.link), url + "#pair/513");
        await p.click("#score-kit summary");
        await require("./check-card.cjs")(p, url + "#pic/513/9", "memory");
        assert.deepEqual(errors, []);
        await p.click("#fresh");
        assert.match(p.url(), /#pair\/\d+$/);
        assert.ok(await p.isHidden("#score-kit"));
        await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await p.context().setOffline(true);
        const r = await p.reload();
        assert.ok(r.fromServiceWorker());
        await p.waitForSelector("#pair-mode[aria-pressed=true]");
        await p.click("#go");
        await p.waitForSelector("#grid button:enabled");
        console.log(
          url,
          "timed study x6, hidden pass, alternating starter, shared target, score QR and offline rematch passed",
        );
        await p.close();
      }),
    );
  } finally {
    await b.close();
  }
})();
