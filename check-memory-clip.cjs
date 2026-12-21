const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const lang = zh ? "zh" : "en",
        ext = zh ? "mp4" : "webm",
        root = base + (zh ? "/zh/" : "/") + "visual-memory-test/";
      const p = await b.newPage({
        viewport: { width: zh ? 320 : 1280, height: zh ? 640 : 820 },
        isMobile: zh,
        hasTouch: zh,
      });
      p.setDefaultTimeout(7000);
      const errors = [],
        videos = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().endsWith(".mp4")) videos.push(r.url());
      });
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (text) => (window.clipText = text) },
        }),
      );
      if (!zh)
        await p.addInitScript(() => {
          const supported = MediaRecorder.isTypeSupported.bind(MediaRecorder);
          MediaRecorder.isTypeSupported = (t) =>
            !t.includes("mp4") && supported(t);
        });
      await p.goto(root + "#video");
      await p.waitForSelector("#make-memory-clip");
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      assert.deepEqual(videos, []);
      assert.ok((await p.getAttribute("#language", "href")).endsWith("#video"));
      const sample = await p.locator("#memory-video").evaluate(async (v) => {
        await v.play();
        v.currentTime = 11;
        await new Promise((ok) =>
          v.addEventListener("seeked", ok, { once: true }),
        );
        const canvas = document.createElement("canvas");
        canvas.width = 360;
        canvas.height = 640;
        canvas.getContext("2d").drawImage(v, 0, 0, 360, 640);
        return [
          v.videoWidth,
          v.videoHeight,
          v.duration,
          canvas.toDataURL().split(",")[1],
        ];
      });
      assert.deepEqual(sample.slice(0, 3), [720, 1280, 13]);
      if (process.env.VERIFY_QR) {
        const png = require("pngjs").PNG.sync.read(
          Buffer.from(sample[3], "base64"),
        );
        assert.equal(
          require("jsqr")(png.data, png.width, png.height)?.data,
          "https://game.chcbz.net/" +
            (zh ? "zh/" : "") +
            "visual-memory-test/#card/914",
        );
      }
      await p.click("#video-answer");
      await p.waitForURL(root + "#card/914");
      await p.waitForSelector("#grid button:enabled");
      assert.equal(await p.isVisible("#video"), false);
      assert.equal(await p.locator("#grid svg").count(), 0);
      assert.ok(await p.locator("#memory-video").evaluate((v) => v.paused));
      for (const i of [0, 7]) await p.locator("#grid button").nth(i).click();
      await p.click("#go");
      assert.equal(await p.locator("#grid .hit").count(), 2);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.goto(root + "#pic/628/9");
      await p.reload();
      const clip = p.locator("#make-memory-clip");
      await clip.click();
      await p.click("#fresh");
      await p.waitForSelector("#make-memory-clip:enabled");
      await p.goto(root + "#pic/628/9");
      await p.waitForSelector("#print-set:has-text('628')");
      assert.ok(
        await p.evaluate(async () => {
          const { scene } = await import("/memory-clip.js");
          const { boards } = await import("/picture-rules.js");
          return [0, 914, 628, 4294967295].every(
            (n) =>
              !boards(n)[0].asks.includes(
                scene(n, false, location.origin + "/").icon,
              ),
          );
        }),
      );
      await clip.click();
      await p.waitForSelector("#make-memory-clip:enabled", { timeout: 21000 });
      assert.ok(
        (await clip.innerText()).endsWith(ext.toUpperCase()),
        await clip.innerText(),
      );
      await p.click("#clip-caption");
      assert.ok(
        (await p.evaluate(() => window.clipText)).endsWith(
          "#628\n" + root + "#card/628",
        ),
      );
      const [d] = await Promise.all([p.waitForEvent("download"), clip.click()]);
      assert.equal(
        d.suggestedFilename(),
        "hugh-memory-" + lang + "-628." + ext,
      );
      if (process.env.CLIP_DIR)
        await d.saveAs(process.env.CLIP_DIR + "/" + d.suggestedFilename());
      if (process.env.FFMPEG && process.env.VERIFY_QR) {
        const frame = require("node:child_process").execFileSync(
          process.env.FFMPEG,
          [
            "-loglevel",
            "error",
            "-xerror",
            "-i",
            await d.path(),
            "-ss",
            "11",
            "-frames:v",
            "1",
            "-vf",
            "scale=360:640",
            "-f",
            "image2pipe",
            "-vcodec",
            "png",
            "pipe:1",
          ],
        );
        const png = require("pngjs").PNG.sync.read(frame);
        assert.equal(
          require("jsqr")(png.data, png.width, png.height)?.data,
          root + "#card/628",
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        lang,
        "sample, bonus answer, offline recording, set change, " +
          ext +
          " passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
