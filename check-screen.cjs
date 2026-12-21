const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const [width, height, lang] of [
      [320, 568, ""],
      [810, 390, "zh/"],
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
      });
      p.setDefaultTimeout(4500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.method() !== "GET") errors.push(r.url());
      });
      await p.addInitScript((block) => {
        if (block)
          Object.defineProperty(document, "fullscreenEnabled", {
            value: false,
          });
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (text) => (window.link = text) },
        });
      }, !!lang);
      const url = base + "/" + lang + "multi-touch-test/";
      await p.goto(url + "?private=1#screen");
      await p.waitForSelector("#scan:enabled");
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith("#screen"),
      );
      await p.tap("#copy-scan");
      assert.equal(await p.evaluate(() => window.link), url + "#screen");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.tap("#scan");
      await p.waitForSelector("#scanner[open]");
      const fs = await p.evaluate(() => !!document.fullscreenElement);
      assert.equal(fs, !lang);
      const grid = await p.locator("#zones").boundingBox();
      assert.deepEqual(grid, { x: 0, y: 0, width, height });
      const covered = () => p.innerText("#coverage");
      const cell = async (n) => {
        const pt = await p.locator("#zones i").nth(n).boundingBox();
        await p.touchscreen.tap(pt.x + pt.width / 2, pt.y + pt.height / 2);
      };
      await p.mouse.click(10, 10);
      assert.equal(await covered(), "0/96");
      await cell(0);
      await cell(0);
      await cell(width > height ? 11 : 7);
      assert.equal(await covered(), "2/96");
      await p.tap("#swap");
      await cell(95);
      assert.equal(await covered(), "3/96");
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "screen-" + width + ".png",
        });
      if (process.env.VERIFY_QR) {
        // Checking hit targets alone misses fullscreen top-layer paint bugs.
        const png = require("pngjs").PNG.sync.read(await p.screenshot());
        const i =
          4 *
          (Math.floor(png.height * 0.54) * png.width +
            Math.floor(png.width * 0.55));
        assert.deepEqual([...png.data.slice(i, i + 3)], [65, 57, 81]);
      }
      await p.tap("#finish");
      await p.waitForSelector("#review");
      assert.match(await p.innerText("#total"), /3\/96.*93$/);
      assert.equal(await p.locator("#map i:not(:empty)").count(), 3);
      await p.waitForFunction(() => !document.fullscreenElement);
      await p.tap("#scan");
      await p.waitForSelector("#scanner[open]");
      await cell(0);
      const c = await p.context().newCDPSession(p);
      await c.send("Emulation.setDeviceMetricsOverride", {
        mobile: true,
        deviceScaleFactor: 1,
        width: height,
        height: width,
      });
      await p.waitForFunction(
        () => document.querySelector("#coverage").textContent === "0/96",
      );
      assert.equal(
        await p.locator("#zones.wide").count(),
        Number(height > width),
      );
      await c.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 10, y: 10, id: 1 }],
      });
      await c.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: height - 10, y: 10, id: 1 }],
      });
      await p.waitForFunction(
        () => document.querySelector("#coverage").textContent === "2/96",
      );
      await p.evaluate(() => {
        window.released = new Promise((resolve) =>
          document
            .querySelector("#zones")
            .addEventListener("pointerup", () => resolve(true), { once: true }),
        );
      });
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await p.waitForFunction(() => window.released);
      await p.click("#wipe");
      assert.equal(await covered(), "0/96");
      for (let i = 0; i < 96; i++) {
        if (i === 48) await p.tap("#swap");
        await cell(i);
      }
      assert.equal(await covered(), "96/96");
      await p.tap("#finish");
      await p.waitForSelector("#review");
      assert.match(await p.innerText("#total"), /96\/96.*0$/);
      await p.tap("#next-pair");
      await p.waitForSelector("#surface .left");
      assert.equal(await p.innerText("#now"), "0");
      assert.equal(await p.evaluate(() => localStorage.length), 0);
      assert.deepEqual(errors, []);
      console.log(
        width,
        fs ? "native fullscreen" : "viewport fallback",
        "96 cells, edges, retest map, rotate, offline and two-finger handoff passed",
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
