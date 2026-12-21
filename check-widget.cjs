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
        const url = base + root + "reaction-time-test/";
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
        const code = await page.locator("#embed textarea").inputValue();
        assert.ok(
          code.includes(
            'src="https://game.chcbz.net/reaction-widget.html#' +
              (zh ? "zh" : "en") +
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
        const response = page.waitForResponse((r) =>
          r.url().includes("/reaction-widget.html"),
        );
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
          zh ? /开始测反应/ : /Test my reaction/,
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
        if (process.env.WIDGET_PREVIEW && zh)
          await page
            .locator("iframe")
            .screenshot({ path: process.env.WIDGET_PREVIEW });
        const hit = () => (zh ? pad.tap() : pad.press("Space"));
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
        assert.deepEqual(requests, [base + "/reaction-widget.html"]);
        const popup = page.waitForEvent("popup");
        await frame.locator("a").click();
        const full = await popup;
        await full.waitForSelector("#measure");
        assert.equal(full.url(), url + "#widget");
        assert.ok(await full.evaluate(() => window.opener === null));
        assert.deepEqual(errors, []);
        console.log(
          root,
          "Embed sandbox, single request, early tap, median and link passed",
        );
        await context.close();
      }),
    );
  } finally {
    publisher.close();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
