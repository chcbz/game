const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const offline = process.env.CHOICE_DIR;
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        hasTouch: zh,
        isMobile: zh,
        viewport: zh
          ? { width: 320, height: 640 }
          : { width: 1280, height: 820 },
      });
      p.setDefaultTimeout(5000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (
          r.url().includes("/_counts/") ||
          (offline && /^https?:/.test(r.url()))
        )
          errors.push(r.url());
      });
      await p.addInitScript(() => {
        const timeout = window.setTimeout;
        window.setTimeout = (f, ms, ...args) =>
          timeout(
            f,
            ms === 480 ? 30 : ms >= 550 && ms <= 1600 ? 95 : ms,
            ...args,
          );
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (t) => (window.link = t) },
        });
      });
      const url =
        (offline ? "https://game.chcbz.net" : base) +
        (zh ? "/zh/" : "/") +
        "choice-reaction-time-test/#experiment";
      if (offline) {
        await p.context().setOffline(true);
        const file = require("node:url").pathToFileURL(
          offline + "/choice-" + (zh ? "zh" : "en") + ".html",
        ).href;
        await p.goto(file + "#experiment");
        assert.ok(
          (await p.getAttribute("#language", "href")).endsWith(
            (zh ? "choice-en" : "choice-zh") + ".html#experiment",
          ),
        );
      } else await p.goto(url);
      await p.waitForSelector("[data-first]:enabled");
      assert.ok(
        (await p.getAttribute("#language", "href")).endsWith("#experiment"),
      );
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      const [pdf] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#sheet"),
      ]);
      const name = "choice-lab-" + (zh ? "zh" : "en") + ".pdf";
      assert.equal(pdf.suggestedFilename(), name);
      assert.deepEqual(
        await fs.readFile(await pdf.path()),
        await fs.readFile("public/print/" + name),
      );
      const order = zh ? "4224" : "2442";
      await p.click('[data-first="' + order[0] + '"]');
      for (let i = 0; i < 4; i++) {
        if (i) await p.click("#advance");
        assert.equal(await p.locator("#tiles button").count(), +order[i]);
        assert.ok(await p.isDisabled("[data-size='2']"));
        if (i === 1) {
          await p.evaluate(() => window.dispatchEvent(new Event("blur")));
          assert.ok(await p.isVisible("#begin"));
          assert.equal(await p.locator("#report li").count(), 1);
          await p.click("#begin");
        }
        for (let j = 0; j < 12; j++) {
          const tile = p.locator("#tiles .lit");
          await tile.waitFor();
          const k = await tile.evaluate((t) => t.firstChild.data);
          if (j === 0 && i === 0) await p.keyboard.press(k === "J" ? "f" : "j");
          else if (zh) await tile.tap();
          else await p.keyboard.press(k.toLowerCase());
          await p.waitForSelector(
            "#steps i:nth-child(" +
              (j + 1) +
              ")." +
              (i === 0 && j === 0 ? "miss" : "hit"),
          );
        }
        await p.waitForSelector("#report li:nth-child(" + (i + 1) + ")");
        assert.ok(await p.isHidden("#results"));
        assert.equal(await p.isVisible("#advance"), i !== 3);
      }
      assert.match(await p.innerText("#difference"), /\d+ − \d+ = [+-]?\d+ ms/);
      assert.match(await p.innerText("#report"), /23\/24/);
      assert.match(await p.innerText("#report"), /24\/24/);
      assert.ok(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      if (process.env.PREVIEW)
        await p
          .locator("#experiment")
          .screenshot({ path: process.env.PREVIEW + "lab-" + order + ".png" });
      const [csv] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#csv"),
      ]);
      assert.equal(csv.suggestedFilename(), "hugh-choice-" + order + ".csv");
      const lines = (await fs.readFile(await csv.path(), "utf8"))
        .trim()
        .split("\r\n")
        .slice(1);
      assert.equal(lines.length, 48);
      lines.forEach((line, i) => {
        const [block, choices, trial, signal, response, status, ms] =
          line.split(",");
        assert.equal(+block, 1 + Math.floor(i / 12));
        assert.equal(choices, order[block - 1]);
        assert.equal(+trial, 1 + (i % 12));
        assert.equal(signal === response, i !== 0);
        assert.equal(status, i ? "hit" : "wrong");
        assert.equal(ms !== "", i !== 0);
      });
      function median(size) {
        const times = lines
          .map((line) => line.split(","))
          .filter((row) => row[1] === size && row[5] === "hit")
          .map((row) => Number(row[6]))
          .sort((a, b) => a - b);
        const mid = times.length / 2;
        return Math.round(
          (times[Math.ceil(mid) - 1] + times[Math.floor(mid)]) / 2,
        );
      }
      const four = median("4"),
        two = median("2");
      const delta = await p.innerText("#difference");
      assert.ok(
        delta.includes(
          four +
            " − " +
            two +
            " = " +
            (four > two ? "+" : "") +
            (four - two) +
            " ms",
        ),
        delta,
      );
      await p.click("#copy-lab");
      assert.equal(await p.evaluate(() => window.link), url);
      await p.click("#end-lab");
      assert.equal(await p.locator("#report li").count(), 0);
      assert.ok(await p.isEnabled("[data-size='4']"));
      if (offline) {
        await p.click("#language");
        await p.waitForSelector("[data-first]:enabled");
        assert.ok(
          p
            .url()
            .endsWith((zh ? "choice-en" : "choice-zh") + ".html#experiment"),
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        order,
        "48 trials, interrupted block retry, CSV, link, worksheet and reset passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
