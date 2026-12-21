const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 760 },
      hasTouch: true,
      isMobile: true,
    });
    const cdp = await p.context().newCDPSession(p);
    p.setDefaultTimeout(6000);
    await p.goto(
      (process.env.BASE || "http://127.0.0.1:18817") +
        "/zh/2-player-rhythm-game/#duet/120",
    );
    await p.tap("#sound");
    await p.tap("#start-duet");
    const points = await p.locator(".lane").evaluateAll((pads) =>
      pads.map((p, id) => {
        const rect = p.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.bottom - 40,
          id: id + 1,
        };
      }),
    );
    await p.waitForFunction(() => {
      const marker = document
        .querySelector(".track")
        .getBoundingClientRect().bottom;
      const note = document
        .querySelectorAll(".track")[0]
        .children[2].getBoundingClientRect();
      return note.height > 0 && marker - note.bottom < 8;
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: points,
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await p.waitForSelector("#report:not([hidden])", { timeout: 9000 });
    const offsets = await p
      .locator("#beats tr")
      .nth(3)
      .locator("td")
      .allTextContents();
    assert.equal(offsets[4], "命中", JSON.stringify(offsets));
    assert.match(await p.innerText("#score"), /^1 \/ 16/);
    assert.match(await p.innerText("#best"), /1\/16/);
    await p.reload();
    await p.waitForSelector("#start-duet:enabled");
    assert.match(await p.innerText("#best"), /1\/16/);
    await p.tap("#start-duet");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.equal(await p.isVisible("#report"), false);
    assert.match(await p.innerText("#guide"), /中断/);
    console.log(
      "Chromium simultaneous two-touch at 120 BPM:",
      offsets,
      "best persisted, focus loss cancels",
    );
  } finally {
    await b.close();
  }
})();
