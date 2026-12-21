const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8500);
    await page.goto(base + "/zh/offline-games/");
    await page.waitForFunction(() =>
      document.querySelector("#saved").innerText.includes("已可离线玩"),
    );
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const client = await context.newCDPSession(page);
    const manifest = await client.send("Page.getAppManifest");
    assert.deepEqual(manifest.errors, []);
    assert.equal(JSON.parse(manifest.data).start_url, "/zh/");
    const requests = await page.evaluate(async () => {
      const key = (await caches.keys()).find((k) => k.startsWith("arena-"));
      return (await (await caches.open(key)).keys()).map(
        (req) => new URL(req.url).pathname,
      );
    });
    assert.ok(requests.includes("/offline.json"));
    assert.ok(requests.includes("/offline-assets.json"));
    assert.ok(!requests.includes("/arena.js"));
    assert.ok(
      requests.every((p) => !p.endsWith("/") && !p.startsWith("/covers/")),
    );
    // A browser may discard cached data between visits without removing the worker.
    await page.evaluate(async () => {
      const key = (await caches.keys()).find((k) => k.startsWith("arena-"));
      const cache = await caches.open(key);
      await cache.delete("/offline.json");
      await cache.delete("/offline-assets.json");
    });
    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector("#saved").innerText.includes("已可离线玩"),
    );
    assert.ok(
      await page.evaluate(async () => !!(await caches.match("/offline.json"))),
    );
    await context.setOffline(true);
    const offline = await context.newPage();
    offline.setDefaultTimeout(6500);
    offline.on("pageerror", (e) => errors.push(e.message));
    const response = await offline.goto(base + "/offline-games/");
    assert.ok(response.fromServiceWorker());
    if (base.startsWith("https://"))
      assert.ok(
        response
          .headers()
          ["content-security-policy"].includes("frame-ancestors 'none'"),
      );
    const verified = await offline.evaluate(async () => {
      const data = await (await caches.match("/offline-assets.json")).json();
      const types = {
        js: "application/javascript",
        css: "text/css",
        svg: "image/svg+xml",
        json: "application/json",
        txt: "text/plain",
      };
      for (const [path, expected] of Object.entries(data)) {
        const res = await fetch(path);
        if (
          !res.ok ||
          res.headers.get("content-type").split(";")[0] !==
            types[path.split(".").pop()] ||
          (await res.text()) !== expected
        )
          throw Error("Offline mismatch: " + path);
        if (
          location.protocol === "https:" &&
          !res.headers
            .get("content-security-policy")
            ?.includes("frame-ancestors 'none'")
        )
          throw Error("No offline CSP: " + path);
      }
      return Object.keys(data).length;
    });
    console.log(
      "Verified offline resource bodies and content types:",
      verified,
    );
    await offline.waitForFunction(() =>
      document.querySelector("#saved").innerText.includes("Ready offline"),
    );
    await offline.click('#flight a[href$="visual-memory-test/#pair"]');
    await offline.waitForSelector("#pair-mode[aria-pressed=true]");
    await offline.click("#go");
    await offline.waitForFunction(
      () => document.querySelectorAll("#grid button svg").length === 9,
    );
    await offline.goto(base + "/offline-games/");
    await offline.click("[data-mode=duel]");
    await offline.click("#start");
    assert.equal(await offline.locator(".pad").count(), 2);
    await offline.goto(base + "/zh/reaction-time-test/?source=offline#rt5/300");
    assert.match(await offline.locator("#friend-target").innerText(), /300 ms/);
    await offline.click("#measure");
    await offline.waitForSelector("#reaction-pad.go");
    await offline.tap("#reaction-pad");
    await offline.waitForSelector("#trial-next");
    await offline.goto(base + "/classic/");
    await offline.click('[data-game="lights"]');
    await offline.goto(base + "/zh/play/flash/#v1/duel/2/513");
    await offline.click("#join");
    await offline.click("#start");
    assert.equal(await offline.locator(".pad").count(), 2);
    assert.deepEqual(errors, []);
    console.log(
      "Cold start, manifest, offline duel, timer, arcade and challenge passed:",
      requests.length,
      "cached resources",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
