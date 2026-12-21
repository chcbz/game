const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all(
      ["zh", "en"].map(async (lang) => {
        const touch = lang === "zh";
        const page = await browser.newPage({
          hasTouch: touch,
          isMobile: touch,
          viewport: touch
            ? { width: 320, height: 640 }
            : { width: 1150, height: 760 },
        });
        page.setDefaultTimeout(7000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.addInitScript(() =>
          Object.defineProperty(navigator, "share", {
            value: async (x) => (window.payload = x),
          }),
        );
        const url = base + (touch ? "/zh/" : "/") + "cps-test/";
        const link = url + "#battle/5";
        await page.goto(link);
        await page.waitForSelector("#battle.dark:enabled");
        assert.ok(
          (await page.getAttribute("#language", "href")).endsWith("#battle/5"),
        );
        assert.ok(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        await page.evaluate(() =>
          navigator.serviceWorker.ready.then(() => true),
        );
        await page.context().setOffline(true);
        await page.reload();
        if (!touch) {
          await page.click("#test-keys");
          await page.click('[data-pair="FJ"]');
          await page.click("#apply-keys");
        }
        await page.click("#battle");
        await page.evaluate(() => window.dispatchEvent(new Event("blur")));
        await page.click("#battle-retry");
        const pads = page.locator("#battle-pads button");
        const scores = page.locator("#battle-pads b");
        const cdp = await page.context().newCDPSession(page);
        const points = await pads.evaluateAll((ps) =>
          ps.map((pad, id) => {
            const b = pad.getBoundingClientRect();
            return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: id + 1 };
          }),
        );
        const tap = async (indexes) => {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: indexes.map((i) => points[i]),
          });
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        };
        const ready = async () => {
          if (touch) await tap([0, 1]);
          else {
            assert.ok((await pads.first().innerText()).includes("F"));
            await page.keyboard.down("f");
            await page.keyboard.press("j");
            await page.keyboard.up("f");
          }
        };
        await ready();
        if (touch) await tap([1]);
        else await page.keyboard.press("f");
        assert.deepEqual(await scores.allTextContents(), ["0", "0"]);
        await page.waitForSelector("#battle-pads.racing");
        if (touch) {
          await tap([0, 1]);
          await tap([0]);
          await tap([0]);
          await page.keyboard.press("l");
        } else {
          await page.keyboard.down("f");
          await page.keyboard.down("f");
          await page.keyboard.press("j");
          await page.keyboard.up("f");
          await page.keyboard.press("f");
          await page.keyboard.press("f");
        }
        assert.deepEqual(await scores.allTextContents(), ["3", "1"]);
        assert.equal(
          await page.locator("#battle-balance").evaluate((p) => p.position),
          0.75,
        );
        await page.waitForFunction(() =>
          document
            .querySelector("#battle-pads small")
            ?.textContent.includes("CPS"),
        );
        if (process.env.PREVIEW)
          await page.screenshot({
            path: process.env.PREVIEW + "battle-play-" + lang + ".png",
          });
        await page.waitForSelector("#battle-verdict");
        assert.match(await page.innerText("#battle-verdict"), /P1.*2/);
        assert.match(
          await page.innerText(".battle-scores"),
          /0.6 CPS.*0.2 CPS/s,
        );
        await page.click("#battle-splits summary");
        assert.equal(await page.locator("#battle-splits tbody tr").count(), 5);
        await page.click("#battle-share");
        assert.equal(await page.evaluate(() => window.payload.url), link);
        await require("./check-card.cjs")(page, link, "battle");
        await page.click("#battle-retry");
        await page.click("#panel .exit");
        await page.click('[data-seconds="1"]');
        assert.equal(page.url(), url);
        await page.click("#battle");
        await ready();
        await page.waitForSelector("#battle-pads.racing");
        await page.waitForSelector("#battle-verdict");
        assert.match(
          await page.innerText("#battle-verdict"),
          /无人点击|No taps/,
        );
        assert.equal(await page.locator("#solo-card").count(), 0);
        assert.ok(
          await page.evaluate(
            () =>
              !JSON.parse(localStorage.getItem("chcbz-party-v1") || "{}").cps,
          ),
        );
        assert.deepEqual(errors, []);
        console.log(
          lang,
          "offline battle, simultaneous presses, rematch, no input, QR passed",
        );
        await page.close();
      }),
    );
  } finally {
    await browser.close();
  }
})();
