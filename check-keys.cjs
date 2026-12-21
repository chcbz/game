const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/same-keyboard-games/#keys");
    await p.waitForSelector("#key-dialog");
    const active = () => p.locator("#key-dialog .pressed").count();
    await p.keyboard.press("a");
    await p.keyboard.press("l");
    assert.equal(await active(), 0);
    assert.match(await p.innerText("#key-dialog output"), /Waiting/);
    for (const [pair, left, right] of [
      ["AL", "a", "l"],
      ["QP", "q", "p"],
      ["ZM", "z", "m"],
      ["arrows", "ArrowLeft", "ArrowRight"],
      ["split", "w", "ArrowUp"],
      ["FJ", "f", "j"],
    ]) {
      await p.click('[data-pair="' + pair + '"]');
      for (const [a, b] of [
        [left, right],
        [right, left],
      ]) {
        await p.keyboard.down(a);
        assert.equal(await active(), 1);
        await p.keyboard.down(b);
        assert.equal(await active(), 2);
        if (pair === "FJ" && a === left && process.env.PREVIEW)
          await p
            .locator("#key-dialog")
            .screenshot({ path: process.env.PREVIEW + "keyboard.png" });
        await p.keyboard.up(a);
        await p.keyboard.up(b);
        assert.equal(await active(), 0);
        assert.match(await p.innerText("#key-dialog output"), /detected/);
      }
    }
    await p.keyboard.down("f");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.equal(await active(), 0);
    await p.keyboard.up("f");
    await p.click("#apply-keys");
    assert.deepEqual(await p.locator(".hint kbd").allTextContents(), [
      "F",
      "J",
    ]);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    const slugs = await p.evaluate(async () =>
      (await import("/catalog.js")).games.map(([id]) => id),
    );
    assert.equal(slugs.length, 12);
    for (const slug of slugs) {
      await p.goto(base + "/play/" + slug + "/");
      await p.click("[data-mode=duel]");
      await p.click("#start");
      assert.deepEqual(
        await p.locator(".pad span").allTextContents(),
        ["Player 1 / F", "Player 2 / J"],
        slug,
      );
    }
    await p.goto(base + "/zh/play/tug/");
    await p.click("[data-mode=duel]");
    const keys = () => p.locator("[data-key-side]").allTextContents();
    assert.deepEqual(await keys(), ["F", "J"]);
    await p.click("#change-keys");
    await p.click("[data-pair=QP]");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#key-dialog", { state: "detached" });
    assert.deepEqual(await keys(), ["F", "J"]);
    await p.click("#start");
    await p.waitForSelector(".meter:not([hidden])");
    await p.keyboard.press("a");
    await p.keyboard.press("l");
    await p.keyboard.press("Control+f");
    await p.keyboard.down("f");
    await p.keyboard.down("f");
    await p.keyboard.down("j");
    await p.keyboard.up("j");
    await p.keyboard.up("f");
    await p.keyboard.press("j");
    await p.waitForFunction(
      () => document.querySelector(".p1 b").textContent === "2",
    );
    assert.deepEqual(await p.locator(".pad b").allTextContents(), ["1", "2"]);
    assert.match(await p.innerText(".p1 em"), /J \+1/);
    await p.keyboard.press("Escape");
    await p.click("#resume");
    await p.click("#change-keys");
    await p.click("[data-pair=arrows]");
    await p.click("#apply-keys");
    assert.deepEqual(await keys(), ["←", "→"]);
    await p.click("#start");
    await p.waitForSelector(".meter:not([hidden])");
    await p.keyboard.press("ArrowLeft");
    await p.keyboard.press("ArrowRight");
    await p.waitForFunction(
      () => document.querySelector(".p1 b").textContent === "1",
    );
    assert.deepEqual(await p.locator(".pad b").allTextContents(), ["1", "1"]);
    await p.setViewportSize({ width: 320, height: 600 });
    await p.goto(base + "/zh/same-keyboard-games/");
    await p.click("#test-keys");
    assert.ok(
      await p.evaluate(
        () => document.querySelector("#key-dialog").scrollWidth <= innerWidth,
      ),
    );
    await p.click("[data-pair=AL]");
    await p.click("#apply-keys");
    await p.reload();
    assert.deepEqual(await p.locator(".hint kbd").allTextContents(), [
      "A",
      "L",
    ]);
    assert.deepEqual(errors, []);
    console.log(
      "Six pairs in both orders; focus, cancel, repeat, modifiers, offline scoring, retry, arrows and reset passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
