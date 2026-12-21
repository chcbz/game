const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const [route, cue, ext] of [
      ["/zh/play/flash/", "GO", "mp4"],
      ["/play/reverse/", "STOP", "webm"],
    ]) {
      const url = base + route + "#v1/duel/2/513";
      const p = await browser.newPage({
        viewport: { width: 375, height: 760 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      if (ext === "webm")
        await p.addInitScript(() => {
          const supported = MediaRecorder.isTypeSupported.bind(MediaRecorder);
          MediaRecorder.isTypeSupported = (t) =>
            !t.includes("mp4") && supported(t);
        });
      await p.goto(url);
      await p.click("#join");
      for (let i = 0; i < 2; i++) {
        await p.click("#start");
        await p.waitForFunction(
          (cue) => document.querySelector(".p0 b")?.textContent === cue,
          cue,
          { timeout: 8000 },
        );
        await p.waitForTimeout(185);
        await p.keyboard.press("l");
        await p.waitForTimeout(105);
        await p.keyboard.press("a");
        await p.waitForSelector("#reaction-gap");
        if (!i) await p.click("#next");
      }
      const gap = await p.innerText("#reaction-gap");
      const times = await p.innerText(".reaction-times");
      if (ext === "mp4") {
        await p.click("#clip", { timeout: 4000 });
        await p.evaluate(() => {
          Object.defineProperty(document, "hidden", {
            value: true,
            configurable: true,
          });
          document.dispatchEvent(new Event("visibilitychange"));
          delete document.hidden;
        });
        await p.waitForFunction(
          () => document.querySelector("#clip").textContent.includes("重试"),
          null,
          { timeout: 2000 },
        );
        await p.context().setOffline(true);
      }
      await p.click("#clip", { timeout: 4000 });
      await p.waitForFunction(
        () => !document.querySelector("#clip").disabled,
        null,
        { timeout: 14000 },
      );
      assert.ok((await p.innerText("#clip")).endsWith(ext.toUpperCase()));
      const [download] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#clip"),
      ]);
      assert.equal(
        download.suggestedFilename(),
        "hugh-games-" + cue.toLowerCase() + "." + ext,
      );
      if (process.env.CLIP_DIR)
        await download.saveAs(
          process.env.CLIP_DIR + "/" + download.suggestedFilename(),
        );
      const file = await readFile(await download.path());
      const view = await browser.newPage({
        viewport: { width: 720, height: 1280 },
      });
      const [width, height, duration] = await view.evaluate(
        async ({ data, ext }) => {
          const v = document.createElement("video");
          document.body.style.margin = "0";
          document.body.append(v);
          v.muted = true;
          v.src = URL.createObjectURL(
            new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
              type: "video/" + ext,
            }),
          );
          await v.play();
          await new Promise((resolve, reject) => {
            v.onended = resolve;
            v.onerror = reject;
            setTimeout(() => reject(Error("video timeout")), 11000);
          });
          return [v.videoWidth, v.videoHeight, v.duration];
        },
        { data: file.toString("base64"), ext },
      );
      assert.deepEqual([width, height], [720, 1280]);
      assert.ok(duration > 5.5 && duration < 7, duration);
      const shot = await view.screenshot(
        process.env.CLIP_DIR
          ? { path: process.env.CLIP_DIR + "/" + cue + ".png" }
          : {},
      );
      if (process.env.VERIFY_QR) {
        const png = require("pngjs").PNG.sync.read(shot);
        assert.equal(
          require("jsqr")(png.data, png.width, png.height)?.data,
          url,
        );
      }
      assert.deepEqual(errors, []);
      console.log(route, ext, duration, file.length, times, gap, "passed");
      await view.close();
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
