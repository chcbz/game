const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 320, height: 680 },
      timezoneId: "Asia/Shanghai",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.clock.install({ time: new Date("2028-03-01T23:30:00Z") });
    await p.goto(base + "/zh/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.click("[data-mode=daily]");
    const first = await p.locator(".room h2").innerText();
    await p.click(".exit");
    await p.click("#find");
    await p.fill("#query", "daily");
    await p.press("#query", "Enter");
    const path = "/zh/daily-challenge/";
    await p.waitForURL(base + path);
    await p.waitForSelector("#week button");
    assert.equal(await p.locator("#week button").count(), 7);
    assert.ok(
      first.includes(await p.locator("#week span").first().innerText()),
    );
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (process.env.WEEK_PREVIEW)
      await p.screenshot({ path: process.env.WEEK_PREVIEW });
    await p.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        value: async (x) => (window.shared = x),
      }),
    );
    await p.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (url) => (window.copied = url) },
      }),
    );
    await p.click("#copy-rss");
    assert.equal(
      await p.evaluate(() => window.copied),
      "https://game.chcbz.net" + path + "daily.rss",
    );
    assert.equal(await p.locator("#warmup li").count(), 3);
    assert.equal(
      await p.locator("#warmup a").first().textContent(),
      await p.locator("#week span").first().textContent(),
    );
    await p.click("#invite-today");
    assert.equal(
      await p.evaluate(() => window.shared.url),
      "https://game.chcbz.net" + path + "#v1/daily/2/20280301",
    );
    const read = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("chcbz-party-v1")));
    const match = async () => {
      for (let i = 0; i < 12; i++) {
        await p.click("#start");
        await p.clock.fastForward(2200);
        await p.keyboard.press("a");
        await p.clock.fastForward(8400);
        if (await p.locator("#poster").count()) return;
        await p.click("#next");
      }
      throw Error("Unfinished match");
    };
    assert.equal(await p.isVisible("#send-best"), false);
    await p.click('[data-date="2028-02-29"]');
    assert.match(await p.locator(".room small").innerText(), /20280229.*练习/);
    await match();
    assert.deepEqual((await read()).days, []);
    assert.ok(await p.isVisible("#return-today"));
    await p.click("#next");
    assert.match(await p.locator(".room small").innerText(), /20280229/);
    await p.click(".exit");
    await p.click("[data-mode=daily]");
    assert.equal(await p.locator(".room h2").innerText(), first);
    await match();
    assert.deepEqual((await read()).days, ["2028-03-01"]);
    const score = (await read()).dailyScores["2028-03-01"];
    await p.waitForSelector("#panel #challenge-code");
    await p.click("#share");
    const shared = await p.evaluate(() => window.shared);
    assert.equal(
      shared.url,
      "https://game.chcbz.net" + path + "#v1/daily/2/20280301",
    );
    assert.ok(shared.text.includes(score.join(":")));
    assert.match(await p.innerText(".room"), /连续挑战：1 天/);
    const checkbox = p.locator("#daily-include input");
    assert.equal(await checkbox.isChecked(), false);
    const scored = shared.url + "/" + score.join("-");
    const checkQR = async (url) => {
      if (!process.env.VERIFY_QR) return;
      const bytes = await p
        .locator("#challenge-code")
        .evaluate((c) => c.toDataURL().split(",")[1]);
      const png = require("pngjs").PNG.sync.read(Buffer.from(bytes, "base64"));
      assert.equal(require("jsqr")(png.data, png.width, png.height).data, url);
    };
    await checkQR(shared.url);
    await checkbox.check();
    await checkQR(scored);
    await p.click("#share");
    assert.equal(await p.evaluate(() => window.shared.url), scored);
    await checkbox.uncheck();
    await checkQR(shared.url);
    await p.click(".exit");
    await p.evaluate(() => (window.shared = null));
    await p.click("#send-best");
    assert.equal(await p.evaluate(() => window.shared.url), scored);
    assert.match(await p.locator("#daily-progress").innerText(), /1 天/);
    assert.equal(
      await p.locator("#week b").first().innerText(),
      score.join(" : "),
    );
    await p.clock.fastForward(31 * 60000);
    await p.waitForSelector('[data-date="2028-03-02"]');
    assert.equal(
      await p.locator("#week b").nth(1).innerText(),
      score.join(" : "),
    );
    assert.equal(
      await p.locator("#warmup a").first().textContent(),
      await p.locator("#week span").first().textContent(),
    );
    assert.equal(await p.isVisible("#send-best"), false);
    await ctx.setOffline(true);
    await p.goto(base + "/daily-challenge/#v1/daily/2/20280301");
    assert.match(await p.innerText(".room"), /Practice only/);
    await p.click("#join");
    assert.match(
      await p.locator(".room small").innerText(),
      /20280301.*Practice/,
    );
    await p.click(".exit");
    await p.waitForSelector("#week button");
    assert.equal(
      await p.locator("#week b").nth(1).innerText(),
      score.join(" : "),
    );
    await p.goto(base + "/zh/");
    const fragment = new URL(scored).hash;
    await p.goto(base + path + fragment);
    await p.waitForSelector("#daily-target");
    assert.ok((await p.innerText("#daily-target")).includes(score.join(":")));
    assert.equal(
      await p.locator("#language").getAttribute("href"),
      base + "/daily-challenge/" + fragment,
    );
    await p.click(".exit");
    await p.click("#language");
    await p.waitForSelector("#daily-target");
    assert.match(await p.innerText(".room"), /Practice only/);
    await p.click("#join");
    assert.ok((await p.innerText(".room")).includes(score.join(":")));
    await match();
    const text = await p.innerText("#daily-comparison");
    assert.ok(text.includes("Friend vs CPU · " + score.join(":")), text);
    assert.ok(text.includes("You vs CPU"), text);
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector("#panel").scrollWidth <=
          document.querySelector("#panel").clientWidth,
      ),
    );
    await p.click("#next");
    assert.ok((await p.innerText(".room")).includes(score.join(":")));
    assert.deepEqual((await read()).days, ["2028-03-01"]);
    await p.goto(base + "/");
    await p.goto(base + path + "#v1/daily/2/20280301/2-2");
    assert.equal(await p.isVisible("#join"), false);
    await p.goto(base + path + "#v1/daily/2/20280301/2-1");
    await p.click("#join");
    await match();
    await p.click("#return-today");
    assert.match(await p.innerText(".room small"), /20280302/);
    assert.ok(!(await p.innerText(".room")).includes("好友对电脑"));
    assert.deepEqual(errors, []);
    console.log(
      "Daily calendar: same opening, leap-day replay, no backfill, scoring, QR opt-in, best score, friend comparison, UTC rollover, 320px and offline handoff passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
