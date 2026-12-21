const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const errors = [];
      const fresh = async () => {
        const p = await b.newPage({
          viewport: zh
            ? { width: 320, height: 640 }
            : { width: 1152, height: 800 },
          isMobile: zh,
          hasTouch: zh,
        });
        p.setDefaultTimeout(6000);
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("request", (r) => {
          if (r.method() !== "GET" || r.url().includes("adbxxx"))
            errors.push(r.url());
        });
        await p.addInitScript(() =>
          Object.defineProperty(navigator, "share", {
            value: async (s) => (window.sent = s),
          }),
        );
        return p;
      };
      const path = (zh ? "/zh/" : "/") + "team-building-games/";
      const url = base + path;
      const publicURL = "https://game.chcbz.net" + path;
      const p = await fresh();
      if (process.env.WRITE_SAMPLE === "1") {
        assert.equal(new URL(base).hostname, "127.0.0.1");
        await p.goto(url + "#table/v1/1/4/adbxxx");
        const data = await p
          .locator("#standings-png")
          .evaluate((c) => c.toDataURL());
        await fs.writeFile(
          "public/rounds/" + (zh ? "zh" : "en") + "-standings.png",
          Buffer.from(data.split(",")[1], "base64"),
        );
      }
      if (process.env.VERIFY_QR) {
        const file = "/rounds/" + (zh ? "zh" : "en") + "-standings.png";
        const image = require("pngjs").PNG.sync.read(
          process.env.WRITE_SAMPLE === "1"
            ? await fs.readFile("public" + file)
            : await (await p.request.get(base + file)).body(),
        );
        assert.equal(
          require("jsqr")(image.data, image.width, image.height)?.data,
          publicURL + "#table/v1/1/4/adbxxx",
        );
      }
      const prefix = "#league/double/8";
      await p.goto(url + "?private=1" + prefix);
      await p.waitForSelector("#fixtures select");
      assert.ok(await p.isDisabled("#league-card"));
      const scores = p.locator("#fixtures select");
      await scores.first().selectOption("0");
      await scores.nth(1).selectOption("-1");
      await scores.last().selectOption("1");
      await p.click("#league-share");
      assert.equal(await p.evaluate(() => window.sent.url), publicURL + prefix);
      await p.click("#league-card");
      await p.waitForSelector("#standings-png");
      assert.ok(await p.isHidden("#adopt-table"));
      const preview = "#standings-preview";
      assert.ok(
        await p
          .locator(preview)
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      await p.click("#send-table");
      const hash = "#table/v1/2/8/ad" + "x".repeat(53) + "b";
      assert.equal(await p.evaluate(() => window.sent.url), publicURL + hash);
      const [download] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#download-table"),
      ]);
      const bytes = await fs.readFile(await download.path());
      assert.equal(bytes.readUInt32BE(16), 1080);
      assert.equal(bytes.readUInt32BE(20), 1350);
      if (process.env.VERIFY_QR) {
        const { PNG } = require("pngjs");
        const image = PNG.sync.read(bytes);
        assert.equal(
          require("jsqr")(image.data, image.width, image.height)?.data,
          publicURL + hash,
        );
        if (process.env.PREVIEW)
          await download.saveAs(process.env.PREVIEW + "table-" + zh + ".png");
      }
      const table = await p.locator("#league-ranks tr").allTextContents();
      const other = await fresh();
      await other.goto(url + prefix);
      await other.waitForSelector("#fixtures select");
      const old = other.locator("#fixtures select");
      await old.first().selectOption("1");
      const before = await other.evaluate(() => JSON.stringify(localStorage));
      await other.evaluate(() =>
        navigator.serviceWorker.ready.then(() => true),
      );
      await other.context().setOffline(true);
      await other.goto(url + hash);
      await other.reload();
      await other.waitForSelector("#adopt-table");
      assert.equal(
        await other.evaluate(() => JSON.stringify(localStorage)),
        before,
      );
      await other.click(preview + " summary");
      assert.deepEqual(
        await other.locator(preview + " tbody tr").allTextContents(),
        table,
      );
      assert.equal(await other.locator(preview + " li").count(), 56);
      assert.ok((await other.getAttribute("#language", "href")).endsWith(hash));
      other.once("dialog", (d) => d.dismiss());
      await other.click("#adopt-table");
      assert.equal(
        await other.evaluate(() => JSON.stringify(localStorage)),
        before,
      );
      other.once("dialog", (d) => d.accept());
      await other.click("#adopt-table");
      assert.equal(other.url(), url + prefix);
      await other.reload();
      await other.waitForSelector("#fixtures select");
      assert.equal(await old.first().inputValue(), "0");
      assert.equal(await old.nth(1).inputValue(), "-1");
      assert.equal(await old.last().inputValue(), "1");
      assert.deepEqual(
        await other.locator("#league-ranks tr").allTextContents(),
        table,
      );
      await other.click("#league-next");
      await other.click(".selected-match button");
      await other.waitForSelector("#start");
      await other.click("#panel .exit");
      await other.goto(url + "#table/v1/1/3/ddd");
      await other.waitForSelector("#adopt-table");
      assert.match(
        await other.getAttribute("#standings-png", "aria-label"),
        /P1 \/ P2 \/ P3/,
      );
      await other.click(preview + " .exit");
      await other.goto(url + "#table/v1/1/3/aaaax");
      await other.waitForSelector("#league-status:not(:empty)");
      assert.match(await other.innerText("#league-status"), /invalid|无效/);
      assert.ok(await other.isHidden(preview));
      assert.deepEqual(errors, []);
      console.log(
        path,
        "56 fixtures, independent schedule, PNG QR, offline preview, cancel/restore, next game, three-way tie and malformed link passed",
      );
      await p.close();
      await other.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
