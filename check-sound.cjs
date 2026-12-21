const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all(
      ["/zh/", "/"].map(async (root) => {
        const mobile = root === "/zh/";
        const p = await browser.newPage({
          hasTouch: mobile,
          isMobile: mobile,
          viewport: mobile
            ? { width: 320, height: 685 }
            : { width: 1280, height: 800 },
        });
        p.setDefaultTimeout(6500);
        const errors = [];
        p.on("pageerror", (err) => errors.push(err.message));
        await p.addInitScript(() => {
          // Sample the real rendered signal without requesting microphone access.
          const connect = GainNode.prototype.connect;
          window.pulses = 0;
          GainNode.prototype.connect = function (...args) {
            const analyser = this.context.createAnalyser();
            connect.call(this, analyser);
            const data = new Float32Array(analyser.fftSize);
            const poll = setInterval(() => {
              analyser.getFloatTimeDomainData(data);
              if (data.some((x) => Math.abs(x) > 0.01)) {
                window.pulses++;
                clearInterval(poll);
              }
            }, 8);
            setTimeout(() => clearInterval(poll), 1000);
            return connect.apply(this, args);
          };
          Object.defineProperty(navigator, "share", {
            value: async ({ url }) => (window.sent = url),
          });
          if (!localStorage.getItem("chcbz-party-v1"))
            localStorage.setItem(
              "chcbz-party-v1",
              JSON.stringify({ reactionMedian: 240, lastVisual: 256 }),
            );
        });
        const url = base + root + "reaction-time-test/";
        await p.goto(url + "#sound/350");
        await p.waitForSelector("#listen.dark");
        assert.ok(
          (await p.getAttribute("#language", "href")).endsWith("#sound/350"),
        );
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await p.context().setOffline(true);
        await p.reload();
        await p.click("#listen");
        assert.ok(await p.isDisabled("#heard"));
        assert.equal(await p.evaluate(() => window.pulses), 0);
        await p.click("#sample");
        await p.waitForFunction(() => window.pulses === 1);
        await p.click("#heard");
        const hit = () =>
          mobile ? p.tap("#reaction-pad") : p.keyboard.press("Space");
        await hit();
        assert.match(await p.innerText(".room"), /0 \/ 5/);
        for (let i = 0; i < 5; i++) {
          await p.click("#trial-next");
          const initial = await p.innerHTML("#reaction-pad");
          await p.waitForFunction((n) => window.pulses === n, i + 2);
          assert.equal(await p.innerHTML("#reaction-pad"), initial);
          assert.equal(await p.locator("#reaction-pad.go").count(), 0);
          await p.waitForTimeout(120);
          await hit();
        }
        const ms = parseInt(await p.innerText("#median"));
        assert.ok(ms >= 100 && ms < 1500);
        assert.match(await p.innerText("#other-mode"), /256 ms/);
        assert.match(await p.innerText("#comparison"), /350 ms/);
        await p.click("#send-target");
        const link = url + "#sound/" + ms;
        assert.equal(await p.evaluate(() => window.sent), link);
        await require("./check-card.cjs")(p, link, "sound");
        await p.click("#switch-test");
        assert.match(await p.innerText("#reaction-pad"), /GO/);
        await p.click(".exit");
        await p.click("#stats");
        assert.ok(
          (await p.innerText('.recent[href$="#sound"]')).includes(ms + " ms"),
        );
        assert.equal(
          await p.evaluate(
            () =>
              JSON.parse(localStorage.getItem("chcbz-party-v1")).reactionMedian,
          ),
          240,
        );
        await p.click(".exit");
        await p.reload();
        await p.evaluate(() => (window.AudioContext = undefined));
        await p.click("#audio-beat");
        assert.equal(p.url(), link);
        assert.equal(await p.locator("#trend-visual .trend-row").count(), 0);
        assert.ok(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        );
        await p.click("#sample");
        assert.ok(await p.isDisabled("#heard"));
        assert.ok(await p.innerText("#sound-status"));
        assert.deepEqual(errors, []);
        await p.close();
        console.log(
          root,
          "sound, offline, stats, challenge QR, unsupported audio passed",
          ms,
        );
      }),
    );
  } finally {
    await browser.close();
  }
})();
