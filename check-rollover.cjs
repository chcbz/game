const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const [width, locale] of [
      [320, ""],
      [375, "zh/"],
      [1280, ""],
    ]) {
      const p = await b.newPage({ viewport: { width, height: 780 } });
      p.setDefaultTimeout(5000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.method() !== "GET" || r.url().includes("_counts"))
          errors.push(r.url());
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (s) => (window.clip = s) },
        }),
      );
      const url = base + "/" + locale + "keyboard-ghosting-test/";
      await p.goto(url + "?ignore=1#test/__proto__");
      await p.waitForSelector("#board .goal");
      assert.equal(await p.inputValue("#preset"), "move");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "roll" + width + ".png",
        });
      const held = () => p.locator(".key-row .down").count();
      await p.keyboard.press("w");
      assert.equal(await held(), 0);
      await p.click("#board");
      for (const k of ["w", "d", "Space"]) await p.keyboard.down(k);
      assert.equal(await held(), 3);
      assert.match(await p.innerText("#result"), /✓/);
      await p.evaluate(() => window.dispatchEvent(new Event("blur")));
      assert.equal(await held(), 0);
      for (const k of ["w", "d", "Space"]) await p.keyboard.up(k);
      await p.selectOption("#preset", "six");
      for (const k of "asdjkl") await p.keyboard.down(k);
      assert.equal(await held(), 6);
      assert.match(await p.innerText("#peak"), /6$/);
      await p.keyboard.press("Escape");
      for (const k of "asdjkl") await p.keyboard.up(k);
      assert.equal(await held(), 0);
      await p.selectOption("#preset", "FJ");
      await p.keyboard.press("Control+f");
      assert.equal(await held(), 0);
      for (const [a, c] of [
        ["f", "j"],
        ["j", "f"],
      ]) {
        assert.ok(await p.isDisabled("#apply"));
        await p.keyboard.down(a);
        await p.keyboard.down(c);
        await p.keyboard.up(a);
        await p.keyboard.up(c);
      }
      assert.deepEqual(await p.evaluate(() => Object.keys(localStorage)), []);
      await p.click("#apply");
      assert.equal(
        await p.evaluate(() => localStorage.getItem("chcbz-party-v1:keys")),
        "FJ",
      );
      await p.click("#link");
      assert.equal(await p.evaluate(() => window.clip), url + "#test/FJ");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.click("#language");
      await p.waitForSelector("#board .goal");
      assert.equal(await p.inputValue("#preset"), "FJ");
      assert.ok(await p.isDisabled("#apply"));
      await p.click(".routes a:first-child");
      await p.waitForSelector(".hint kbd");
      assert.deepEqual(await p.locator(".hint kbd").allTextContents(), [
        "F",
        "J",
      ]);
      assert.deepEqual(errors, []);
      console.log(
        width,
        locale || "en",
        "multi-key, focus, two orders, link and offline controls passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
