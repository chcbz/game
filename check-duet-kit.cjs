const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { pathToFileURL } = require("node:url");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 375, height: 760 },
    });
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(
      base + "/zh/2-player-rhythm-game/#duet/120/llrbrrlbllrbrrlb/14",
    );
    await p.waitForSelector("#start-duet:enabled");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.reload();
    await p.click("#edit-pattern");
    await p.click("#pattern button:first-child");
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#save-duet"),
    ]);
    assert.equal(download.suggestedFilename(), "hugh-duet-120bpm.html");
    const path = (await download.path()) + ".html";
    await download.saveAs(path);
    const chart = "rlrbrrlbllrbrrlb";
    const hash = "#duet/120/" + chart;
    const template = readFileSync("public/duet-kit.txt", "utf8");
    assert.equal(
      readFileSync(path, "utf8"),
      template.replace(
        'data-start="auto"',
        'data-start="zh/duet/120/' + chart + '"',
      ),
    );
    p.on("request", (r) => {
      if (!r.url().startsWith("file:")) errors.push(r.url());
    });
    const site = "https://game.chcbz.net/";
    await p.goto(pathToFileURL(path).href);
    await p.waitForSelector("#start-duet:enabled");
    assert.equal(await p.getAttribute("html", "lang"), "zh-CN");
    assert.equal(await p.isVisible("#target"), false);
    assert.equal(
      await p.getAttribute("#online", "href"),
      site + "zh/2-player-rhythm-game/" + hash,
    );
    await p.click("#language");
    await p.waitForSelector("html[lang=en] #start-duet:enabled");
    assert.equal(
      await p.getAttribute("#online", "href"),
      site + "2-player-rhythm-game/" + hash,
    );
    await p.click("#bars button:nth-child(3)");
    await p.click("#loop");
    assert.match(await p.innerText("#guide"), /Bar 3/);
    await p.keyboard.press("Escape");
    await p.click("[data-bpm='80']");
    await p.click("[data-bpm='120']");
    await p.evaluate((chart) => {
      let now = 0;
      performance.now = () => now;
      window.requestAnimationFrame = (cb) => {
        window.tick = cb;
        return 1;
      };
      document.querySelector("#start-duet").click();
      for (const [i, n] of [...chart].entries()) {
        now = 2000 + i * 500;
        window.tick();
        for (const code of n === "b"
          ? ["KeyA", "KeyL"]
          : [n === "l" ? "KeyA" : "KeyL"]) {
          const e = new KeyboardEvent("keydown", { code });
          Object.defineProperty(e, "timeStamp", { value: now });
          window.dispatchEvent(e);
        }
      }
      now = 10000;
      window.tick();
    }, chart);
    assert.match(await p.innerText("#result"), /16\/16/);
    await p.waitForSelector("#challenge-code");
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
      site + "2-player-rhythm-game/" + hash + "/16",
    );
    if (process.env.KIT_FILE) {
      await p.goto(pathToFileURL(process.env.KIT_FILE).href);
      await p.waitForSelector("#start-duet:enabled");
      assert.equal(
        await p.getAttribute("#online", "href"),
        site + "2-player-rhythm-game/#duet/100",
      );
      await p.click("#start-duet");
      await p.click("#stop-duet");
    }
    assert.deepEqual(errors, []);
    console.log(
      "Offline HTML export, language switch, 120 BPM, 16/16, official QR and zero network requests passed",
    );
  } finally {
    await b.close();
  }
})();
