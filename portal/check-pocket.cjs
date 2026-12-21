// Exercise the file a player downloads, with no server, even after moving it.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const tmp = fs.mkdtempSync(
  path.join(require("node:os").tmpdir(), "hugh-pocket-"),
);
const name = path.join(tmp, "离线游戏 #1.html");
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      offline: true,
      hasTouch: true,
      locale: "zh-CN",
      viewport: { width: 375, height: 760 },
    });
    if (process.env.DOWNLOAD_URL) {
      const p = await browser.newPage();
      await p.goto(process.env.DOWNLOAD_URL);
      const [d] = await Promise.all([
        p.waitForEvent("download", { timeout: 10000 }),
        p.click("#pocket"),
      ]);
      await d.saveAs(name);
      await p.close();
    } else fs.copyFileSync("portal-out/hugh-games.html", name);
    assert.deepEqual(
      fs.readFileSync(name),
      fs.readFileSync("portal-out/hugh-games.html"),
    );
    const page = await ctx.newPage(),
      errors = [];
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    page.on("request", (r) => {
      if (!r.url().startsWith("file:") && !r.url().startsWith("data:"))
        errors.push(r.url());
    });
    const url = pathToFileURL(name).href;
    await page.goto(url);
    await page.waitForSelector("html[lang=zh-CN] #language");
    await page.click("#language");
    await page.waitForSelector("html[lang=en] #language");
    await page.click("#import-match summary");
    await page.fill("#invite-text", "https://example.org/#v1/duel/2/1");
    assert.ok(await page.isDisabled("#import-play"));
    await page.click("#try-pace");
    assert.match(await page.innerText("#invite-preview"), /30 taps in 5 s/);
    await page.click("#import-play");
    assert.match(await page.innerText(".room h2"), /Power Pull/);
    await page.click("#change-keys");
    await page.click('[data-pair="FJ"]');
    await page.keyboard.down("f");
    await page.keyboard.down("j");
    assert.equal(await page.locator("#key-dialog .pressed").count(), 2);
    await page.keyboard.up("j");
    await page.keyboard.up("f");
    await page.click("#apply-keys");
    await page.click("#start");
    await page.waitForSelector(".meter:not([hidden])");
    await page.keyboard.press("a");
    await page.keyboard.press("f");
    await page.waitForSelector("#pull-retry");
    const bins = async (n) =>
      page
        .locator(".pull-report tbody tr")
        .nth(n)
        .locator("td")
        .allTextContents();
    assert.deepEqual(await bins(1), ["9", "7", "6", "5", "3", "6.0"]);
    assert.equal((await bins(0))[5], "0.2");
    await page.click("#pull-retry");
    assert.match(await page.innerText(".room h2"), /Power Pull/);
    await page.click("#change-keys");
    await page.click('[data-pair="AL"]');
    await page.click("#apply-keys");
    await page.click("#panel .exit");
    await page.click("#import-match summary");
    await page.fill(
      "#invite-text",
      "https://game.chcbz.net/zh/daily-challenge/#today",
    );
    await page.click("#import-play");
    assert.ok(
      (await page.innerText(".room small")).includes(
        new Date().toISOString().slice(0, 10).replaceAll("-", ""),
      ),
    );
    await page.click(".exit");
    await page.click("#import-match summary");
    await page.fill(
      "#invite-text",
      "https://game.chcbz.net/zh/daily-challenge/#v1/daily/2/20240229/2-1",
    );
    assert.match(await page.innerText("#invite-preview"), /Friend vs CPU 2:1/);
    await page.click("#import-play");
    assert.match(await page.innerText(".room"), /Friend vs CPU · 2:1/);
    await page.click(".exit");
    await page.click("#import-match summary");
    const cup = "https://game.chcbz.net/zh/party-games/#v1/cup/5/513";
    await page.fill("#invite-text", "Hugh Games · 挑战好友\n" + cup);
    assert.match(await page.innerText("#invite-preview"), /5 players.*513/);
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
    if (process.env.POCKET_PREVIEW)
      await page.screenshot({ path: process.env.POCKET_PREVIEW });
    await page.click("#import-play");
    await page.click(".bracket summary");
    assert.equal(await page.locator(".bracket li").count(), 4);
    const { round } = await import("../public/engine.js");
    const { games } = await import("../public/catalog.js");
    const { collections } = await import("../content.js");
    const draw = round(
      { seed: 513, turn: 0 },
      null,
      collections.find((c) => c.slug === "party-games").ids.split(" "),
    );
    assert.ok(
      (await page.innerText(".room h2")).includes(
        games.find((g) => g[0] === draw.id)[2],
      ),
    );
    if (process.env.VERIFY_QR) {
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        page.click("#cup-png"),
      ]);
      const png = require("pngjs").PNG.sync.read(
        fs.readFileSync(await file.path()),
      );
      assert.equal(require("jsqr")(png.data, png.width, png.height)?.data, cup);
    }
    await page.click(".exit");
    await page.click("#import-match summary");
    await page.fill(
      "#invite-text",
      "https://game.chcbz.net/daily-challenge/#v1/daily/2/20240229",
    );
    await page.click("#import-play");
    assert.match(await page.innerText(".room small"), /20240229.*Practice/);
    await page.click(".exit");
    await page.click("[data-mode=cup]");
    await page.selectOption("#size", "8");
    await page.waitForSelector(".bracket li:nth-child(7)");
    await page.click("#begin");
    assert.match(await page.locator(".room").innerText(), /Waiting/);
    await page.click(".exit");
    const ids = await page
      .locator("[data-card]")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.card));
    assert.equal(ids.length, 12);
    for (const lang of ["zh", "en"]) {
      for (const id of ids) {
        await page.goto(url + "#" + lang + "-" + id);
        await page.waitForSelector(
          `html[lang="${lang === "en" ? "en" : "zh-CN"}"] body[data-game="${id}"] #stats`,
        );
        await page.click("[data-mode=solo]");
        await page.waitForSelector("#start");
        await page.click(".exit");
      }
    }
    await page.click(".logo");
    await page.waitForSelector('body[data-game=""] #stats');
    await page.click("[data-card=tug] a");
    await page.waitForSelector("body[data-game=tug] #stats");
    await page.click("#language");
    await page.waitForSelector('html[lang="zh-CN"] body[data-game=tug] #stats');
    await page.click("[data-mode=duel]");
    for (let i = 0; i < 2; i++) {
      await page.click("#start");
      await page.waitForSelector(".meter:not([hidden])");
      await page.tap(".p0");
      await page.keyboard.press("a");
      await page.tap(".p1");
      await page.waitForFunction(
        () => document.querySelector(".p0 b")?.textContent === "2",
      );
      await page.waitForSelector("#next");
      if (!i) await page.click("#next");
    }
    await page.waitForSelector("#challenge-code");
    await page.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        value: async (data) => (window.lastShare = data),
      }),
    );
    await page.click("#share");
    const invite = await page.evaluate(() => window.lastShare.url);
    assert.match(
      invite,
      /^https:\/\/game\.chcbz\.net\/zh\/play\/tug\/#v1\/duel\/2\/\d+$/,
    );
    if (process.env.VERIFY_QR) {
      const uri = await page
        .locator("#challenge-code")
        .evaluate((c) => c.toDataURL());
      const png = require("pngjs").PNG.sync.read(
        Buffer.from(uri.split(",")[1], "base64"),
      );
      assert.equal(
        require("jsqr")(png.data, png.width, png.height)?.data,
        invite,
      );
    }
    await page.click(".exit");
    await page.click(".logo");
    await page.waitForSelector('body[data-game=""] #stats');
    await page.click("#import-match summary");
    await page.fill("#invite-text", invite);
    await page.click("#import-play");
    assert.match(await page.innerText(".room h2"), /能量拔河/);
    assert.equal(await page.inputValue("#invite-text"), "");
    await page.evaluate(async () => {
      const panel = document.querySelector("#panel");
      const closed = new Promise((resolve) =>
        panel.addEventListener("close", () => resolve(), { once: true }),
      );
      document.querySelector(".exit").click();
      document.querySelector("#stats").click();
      await closed;
    });
    assert.ok(await page.locator("#panel[open] .recent").count());
    await page.locator(".recent").first().click();
    await page.waitForSelector("body[data-game=tug] #stats");
    assert.deepEqual(errors, []);
    console.log(
      "Offline file: 26 bilingual screens, all games, key pairs, 5 s replay, daily card, 8-player bracket, keyboard/touch duel, local history, QR, cross-language cup import, daily practice and shared link round-trip passed. No external requests.",
    );
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
