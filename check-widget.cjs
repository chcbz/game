// Use a separate origin to exercise the actual publisher snippet, not just our preview.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18998";
(async () => {
  const browser = await chromium.launch();
  const pages = new Map();
  const publisher = require("node:http").createServer((req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(pages.get(req.url) || "");
  });
  await new Promise((resolve) => publisher.listen(0, "127.0.0.1", resolve));
  try {
    for (const kind of ["cps", "ten", "reaction"]) {
      const file = "/" + kind + "-widget.html";
      const cps = kind === "cps",
        ten = kind === "ten";
      await Promise.all(
        ["/", "/zh/"].map(async (root) => {
          const zh = root === "/zh/";
          const context = await browser.newContext({
            isMobile: zh,
            hasTouch: zh,
            viewport: { width: zh ? 320 : 980, height: 760 },
          });
          const page = await context.newPage();
          page.setDefaultTimeout(7500);
          const errors = [];
          page.on("pageerror", (e) => errors.push(e.message));
          page.on("console", (e) => {
            if (e.type() === "error") errors.push(e.text());
          });
          const url =
            base +
            root +
            (cps
              ? "cps-test/"
              : ten
                ? "10-second-challenge/"
                : "reaction-time-test/");
          const result = await page.goto(url);
          assert.match(
            result.headers()["content-security-policy"],
            /frame-ancestors 'none'/,
          );
          assert.equal(await page.locator("iframe").count(), 0);
          await page.goto(url + "#embed");
          await page.locator("#embed summary").click({ trial: true });
          if (!(await page.locator("#embed").evaluate((e) => e.open)))
            await page.click("#embed summary");
          const frame = page.frameLocator("iframe");
          await frame.locator("button").waitFor();
          assert.ok(
            (await page.locator("#language").getAttribute("href")).endsWith(
              "#embed",
            ),
          );
          if (cps) {
            for (const n of [60, 30, 10, 5, 1]) {
              await page.selectOption("#embed-duration", String(n));
              await frame
                .locator("header span")
                .filter({ hasText: new RegExp("^" + n + " s") })
                .waitFor();
              assert.equal(await page.locator("iframe").count(), 1);
              if (n === 5 && process.env.CPS_PREVIEW)
                await page
                  .locator("iframe")
                  .screenshot({
                    path: process.env.CPS_PREVIEW + (zh ? "zh" : "en") + ".png",
                  });
            }
          }
          const code = await page.locator("#embed textarea").inputValue();
          assert.ok(
            code.includes(
              'src="https://game.chcbz.net' +
                file +
                "#" +
                (zh ? "zh" : "en") +
                (cps ? "/1" : "") +
                '"',
            ),
          );
          await page.evaluate(() =>
            Object.defineProperty(navigator, "clipboard", {
              value: { writeText: async (text) => (window.clip = text) },
            }),
          );
          await page.click("#copy-embed");
          assert.equal(await page.evaluate(() => window.clip), code);
          const host = "http://127.0.0.1:" + publisher.address().port + root;
          pages.set(
            root,
            '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
              code.replace("https://game.chcbz.net", base),
          );
          const requests = [];
          page.on("request", (req) => {
            if (req.url().startsWith(base + "/")) requests.push(req.url());
          });
          const response = page.waitForResponse((r) => r.url().includes(file));
          await page.goto(host);
          const headers = (await response).headers();
          assert.equal(headers["x-robots-tag"], "noindex");
          assert.match(
            headers["content-security-policy"],
            /sandbox allow-scripts/,
          );
          assert.ok(
            !headers["content-security-policy"].includes("allow-same-origin"),
          );
          const pad = frame.locator("button");
          await pad.waitFor();
          assert.match(
            await pad.innerText(),
            cps
              ? zh
                ? /点按开始/
                : /Tap to start/
              : ten
                ? zh
                  ? /开始/
                  : /Start/
                : zh
                  ? /开始测反应/
                  : /Test my reaction/,
          );
          assert.equal(await pad.evaluate(() => window.origin), "null");
          assert.equal(await pad.evaluate(() => document.referrer), "");
          assert.ok(
            await pad.evaluate(
              () =>
                document.documentElement.scrollHeight <= innerHeight &&
                document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          if (ten && process.env.TEN_PREVIEW)
            await page.locator("iframe").screenshot({
              path: process.env.TEN_PREVIEW + (zh ? "zh" : "en") + ".png",
            });
          if (!ten && !cps && process.env.WIDGET_PREVIEW && zh)
            await page
              .locator("iframe")
              .screenshot({ path: process.env.WIDGET_PREVIEW });
          const hit = () => (zh ? pad.tap() : pad.press("Space"));
          let target = "";
          if (cps) {
            await hit();
            await frame.locator(".running").waitFor();
            await pad.evaluate(() => window.dispatchEvent(new Event("blur")));
            assert.match(
              await frame.locator("output").innerText(),
              zh ? /中断/ : /Interrupted/,
            );
            await frame.locator("button:enabled").waitFor();
            await hit();
            await hit();
            if (!zh) {
              await pad.click();
              await page.keyboard.down("Space");
              await page.keyboard.down("Space");
              await page.keyboard.up("Space");
            } else {
              await pad.press("Space");
              await hit();
            }
            await hit();
            await frame
              .locator("output")
              .filter({ hasText: "3.0 CPS" })
              .waitFor();
            target = "/cps/1/" + (zh ? "touch" : "space") + "/3";
            assert.equal(
              await frame.locator("a").getAttribute("href"),
              root + "cps-test/#widget" + target,
            );
          } else if (ten) {
            await hit();
            await frame.locator(".running").waitFor();
            await pad.evaluate(() => window.dispatchEvent(new Event("blur")));
            assert.match(
              await frame.locator("output").innerText(),
              zh ? /中断/ : /Interrupted/,
            );
            await hit();
            await hit();
            await page.waitForTimeout(260);
            await hit();
            const result = await frame.locator("output").innerText();
            const ms = Math.round(parseFloat(result) * 1000);
            assert.ok(ms >= 240 && ms < 4000, result);
            assert.ok(result.includes(10000 - ms + " ms"));
            target = "/ten/visible/" + ms;
            assert.equal(
              await frame.locator("a").getAttribute("href"),
              root + "10-second-challenge/#widget" + target,
            );
          } else {
            await hit();
            await hit();
            assert.match(
              await frame.locator("output").innerText(),
              zh ? /抢跑/ : /Too soon/,
            );
            for (let i = 0; i < 3; i++) {
              await hit();
              await frame.locator(".go").waitFor();
              await hit();
            }
            assert.match(
              await frame.locator("output").innerText(),
              zh ? /中位数：\d+ ms/ : /Median: \d+ ms/,
            );
          }
          assert.deepEqual(requests, [base + file]);
          const popup = page.waitForEvent("popup");
          await frame.locator("a").click();
          const full = await popup;
          await full.waitForSelector(
            cps ? "#cps-goal:visible" : ten ? "#ten-goal:visible" : "#measure",
          );
          if (cps) {
            assert.match(await full.innerText("#cps-goal"), /3.0 CPS/);
            assert.ok(
              (await full.getAttribute("#language", "href")).endsWith(
                "#widget" + target,
              ),
            );
            assert.equal(
              await full.getAttribute('[data-seconds="1"]', "aria-pressed"),
              "true",
            );
          }
          if (ten) {
            const ms = Number(target.split("/").pop());
            assert.ok(
              (await full.locator("#ten-goal").innerText()).includes(
                (ms / 1000).toFixed(3),
              ),
            );
            assert.ok(
              (await full.locator("#language").getAttribute("href")).endsWith(
                "#widget" + target,
              ),
            );
          }
          assert.equal(full.url(), url + "#widget" + target);
          assert.ok(await full.evaluate(() => window.opener === null));
          assert.deepEqual(errors, []);
          console.log(
            root,
            file,
            "sandbox, one request, game and handoff passed",
          );
          await context.close();
        }),
      );
    }
  } finally {
    publisher.close();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
