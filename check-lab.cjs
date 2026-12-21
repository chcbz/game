const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all(
      ["en", "zh"].map(async (lang) => {
        const zh = lang === "zh";
        const page = await browser.newPage({
          hasTouch: zh,
          isMobile: zh,
          viewport: zh
            ? { width: 320, height: 670 }
            : { width: 1280, height: 810 },
        });
        page.setDefaultTimeout(6500);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.addInitScript(() => {
          // Shorten only the random waiting interval; keep the actual event clock.
          const timeout = window.setTimeout;
          window.setTimeout = (cb, ms, ...args) =>
            timeout(cb, ms >= 1400 && ms <= 4000 ? 350 : ms, ...args);
          const start = OscillatorNode.prototype.start;
          window.pulses = 0;
          OscillatorNode.prototype.start = function (...args) {
            this.addEventListener("ended", () => window.pulses++);
            return start.apply(this, args);
          };
          Object.defineProperty(navigator, "share", {
            value: async (x) => (window.payload = x),
          });
          localStorage.setItem(
            "chcbz-party-v1",
            JSON.stringify({ reactionMedian: 501, soundMedian: 503 }),
          );
        });
        const link = base + (zh ? "/zh/" : "/") + "reaction-time-test/#compare";
        await page.goto(link);
        await page.waitForSelector("#visual-first:enabled");
        assert.ok(
          (await page.getAttribute("#language", "href")).endsWith("#compare"),
        );
        assert.ok(
          Math.abs((await page.locator("#compare").boundingBox()).y) < 70,
        );
        assert.ok(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        const download = async (id) => {
          const [d] = await Promise.all([
            page.waitForEvent("download"),
            page.click(id),
          ]);
          return fs.readFile(await d.path());
        };
        assert.deepEqual(
          await download("#lab-pdf"),
          await fs.readFile("public/print/reaction-lab-" + lang + ".pdf"),
        );
        await page.evaluate(() =>
          navigator.serviceWorker.ready.then(() => true),
        );
        await page.context().setOffline(true);
        await page.reload();
        const tap = () =>
          zh ? page.tap("#reaction-pad") : page.keyboard.press("Space");
        let pulses = 0;
        const pulse = () =>
          page.waitForFunction((n) => window.pulses >= n, ++pulses);
        async function block(sound, slow) {
          if (sound) {
            await page.click("#sample");
            await pulse();
            await page.click("#heard");
          }
          for (let i = 0; i < 5; i++) {
            if (i > 0) await page.click("#trial-next");
            if (sound) await pulse();
            else await page.waitForSelector("#reaction-pad.go");
            if (slow) await page.waitForTimeout(350);
            await tap();
          }
        }
        await page.click(zh ? "#sound-first" : "#visual-first");
        const seen = [];
        for (let r = 0; r < 2; r++) {
          const first = r === 0 ? zh : !zh;
          await block(first, true);
          await page.click("#next-block");
          await block(!first, false);
          const delta = parseInt(await page.innerText("#pair-gap"));
          assert.ok(first ? delta > 0 : delta < 0);
          seen.push(delta);
          if (r === 1)
            assert.ok(
              (await page.innerText("#prior-gap")).includes(seen[0] + " ms"),
            );
          const csv = (await download("#pair-csv"))
            .toString()
            .split("\r\n")
            .slice(1);
          assert.equal(csv.length, (r + 1) * 2);
          csv.forEach((line, i) => {
            const cells = line.split(",");
            const sound = i === 0 || i === 3 ? zh : !zh;
            assert.equal(
              cells[2],
              sound ? (zh ? "听觉" : "Sound") : zh ? "视觉" : "Sight",
            );
            assert.equal(
              +cells[8],
              cells
                .slice(3, 8)
                .map(Number)
                .sort((a, b) => a - b)[2],
            );
            assert.equal(+cells[9], seen[i >> 1]);
          });
          if (!r) await page.click("#reverse-run");
        }
        await page.click("#share-pair");
        assert.equal(await page.evaluate(() => window.payload.url), link);
        await page.click(".exit");
        assert.deepEqual(
          await page.evaluate(() =>
            JSON.parse(localStorage.getItem("chcbz-party-v1")),
          ),
          { reactionMedian: 501, soundMedian: 503 },
        );
        await page.click("#measure");
        assert.match(await page.innerText("#reaction-pad"), /GO/);
        await page.click(".exit");
        assert.deepEqual(errors, []);
        console.log(
          lang,
          "A4, paired trials offline, reversed order, medians, CSV and score isolation passed",
        );
        await page.close();
      }),
    );
  } finally {
    await browser.close();
  }
})();
