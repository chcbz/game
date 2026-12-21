const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [false, true]) {
      const p = await b.newPage({
        viewport: { width: zh ? 320 : 1100, height: zh ? 640 : 820 },
        isMobile: zh,
        hasTouch: zh,
      });
      p.setDefaultTimeout(5500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async ({ url }) => (window.sent = url),
        }),
      );
      const url = base + (zh ? "/zh/" : "/") + "2-player-rhythm-game/";
      const custom = "llrbrrlblbrbrrlb";
      const full = url + "#duet/120/" + custom + "/14";
      await p.goto(full);
      await p.waitForSelector("#start-duet:enabled");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.evaluate(() => {
        let now = 0;
        performance.now = () => now;
        window.requestAnimationFrame = (cb) => {
          window.tick = cb;
          return 1;
        };
        window.play = (button, pattern, step, skip) => {
          document.getElementById(button).click();
          const start = now + step * 4;
          [...pattern].forEach((n, i) => {
            now = start + i * step;
            window.tick();
            if (Math.floor(i / 4) === skip) return;
            for (const code of n === "b"
              ? ["KeyA", "KeyL"]
              : [n === "l" ? "KeyA" : "KeyL"]) {
              const e = new KeyboardEvent("keydown", { code });
              Object.defineProperty(e, "timeStamp", { value: now });
              window.dispatchEvent(e);
            }
          });
          now = start + 16 * step;
          window.tick();
        };
      });
      await p.evaluate(
        (notes) => window.play("start-duet", notes, 500, 2),
        custom,
      );
      assert.match(await p.innerText("#result"), /12\/16/);
      assert.match(await p.innerText("#weak"), /3.*0\/4.*100 BPM/);
      const before = await p.evaluate(() => JSON.stringify(localStorage));
      assert.ok(before.includes("12"));
      await p.evaluate(() => window.play("weak", "lbrb".repeat(4), 600));
      assert.match(
        await p.innerText("#stats"),
        /100 BPM.*4\/4 → 4\/4 → 4\/4 → 4\/4/,
      );
      assert.match(await p.innerText("#result"), /16\/16/);
      assert.equal(p.url(), full);
      assert.ok(await p.isHidden("#share-duet"));
      assert.equal(await p.locator("#poster-box *").count(), 0);
      assert.equal(
        before,
        await p.evaluate(() => JSON.stringify(localStorage)),
      );
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await p.click("#send-loop");
      const shared = await p.evaluate(() => window.sent);
      assert.equal(shared, url + "#loop/3/100/" + custom);
      await p.evaluate(
        (notes) => window.play("start-duet", notes, 500),
        custom,
      );
      assert.match(await p.innerText("#result"), /Target beaten|超过目标/);
      assert.ok(await p.isVisible("#share-duet"));
      await p.goto(shared);
      await p.waitForSelector('#bars button:nth-child(3)[aria-pressed="true"]');
      assert.equal(await p.inputValue("#speed"), "100");
      assert.ok(await p.isHidden("#target"));
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith(
          "#loop/3/100/" + custom,
        ),
      );
      await p.click("#loop");
      assert.match(await p.innerText("#guide"), /3.*100 BPM/);
      await p.click("#stop-duet");
      assert.deepEqual(errors, []);
      console.log(
        url,
        "weak bar, four perfect loops, protected best, original target, shared drill and offline play passed",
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
