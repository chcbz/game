const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    await Promise.all(
      [true, false].map(async (mobile) => {
        const p = await b.newPage({
          viewport: mobile
            ? { width: 320, height: 640 }
            : { width: 1280, height: 800 },
          isMobile: mobile,
          hasTouch: mobile,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("request", (r) => {
          if (r.url().includes("/_counts/")) errors.push(r.url());
        });
        p.setDefaultTimeout(6000);
        await p.addInitScript(() =>
          Object.defineProperty(navigator, "clipboard", {
            value: { writeText: async (s) => (window.clip = s) },
          }),
        );
        const path = (mobile ? "/zh/" : "/") + "choice-reaction-time-test/";
        const size = mobile ? 4 : 2;
        await p.goto(base + path + "#choice/" + size + "/8/450");
        await p.waitForSelector("#begin:enabled");
        assert.match(await p.innerText("#target"), /8\/12 · 450 ms/);
        assert.equal(await p.locator("#tiles button").count(), size);
        await p.click("#begin");
        await p.evaluate(() => window.dispatchEvent(new Event("blur")));
        assert.ok(await p.isVisible("#begin"));
        await p.click("#begin");
        await p.keyboard.press("f");
        await p.waitForSelector("#steps .miss");
        await p.waitForSelector(".lit");
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "choice-" + size + ".png",
          });
        await p.waitForSelector("#steps i:nth-child(2).miss");
        for (let i = 2; i < 12; i++) {
          const lit = p.locator("#tiles .lit");
          await lit.waitFor();
          const key = await lit.evaluate((b) => b.firstChild.data);
          if (i === 2) await p.keyboard.press(key === "F" ? "j" : "f");
          else if (mobile) await lit.tap();
          else await p.keyboard.press(key.toLowerCase());
          await p.waitForSelector(
            "#steps i:nth-child(" + (i + 1) + ")." + (i === 2 ? "miss" : "hit"),
          );
        }
        await p.waitForSelector("#results button#copy");
        assert.match(
          await p.innerText("#cue"),
          /9\/12.*(挑战成功|Target beaten)/,
        );
        assert.match(await p.innerText("#results"), /75%/);
        await p.click("#copy");
        const url = await p.evaluate(() => window.clip);
        assert.ok(url.startsWith(base + path + "#choice/" + size + "/9/"));
        await require("./check-card.cjs")(p, url, "choice");
        assert.match(await p.innerText("#compare"), /9\/12/);
        await p.click("#switch");
        assert.equal(await p.locator("#tiles button").count(), 6 - size);
        for (let i = 0; i < 12; i++) {
          if (i < 3) {
            await p.waitForFunction(() =>
              document.querySelector("#cue").textContent.match(/Wait|等待/),
            );
            await p.keyboard.press("f");
          } else {
            const tile = p.locator("#tiles .lit");
            await tile.waitFor();
            await p.keyboard.press(
              await tile.evaluate((b) => b.firstChild.data.toLowerCase()),
            );
          }
          await p.waitForSelector(
            "#steps i:nth-child(" + (i + 1) + ")." + (i < 3 ? "miss" : "hit"),
          );
        }
        await p.waitForSelector("#delta:visible");
        assert.match(await p.innerText("#delta"), /[+-]?\d+ ms/);
        assert.equal((await p.innerText("#compare")).match(/9\/12/g).length, 2);
        await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await p.context().setOffline(true);
        const response = await p.goto(
          url.replace(
            path,
            mobile
              ? "/choice-reaction-time-test/"
              : "/zh/choice-reaction-time-test/",
          ),
        );
        assert.ok(response.fromServiceWorker());
        await p.waitForSelector("#target:visible");
        assert.match(await p.innerText("#target"), /9\/12/);
        assert.equal(await p.getAttribute("#language", "href"), url);
        await p.click('[data-size="' + (6 - size) + '"]');
        assert.ok(await p.isHidden("#target"));
        await p.click("#begin");
        await p.waitForSelector(".lit");
        await p.click("#stop");
        assert.ok(await p.isVisible("#begin"));
        assert.deepEqual(errors, []);
        console.log(
          path,
          size,
          "keys, early, timeout, wrong, 9 correct, score card, share, offline and language passed",
        );
        await p.close();
      }),
    );
  } finally {
    await b.close();
  }
})();
