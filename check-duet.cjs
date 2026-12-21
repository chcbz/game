const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    const { chart: original } = await import("./public/duet-rules.js");
    for (const [width, height, zh, custom] of [
      [320, 568, true],
      [375, 760, false],
      [1280, 820, false],
      [360, 740, true, true],
      [390, 760, false, true],
    ]) {
      const mobile = width < 500;
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
      });
      p.setDefaultTimeout(5500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().includes("/_counts/")) errors.push("unexpected count");
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (data) => (window.sent = data),
        }),
      );
      const root = base + (zh ? "/zh/" : "/");
      const url = root + "2-player-rhythm-game/";
      const chart = [...original];
      if (custom) chart[1] = "B";
      const suffix = custom ? "/" + chart.join("").toLowerCase() : "";
      const link = (tempo, score = "") => "#duet/" + tempo + suffix + score;
      await p.goto(url + link(100, "/12"));
      const shot = async (state) => {
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "duet" + width + state + ".png",
          });
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
      };
      await p.waitForSelector("#start-duet:enabled");
      await shot("ready");
      const start = await p.locator("#start-duet").boundingBox();
      assert.ok(start.y + start.height <= height);
      assert.match(await p.innerText("#target"), /12\/16/);
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith(link(100, "/12")),
      );
      if (custom) {
        await p.click("#edit-pattern");
        await shot("compose");
        assert.equal(await p.locator("#pattern [data-note=B]").count(), 7);
        await p.click("#send-pattern");
        assert.equal(await p.evaluate(() => window.sent.url), url + link(100));
        await p.click("#standard");
        assert.equal(p.url(), url + "#duet/100");
        await p.click("#edit-pattern");
        await p.locator("#pattern button").nth(1).click();
        await p.click("#apply-pattern");
        assert.equal(p.url(), url + link(100));
        assert.equal(await p.isVisible("#target"), false);
      }
      await p.click("#keys");
      await p.click('[data-pair="FJ"]');
      await p.click("#apply-keys");
      assert.match(await p.innerText(".lane:first-child"), /F/);
      await p.click("#sound");
      await p.click("#start-duet");
      await p.keyboard.press("Escape");
      assert.equal(await p.isVisible("#report"), false);
      await p.click("#sound");
      await p.evaluate(() => {
        let now = 0;
        performance.now = () => now;
        window.requestAnimationFrame = (cb) => {
          window.frame = cb;
          return 1;
        };
        window.move = (t) => {
          now = t;
          window.frame();
        };
      });
      await p.click("#start-duet");
      await p.evaluate(() => window.move(2400));
      await shot("playing");
      const line = await p.locator(".track").first().boundingBox();
      const note = await p.locator(".track i").first().boundingBox();
      assert.ok(
        Math.abs(note.y + note.height / 2 - (line.y + line.height)) < 1,
      );
      for (const [i, kind] of chart.entries()) {
        await p.evaluate(
          ({ kind, i, mobile }) => {
            const now = 2400 + i * 600;
            window.move(now);
            for (const side of [0, 1]) {
              if (kind === (side ? "L" : "R")) continue;
              const event = mobile
                ? new PointerEvent("pointerdown", {
                    pointerType: "touch",
                    pointerId: side + 1,
                  })
                : new KeyboardEvent("keydown", {
                    code: side ? "KeyJ" : "KeyF",
                  });
              Object.defineProperty(event, "timeStamp", {
                value: now + side * 80,
              });
              (mobile
                ? document.querySelectorAll(".lane")[side]
                : window
              ).dispatchEvent(event);
            }
          },
          { kind, i, mobile },
        );
      }
      await p.evaluate(() => window.move(11700));
      assert.match(await p.innerText("#result"), /16\/16/);
      assert.match(await p.innerText("#stats"), custom ? /7\/7/ : /6\/6/);
      assert.equal(await p.locator("#beats tr").count(), 16);
      await shot("win");
      assert.match(await p.innerText("#best"), /16\/16/);
      await p.click("#share-duet");
      assert.equal(
        await p.evaluate(() => window.sent.url),
        url + link(100, "/16"),
      );
      assert.ok((await p.inputValue("#score-code")).includes(link(100, "/16")));
      if (process.env.VERIFY_QR) {
        const png = require("pngjs").PNG.sync.read(
          Buffer.from(
            await p
              .locator("#challenge-code")
              .evaluate((c) => c.toDataURL().split(",")[1]),
            "base64",
          ),
        );
        assert.equal(
          require("jsqr")(png.data, png.width, png.height).data,
          url + link(100, "/16"),
        );
      }
      assert.match(await p.innerText("#next-duet"), /120 BPM/);
      await p.click("#next-duet");
      assert.equal(p.url(), url + link(120));
      assert.equal(await p.isVisible("#next-duet"), false);
      await p.evaluate(() => {
        window.move(13700);
        const tap = new KeyboardEvent("keydown", { code: "KeyF" });
        Object.defineProperty(tap, "timeStamp", { value: 13700 });
        window.dispatchEvent(tap);
        window.move(21600);
      });
      assert.match(await p.innerText("#next-duet"), /100 BPM/);
      await p.click("#next-duet");
      assert.equal(p.url(), url + link(100));
      await p.click("#stop-duet");
      await p.click("[data-bpm='120']");
      assert.equal(await p.isVisible("#target"), false);
      assert.equal(await p.innerText("#best"), "");
      assert.equal(await p.isVisible("#report"), false);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      await p.click("#start-duet");
      await p.waitForSelector(".track i:not([hidden])");
      await p.click("#stop-duet");
      if (custom) {
        assert.equal(await p.locator("#pattern [data-note=B]").count(), 7);
        await p.click("[data-bpm='100']");
        assert.match(await p.innerText("#best"), /16\/16/);
        await p.click("#standard");
        assert.equal(await p.innerText("#best"), "");
      }
      assert.deepEqual(errors, []);
      console.log(
        width,
        url,
        "co-op sync, exact line, sound, key remap, 16 hits, score QR and offline restart passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
