const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const { boards } = await import("./public/picture-rules.js");
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.clock.setFixedTime(new Date("2028-02-28T23:50Z"));
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (t) => (window.result = t) },
      }),
    );
    const url = base + "/zh/visual-memory-test/";
    await p.goto(url);
    const day = () => p.innerText("#memory-week a:first-child strong");
    const play = async (seed, offset = 0, card = false) => {
      for (const [i, { cells, asks }] of boards(seed).entries()) {
        if (!card || i) {
          await p.click("#go");
          await p.click("#go");
        }
        for (const id of asks)
          await p
            .locator("#grid button")
            .nth((cells.indexOf(id) + offset) % 9)
            .click();
        await p.click("#go");
      }
      await p.waitForSelector("#memory-days");
    };
    await p.waitForSelector("#memory-week a");
    assert.equal(await p.locator("#memory-week a").count(), 7);
    assert.equal(await day(), "—");
    await play(20280228, 1);
    assert.equal(await day(), "0/9");
    await play(20280228);
    assert.equal(await day(), "0/9");
    await p.click("#memory-copy");
    const text = await p.evaluate(() => window.result);
    assert.equal(
      text,
      `Hugh Games · 看图记忆 2028-02-28 · 0/9\n⬜⬜\n⬜⬜⬜\n⬜⬜⬜⬜\n挑战同一组题 → ${url}#pic/20280228/0`,
    );
    await p.clock.setFixedTime(new Date("2028-02-29T00:05Z"));
    await p.goto(text.split(" → ")[1]);
    await play(20280228);
    assert.equal(await day(), "—");
    await p.goto(url + "#card/20280229");
    await play(20280229, 0, true);
    assert.equal(await day(), "—");
    await p.click("#memory-week a:first-child");
    await p.waitForSelector("#memory.ready");
    await play(20280229);
    assert.equal(await day(), "9/9");
    await p.goto(base + "/visual-memory-test/");
    await p.waitForSelector("#memory-week a");
    assert.equal(await p.innerText("#memory-streak"), "Streak: 2 days");
    assert.equal(
      await p.innerText("#memory-week a:nth-child(2) strong"),
      "0/9",
    );
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.evaluate(() => {
      navigator.clipboard.writeText = async () => {
        throw Error();
      };
    });
    await p.click("#memory-copy");
    assert.match(
      await p.innerText("#memory-result"),
      /🟩🟩🟩🟩\n.*#pic\/20280229\/9$/,
    );
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.clock.setFixedTime(new Date("2028-03-02T00:05Z"));
    await p.reload();
    await p.waitForSelector("#memory-week a");
    assert.equal(await p.innerText("#memory-streak"), "Streak: 0 days");
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error();
        },
      }),
    );
    await p.reload();
    await play(20280302);
    assert.match(await p.innerText("#memory-streak"), /Storage unavailable/);
    assert.equal(await day(), "9/9");
    assert.deepEqual(errors, []);
    console.log(
      "Daily memory: first score, zero, card exclusion, old challenge, leap day, streak, language, copy fallback and storage denial passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
