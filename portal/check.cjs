const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createServer } = require("node:http");
const archive = "portal-out/hugh-games-party.zip";
const names = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" })
  .trim()
  .split("\n");
assert.ok(
  names.length < 1000 &&
    names.includes("index.html") &&
    names.every((n) => /^[a-z0-9-]+\.(html|js|css|svg)$/.test(n)),
);
const data = new Map(
  names.map((n) => [n, execFileSync("unzip", ["-p", archive, n])]),
);
const types = {
  html: "text/html",
  css: "text/css",
  js: "application/javascript",
  svg: "image/svg+xml",
};
const host = async (handler) => {
  const s = createServer(handler);
  await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
  return s;
};
const origin = (s) => "http://127.0.0.1:" + s.address().port;
const dir = "/files/host/path/";
(async () => {
  const browser = await chromium.launch();
  const cdn = await host((req, res) => {
    const name = req.url.slice(dir.length);
    if (!req.url.startsWith(dir) || !data.has(name)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      types[name.split(".").pop()] + ";charset=utf-8",
    );
    res.end(data.get(name));
  });
  const publisher = await host((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(
      `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:100dvh;display:block;border:0}</style><iframe src="${origin(cdn) + dir}index.html" sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox"></iframe>`,
    );
  });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 960, height: 640 },
      hasTouch: true,
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    p.on("response", (res) => {
      if (res.status() >= 400) errors.push(res.url());
    });
    await ctx.route("**/*", (route) => {
      const url = route.request().url();
      if (url.startsWith(origin(cdn) + dir) || url === origin(publisher) + "/")
        return route.continue();
      errors.push(url);
      return route.abort();
    });
    await p.goto(origin(publisher));
    const f = p.frames()[1];
    await f.waitForSelector("#stats");
    const shot = async (name) =>
      p.screenshot({ path: "portal-out/" + name + ".png" });
    await f.waitForSelector("#import-match");
    await shot("menu");
    await f.click("#import-match summary");
    await f.fill(
      "#invite-text",
      "https://game.chcbz.net/zh/play/tug/#pull/3-5-6-7-9",
    );
    await f.click("#import-play");
    assert.match(await f.innerText(".room"), /Power Pull/);
    assert.match(await f.innerText(".room"), /3 \/ 5 \/ 6 \/ 7 \/ 9/);
    await f.click(".exit");
    await f.click("#import-match summary");
    await f.fill(
      "#invite-text",
      "https://game.chcbz.net/zh/party-games/#v1/cup/5/513",
    );
    await f.click("#import-play");
    await f.click(".bracket summary");
    assert.equal(await f.locator(".bracket li").count(), 4);
    await f.click(".exit");
    for (const name of names.filter((n) => n.endsWith(".html"))) {
      await f.goto(origin(cdn) + dir + name);
      await f.waitForSelector("#stats");
      for (const target of await f
        .locator("a[href]")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href"))))
        assert.ok(
          data.has(target) ||
            target.startsWith("#") ||
            target.startsWith("https://game.chcbz.net/"),
          name + " -> " + target,
        );
      await f.click("[data-mode=duel]");
      assert.equal(await f.locator("#start").count(), 1, name);
      await f.click(".exit");
    }
    await f.goto(origin(cdn) + dir + "index.html");
    await f.click("[data-mode=cup]");
    await f.selectOption("#size", "8");
    await f.waitForSelector(".bracket li:nth-child(7)");
    await f.click("#begin");
    assert.match(await f.locator(".room").innerText(), /Waiting/);
    await shot("cup");
    await f.click(".exit");
    await f.click("[data-card=beat] a");
    await f.click("[data-mode=solo]");
    await f.click("#start");
    await f.waitForSelector(".meter:not([hidden])");
    await shot("beat");
    await p.keyboard.press("Escape");
    await f.click(".exit");
    await f.click("#language");
    await f.waitForURL("**/zh-beat.html");
    await f.click("[data-card=tug] a");
    await f.waitForURL("**/zh-tug.html");
    await p.setViewportSize({ width: 375, height: 760 });
    assert.ok(
      await f.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await f.click("[data-mode=duel]");
    for (let i = 0; i < 2; i++) {
      await f.click("#start");
      await f.waitForSelector(".meter:not([hidden])");
      await f.tap(".p0");
      await p.keyboard.press("a");
      await f.tap(".p1");
      await f.waitForFunction(
        () => document.querySelector(".p0 b")?.textContent === "2",
      );
      if (!i) await shot("touch");
      await f.waitForSelector("#next");
      if (!i) await f.click("#next");
    }
    await f.waitForSelector("#challenge-code");
    await f.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        value: async ({ url }) => (window.shareLink = url),
      }),
    );
    await f.click("#share");
    assert.match(
      await f.evaluate(() => window.shareLink),
      /^https:\/\/game\.chcbz\.net\/zh\/play\/tug\/#v1\/duel\/2\/\d+$/,
    );
    await f.click(".exit");
    await f.click("#stats");
    await f.locator(".recent").first().click();
    await f.waitForURL("**/zh-tug.html");
    assert.deepEqual(errors, []);
    assert.equal(ctx.serviceWorkers().length, 0);
    console.log(
      "ZIP contents, all 26 pages, 8P cup, CPU, keyboard, touch, QR and public challenge URL passed. No external requests.",
    );
    const art = data.get("duo.svg").toString();
    const cover = await browser.newPage({
      viewport: { width: 630, height: 500 },
    });
    await cover.setContent(
      `<!doctype html><style>body{margin:0;box-sizing:border-box;border:12px solid #211e2c;background:#ffda58;color:#211e2c;height:500px;font:900 26px system-ui;text-align:center;overflow:hidden}header{margin:20px auto 0}h1{font:950 78px/.98 system-ui;margin:0;letter-spacing:-5px}svg{width:415px;display:block;margin:0 auto}b{display:inline-block;color:white;background:#211e2c;font-size:19px;padding:6px 20px;border-radius:10px}</style><header>⚡ Hugh Games</header><h1>Party Arena</h1>${art}<b>12 MINI-GAMES  ·  1–8 PLAYERS</b>`,
    );
    await cover.screenshot({ path: "portal-out/cover.png" });
  } finally {
    await browser.close();
    publisher.close();
    cdn.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
