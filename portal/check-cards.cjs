const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const tmp = fs.mkdtempSync(
  require("node:path").join(require("node:os").tmpdir(), "hugh-cards-"),
);
const zip = "portal-out/hugh-game-cards.zip";
(async () => {
  const { games } = await import("../public/catalog.js");
  const ids =
    "flash tug stop bank beat echo odd reverse match clock dash guard".split(
      " ",
    );
  assert.deepEqual(
    games.map((g) => g[0]),
    ids,
  );
  const names = [
    "START.txt",
    "game-cards-en.pdf",
    "game-cards-zh.pdf",
    "hugh-cards.html",
  ];
  assert.deepEqual(
    execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" })
      .trim()
      .split("\n"),
    names,
  );
  execFileSync("unzip", ["-q", zip, "-d", tmp]);
  for (const lang of ["en", "zh"]) {
    const pdf = "game-cards-" + lang + ".pdf";
    assert.deepEqual(
      fs.readFileSync(tmp + "/" + pdf),
      fs.readFileSync("public/print/" + pdf),
    );
  }
  const b = await chromium.launch();
  try {
    const errors = [];
    for (const zh of [true, false]) {
      const p = await b.newPage({
        offline: true,
        locale: zh ? "zh-CN" : "en-US",
        viewport: zh
          ? { width: 320, height: 640 }
          : { width: 1200, height: 768 },
      });
      p.setDefaultTimeout(5500);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      p.on("request", (r) => {
        if (!/^(file|data):/.test(r.url())) errors.push(r.url());
      });
      await p.goto(pathToFileURL(tmp + "/hugh-cards.html").href);
      const list = p.locator("#host-list button");
      await list.first().waitFor();
      assert.equal(await list.count(), 12);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "host-" + zh + ".png",
        });
      for (const [i, g] of games.entries()) {
        assert.ok(
          (await list.nth(i).innerText()).includes(
            String(i + 1).padStart(2, "0"),
          ),
        );
        await list.nth(i).click();
        assert.ok((await p.innerText(".room h2")).includes(g[zh ? 3 : 2]));
        await p.click("#start");
        assert.equal(await p.getAttribute("#panel", "data-rule"), g[0]);
        if (i === 0 && process.env.VERIFY_QR) {
          for (let round = 0; round < 2; round++) {
            if (round) {
              await p.click("#next");
              await p.click("#start");
            }
            await p.waitForFunction(
              () => document.querySelector(".p0 b")?.textContent === "GO",
              null,
              { timeout: 9000 },
            );
            await p.keyboard.press("a");
            await p.waitForTimeout(150);
            await p.keyboard.press("l");
            await p.waitForSelector("#reaction-gap");
          }
          const src = await p
            .locator("#challenge-code")
            .evaluate((c) => c.toDataURL().split(",")[1]);
          const image = require("pngjs").PNG.sync.read(
            Buffer.from(src, "base64"),
          );
          const link = new URL(
            require("jsqr")(image.data, image.width, image.height).data,
          );
          assert.equal(link.origin, "https://game.chcbz.net");
          assert.equal(link.pathname, zh ? "/zh/play/flash/" : "/play/flash/");
          assert.match(link.hash, /^#v1\/duel\/2\/\d+$/);
        } else await p.click("#panel .exit"); // pause first, then close
        await p.click("#panel .exit");
        assert.ok(await list.nth(i).isDisabled());
      }
      assert.ok(await p.isDisabled("#pick-random"));
      await p.click("#take-back");
      await p.selectOption("#host-mode", "solo");
      await p.click("#pick-random");
      assert.ok(
        (await p.innerText(".room h2")).includes(games[11][zh ? 3 : 2]),
      );
      assert.match(await p.innerText(".room"), /CPU|电脑/);
      await p.click("#panel .exit");
      await p.click("#new-deck");
      for (let i = 0; i < 4; i++) {
        await p.click("#pick-random");
        await p.click("#panel .exit");
        assert.equal(
          await p.locator("#host-list button:disabled").count(),
          i + 1,
        );
      }
      p.once("dialog", (d) => d.dismiss());
      await p.click("#new-deck");
      assert.equal(await p.locator("#host-list button:disabled").count(), 4);
      p.once("dialog", (d) => d.accept());
      await p.click("#new-deck");
      assert.ok(await p.isDisabled("#take-back"));
      await p.click("#language");
      await p.waitForSelector(
        "html[lang=" + (zh ? "en" : "zh-CN") + "] #host-list",
      );
      assert.deepEqual(errors, []);
      console.log(
        zh ? "zh" : "en",
        "zip PDFs identical, 12 numbered games launched offline, last draw, CPU, undo, random, reset and language passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
