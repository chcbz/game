// Reproduce a long main-thread stall and make event creation/dispatch distinct.
// Exercise the real click handlers, visible signals and CPU scheduling together.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 320, height: 700 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    async function begin(id, mode = "duel") {
      await p.goto(base + "/zh/play/" + id + "/#v1/" + mode + "/2/513");
      if (!(await p.locator("#join").count())) await p.reload();
      await p.click("#join");
      await p.evaluate(() => {
        let now = 0;
        performance.now = () => now;
        window.requestAnimationFrame = (cb) => {
          window.frame = cb;
        };
        window.tick = (t) => {
          now = t;
          frame();
        };
        window.tap = (side, stamp, dispatch, touch) => {
          now = dispatch;
          const e = touch
            ? new PointerEvent("pointerdown", {
                pointerType: "touch",
                isPrimary: side === 0,
              })
            : new KeyboardEvent("keydown", { code: side ? "KeyL" : "KeyA" });
          Object.defineProperty(e, "timeStamp", { value: stamp });
          (touch
            ? document.querySelector(".p" + side)
            : document
          ).dispatchEvent(e);
        };
        document.querySelector("#start").click();
        if (document.querySelector("#panel").dataset.rule !== "clock")
          tick(1800);
      });
    }
    for (const id of ["flash", "reverse"]) {
      await begin(id);
      const cue = id === "flash" ? "GO" : "STOP";
      const early = id === "flash" ? "···" : "GO";
      assert.equal(await p.locator(".p0 b").textContent(), early);
      await p.evaluate(() => tap(0, 6100, 6100, false));
      assert.match(await p.locator(".room h2").textContent(), /玩家 2/);
      assert.match(await p.locator(".reaction-times").textContent(), /抢跑/);
      await begin(id, "solo");
      await p.evaluate(() => tick(6100));
      assert.equal(await p.locator(".p0 b").textContent(), cue);
      await p.evaluate(() => {
        tick(6500);
        tap(0, 6318, 6600, false);
      });
      assert.equal(
        await p.locator("#reaction-gap").textContent(),
        "相差 155 ms",
      );
      assert.match(await p.locator(".room h2").textContent(), /玩家 1/);
      await begin(id);
      await p.evaluate(() => {
        tick(6100);
        tap(0, 6318, 6400, true);
        tick(6410);
      });
      assert.equal(await p.locator(".p0 b").textContent(), "✓");
      assert.equal(await p.locator(".p1 b").textContent(), cue);
      await p.evaluate(() => tap(1, 6347, 6510, true));
      assert.deepEqual(await p.locator(".reaction-times b").allTextContents(), [
        "玩家 1 · 218 ms",
        "玩家 2 · 247 ms",
      ]);
      assert.equal(
        await p.locator("#reaction-gap").textContent(),
        "相差 29 ms",
      );
      assert.ok(
        await p
          .locator("#panel")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      );
      if (process.env.TIMING_PREVIEW && id === "flash")
        await p.screenshot({ path: process.env.TIMING_PREVIEW });
      await begin(id);
      await p.evaluate(() => {
        tick(6100);
        tap(0, 6320, 6380, false);
        tick(8300);
      });
      assert.match(
        await p.locator(".reaction-times").textContent(),
        /220 ms.*—/,
      );
      await begin(id);
      await p.evaluate(() => {
        tick(6100);
        tap(0, 6095, 6130, false);
      });
      assert.match(await p.locator(".reaction-times").textContent(), /抢跑/);
    }
    await begin("clock", "solo");
    await p.evaluate(() => tick(5800));
    assert.equal(await p.locator(".p0 b").textContent(), "GO");
    await p.evaluate(() => tick(9750));
    assert.equal(await p.locator(".p1 b").textContent(), "GO");
    await p.evaluate(() => tap(0, 9800, 9900, true));
    assert.match(await p.locator(".room small").textContent(), /0 ms : 62 ms/);
    // Two actual browser rounds without the stalled-frame harness.
    await p.goto(base + "/play/flash/#v1/duel/2/513");
    await p.click("#join");
    for (let i = 0; i < 2; i++) {
      await p.click("#start");
      await p.waitForFunction(
        () => document.querySelector(".p0 b")?.textContent === "GO",
        null,
        { timeout: 8000 },
      );
      await p.waitForTimeout(160);
      await p.keyboard.press("a");
      await p.waitForTimeout(90);
      await p.keyboard.press("l");
      const times = (
        await p.locator(".reaction-times b").allTextContents()
      ).map((t) => Number(t.match(/(\d+) ms/)[1]));
      assert.ok(times[0] >= 140 && times[1] > times[0]);
      assert.equal(
        await p.locator("#reaction-gap").innerText(),
        "Gap: " + (times[1] - times[0]) + " ms",
      );
      if (!i) await p.click("#next");
      console.log("Live keyboard round", i + 1, times);
    }
    await p.waitForSelector("#challenge-code");
    const [card] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#poster"),
    ]);
    assert.equal(card.suggestedFilename(), "party-arena.png");
    if (process.env.TIMING_CARD) await card.saveAs(process.env.TIMING_CARD);
    if (process.env.VERIFY_QR) {
      const png = require("pngjs").PNG.sync.read(
        await require("node:fs/promises").readFile(await card.path()),
      );
      assert.equal(
        require("jsqr")(png.data, png.width, png.height)?.data,
        base + "/play/flash/#v1/duel/2/513",
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "Delayed GO/STOP, queued keys, dual touch, early press, timeout, CPU and blind timer passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
