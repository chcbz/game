const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ["zh", "en"]) {
      const mobile = lang === "zh";
      const p = await browser.newPage({
        viewport: mobile
          ? { width: 320, height: 680 }
          : { width: 1280, height: 800 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6500);
      await p.clock.install();
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "share", {
          value: async (d) => (window.shared = d),
        }),
      );
      const path = (mobile ? "/zh/" : "/") + "team-building-games/";
      await p.goto(base + path + "#league/5");
      await p.waitForSelector("#fixtures select");
      assert.ok(Math.abs((await p.locator("#league").boundingBox()).y) < 50);
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "league-" + lang + ".png",
        });
      await p.click("#excel summary");
      const [book] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#league-book"),
      ]);
      const name = "round-robin-" + lang + ".xlsx";
      assert.equal(book.suggestedFilename(), name);
      assert.deepEqual(
        await fs.readFile(await book.path()),
        await fs.readFile("public/print/" + name),
      );
      const [doubleBook] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#double-book"),
      ]);
      assert.equal(doubleBook.suggestedFilename(), "double-" + name);
      assert.deepEqual(
        await fs.readFile(await doubleBook.path()),
        await fs.readFile("public/print/double-" + name),
      );
      await p.click("#excel summary");
      await p.goto(base + path + "#league/8/28");
      const target = p.locator("#fixtures div.selected-match");
      await target.waitFor();
      assert.equal(await target.getAttribute("id"), "league/8/28");
      assert.ok(
        await target.evaluate(
          (el) =>
            el.getBoundingClientRect().bottom <= innerHeight &&
            el.getBoundingClientRect().top >= 0,
        ),
      );
      await p.click("#language");
      await p.waitForSelector("#fixtures div.selected-match");
      assert.ok(p.url().endsWith("#league/8/28"));
      await p.goto(base + path + "#league/5");
      await p.waitForSelector("#fixtures select");
      const results = p.locator("#fixtures select");
      const size = async (n) => {
        await p.selectOption("#league-size", String(n));
      };
      for (let n = 8; n >= 3; n--) {
        await size(n);
        assert.equal(await results.count(), (n * (n - 1)) / 2);
        assert.equal(
          await p
            .locator("#fixtures h3")
            .filter({ hasText: /Bye|轮空/ })
            .count(),
          n % 2 ? n : 0,
        );
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      for (let i = 0; i < 3; i++) await results.nth(i).selectOption("0");
      assert.equal(await p.locator("#league-ranks .leader").count(), 3);
      assert.ok(await p.isHidden("#league-next"));
      await results.first().selectOption("-1");
      await results.last().selectOption("");
      await size(4);
      assert.match(await p.innerText("#league-progress"), /^0 \/ 6/);
      await size(3);
      await p.reload();
      await p.waitForSelector("#fixtures select");
      assert.equal(await results.first().inputValue(), "-1");
      assert.match(await p.innerText("#league-progress"), /^2 \/ 3/);
      await p.selectOption("#league-legs", "2");
      assert.ok(p.url().endsWith("#league/double/3"));
      assert.match(await p.innerText("#league-progress"), /^0 \/ 6/);
      assert.equal(await results.first().inputValue(), "");
      for (let n = 3; n <= 8; n++) {
        await size(n);
        const pairs = await p.locator("#fixtures div > b").allTextContents();
        assert.equal(pairs.length, n * (n - 1));
        for (let i = 0; i < pairs.length / 2; i++)
          assert.equal(
            pairs[i],
            pairs[i + pairs.length / 2].split(" vs ").reverse().join(" vs "),
          );
        const rounds = await p.locator("#fixtures h3").allTextContents();
        const game = (r) => r.split(" · ").at(n % 2 ? -2 : -1);
        for (let i = 0; i < rounds.length / 2; i++)
          assert.equal(game(rounds[i]), game(rounds[i + rounds.length / 2]));
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      await p.goto(base + path + "#league/double/8/56");
      await target.waitFor();
      assert.equal(await target.getAttribute("id"), "league/double/8/56");
      await results.last().selectOption("1");
      await p.click("#language");
      await p.waitForSelector("#fixtures div.selected-match");
      assert.ok(p.url().endsWith("#league/double/8/56"));
      assert.equal(await results.last().inputValue(), "1");
      await p.click("#language");
      await p.waitForSelector("#fixtures div.selected-match");
      await size(3);
      await results.first().selectOption("-1");
      await results.last().selectOption("1");
      await p.click("#league-next");
      assert.equal(await target.getAttribute("id"), "league/double/3/2");
      assert.ok(
        await p.evaluate(
          () =>
            document.activeElement ===
            document.querySelector(".selected-match button"),
        ),
      );
      await p.click("#league-share");
      const doubleLink = "https://game.chcbz.net" + path + "#league/double/3";
      assert.equal(await p.evaluate(() => window.shared.url), doubleLink);
      const [doubleCsv] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#league-csv"),
      ]);
      assert.equal(
        doubleCsv.suggestedFilename(),
        "hugh-double-round-robin-3.csv",
      );
      const lines = (await fs.readFile(await doubleCsv.path(), "utf8")).split(
        "\r\n",
      );
      assert.ok(lines.at(-1).includes(doubleLink));
      assert.ok(lines[4].includes('"P3","P2"'));
      await p.selectOption("#league-legs", "1");
      assert.equal(await results.last().inputValue(), "");
      assert.equal(await results.first().inputValue(), "-1");
      await p.click("#league-share");
      const link = "https://game.chcbz.net" + path + "#league/3";
      assert.equal(await p.evaluate(() => window.shared.url), link);
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#league-csv"),
      ]);
      assert.equal(dl.suggestedFilename(), "hugh-round-robin-3.csv");
      const csv = await fs.readFile(await dl.path(), "utf8");
      assert.ok(csv.includes(link) && csv.includes(mobile ? "平局" : "Draw"));
      await p.click("#language");
      await p.waitForSelector("#fixtures select");
      assert.ok(p.url().endsWith("#league/3"));
      assert.equal(await results.first().inputValue(), "-1");
      await p.click("#language");
      await p.waitForSelector("#fixtures select");
      p.once("dialog", (d) => d.accept());
      await p.click("#clear-league");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.context().setOffline(true);
      await p.reload();
      const play = p.locator("#fixtures button").first();
      await play.click();
      assert.match(await p.innerText(".room"), /P2.*P3/s);
      await p.click(".exit");
      assert.equal(await results.first().inputValue(), "");
      await play.click();
      await p.click("#start");
      await p.clock.fastForward(2200);
      await p.keyboard.press("a");
      await p.clock.fastForward(8500);
      await p.click("#to-league");
      assert.equal(await results.first().inputValue(), "0");
      await p.selectOption("#league-legs", "2");
      assert.equal(await results.last().inputValue(), "1");
      assert.equal(await results.first().inputValue(), "-1");
      await p.locator("#fixtures button").nth(3).click();
      assert.match(await p.innerText(".room"), /P3.*P2/s);
      await p.click("#start");
      await p.clock.fastForward(2200);
      await p.keyboard.press("a");
      await p.clock.fastForward(8500);
      await p.click("#to-league");
      assert.equal(await results.nth(3).inputValue(), "0");
      await p.reload();
      await p.waitForSelector("#fixtures select");
      assert.match(await p.innerText("#league-progress"), /^3 \/ 6/);
      assert.equal(await results.nth(3).inputValue(), "0");
      assert.deepEqual(errors, []);
      await p.close();
      console.log(lang, "league passed");
    }
  } finally {
    await browser.close();
  }
})();
