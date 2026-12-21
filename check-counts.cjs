// Test origin and consent without recording production requests.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const signal of ["none", "dnt", "gpc"]) {
      const protectedBrowser = signal !== "none";
      const page = await browser.newPage({ serviceWorkers: "block" });
      page.setDefaultTimeout(3000);
      const events = [];
      await page.addInitScript((signal) => {
        Object.defineProperty(navigator, "globalPrivacyControl", {
          value: signal === "gpc",
        });
        Object.defineProperty(navigator, "webdriver", { value: false });
        Object.defineProperty(navigator, "doNotTrack", {
          value: signal === "dnt" ? "1" : "0",
        });
      }, signal);
      await page.route("**/*", async (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (url.pathname.startsWith("/_counts/")) {
          events.push([
            url.pathname,
            req.method(),
            req.headers().origin,
            req.headers().referer,
          ]);
          return route.fulfill({ status: 204 });
        }
        const path =
          "dist" +
          url.pathname +
          (url.pathname.endsWith("/") ? "index.html" : "");
        if (fs.existsSync(path)) return route.fulfill({ path });
        return route.abort();
      });
      await page.goto("https://game.chcbz.net/party-games/?ignored=yes#shared");
      assert.equal(events.length, 0);
      await page.click("#privacy");
      await page.click("#consent");
      await page.click("[data-mode=cup]");
      await page.click("#begin");
      await page.waitForTimeout(200);
      assert.deepEqual(
        events.map((x) => x[0]),
        protectedBrowser
          ? []
          : [
              "/_counts/en/party-games/share/view/none/none",
              "/_counts/en/party-games/share/setup/cup/none",
            ],
      );
      for (const [, method, origin, ref] of events) {
        assert.equal(method, "POST");
        assert.equal(origin, "https://game.chcbz.net");
        assert.equal(ref, "https://game.chcbz.net/");
      }
      await page.click(".exit");
      await page.goto("https://game.chcbz.net/play/beat/", {
        referer: "https://github.com/chcbz/game",
      });
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/beat/github/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/zh/10-second-challenge/#ten/blind/9950",
      );
      await page.waitForTimeout(200);
      if (!protectedBrowser) {
        assert.equal(
          events.at(-1)[0],
          "/_counts/zh/10-second-challenge/invite/view/none/none",
        );
        assert.equal(events.at(-1)[3], "https://game.chcbz.net/");
      }
      await page.goto(
        "https://game.chcbz.net/10-second-challenge/#widget/ten/visible/9980",
      );
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/10-second-challenge/widget/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/zh/10-second-challenge/#blind3/170",
      );
      await page.waitForSelector("#ten-pad");
      await page.waitForTimeout(200);
      if (!protectedBrowser) {
        assert.deepEqual(
          events.slice(-2).map((x) => x[0]),
          [
            "/_counts/zh/10-second-challenge/invite/view/none/none",
            "/_counts/zh/10-second-challenge/invite/setup/solo/clock",
          ],
        );
        assert.equal(events.at(-1)[3], "https://game.chcbz.net/");
      }
      await page.goto("https://game.chcbz.net/zh/pause-at-10/#frames/123");
      await page.waitForSelector("#pause-toggle");
      await page.evaluate(() => {
        const clip = document.querySelector("video");
        Object.defineProperty(navigator, "share", { value: async () => {} });
        Object.defineProperty(clip, "paused", { value: false });
        Object.defineProperty(clip, "currentTime", {
          value: 9.9,
          writable: true,
        });
        clip.dispatchEvent(new Event("playing"));
        document.querySelector("#pause-toggle").click();
        document.querySelector("#share").click();
      });
      await page.waitForTimeout(200);
      if (!protectedBrowser) {
        assert.deepEqual(
          events
            .slice(-4)
            .map((x) => x[0])
            .sort(),
          ["complete/solo", "share/solo", "start/solo", "view/none"].map(
            (event) => "/_counts/zh/pause-at-10/invite/" + event + "/none",
          ),
        );
        for (const e of events.slice(-4))
          assert.equal(e[3], "https://game.chcbz.net/");
      }
      await page.goto(
        "https://game.chcbz.net/zh/team-building-games/#league/5",
      );
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/zh/team-building-games/invite/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/cps-test/#widget/cps/10/space/42",
      );
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/cps-test/widget/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/zh/cps-test/#hundred/space/17641",
      );
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/zh/cps-test/invite/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/team-building-games/#break/81922",
      );
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/team-building-games/invite/view/none/none",
        );
      await page.goto(
        "https://game.chcbz.net/random-game-picker/#spin/4095/513/1",
      );
      await page.click("#duel");
      await page.waitForSelector("#join");
      await page.waitForTimeout(200);
      if (!protectedBrowser)
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/dash/internal/view/none/none",
        );
      await page.goto("https://game.chcbz.net/reaction-time-test/#widget");
      await page.waitForTimeout(200);
      if (!protectedBrowser) {
        assert.equal(
          events.at(-1)[0],
          "/_counts/en/reaction-time-test/widget/view/none/none",
        );
        await page.click("#privacy");
        await page.click("#consent");
      }
      await page.reload();
      assert.equal(events.length, protectedBrowser ? 0 : 17);
      events.length = 0;
      const site = "https://game.chcbz.net/";
      const duet =
        site +
        "zh/2-player-rhythm-game/?private=123#duet/100/llrbrrlbllrbrrlb/14";
      await page.goto(duet);
      await page.click("#privacy summary");
      assert.equal(events.length, 0);
      await page.click("#consent");
      await page.evaluate(() => {
        Object.defineProperty(navigator, "share", { value: async () => {} });
        const click = (id) => document.getElementById(id).click();
        click("send-pattern");
        let now = 0,
          tick;
        performance.now = () => now;
        window.requestAnimationFrame = (f) => {
          tick = f;
          return 1;
        };
        const tap = () => {
          const event = new KeyboardEvent("keydown", { code: "KeyA" });
          Object.defineProperty(event, "timeStamp", { value: now });
          window.dispatchEvent(event);
        };
        click("start-duet");
        now = 2400;
        tap();
        tap();
        now = 11700;
        tick();
        click("start-duet");
        now += 2400;
        tap();
        click("stop-duet");
      });
      const expectEvents = async (path, list) => {
        await page.waitForTimeout(160);
        assert.deepEqual(
          events.map((e) => e[0]).sort(),
          protectedBrowser
            ? []
            : list.map((e) => "/_counts/" + path + "/" + e + "/none").sort(),
        );
        for (const [, method, origin, ref] of events) {
          assert.equal(method, "POST");
          assert.equal(origin, site.slice(0, -1));
          assert.equal(ref, site);
        }
        events.length = 0;
      };
      await expectEvents("zh/2-player-rhythm-game/invite", [
        "view/none",
        "start/coop",
        "complete/coop",
        "rematch/coop",
        "start/coop",
        "share/coop",
      ]);
      await page.goto(site + "zh/mouse-double-click-test/?private=1#mouse/right/40/slow");
      await page.waitForSelector('#mouse-pad[data-state="ready"]');
      await page.click("#race");
      await page.waitForSelector("#cps-goal:visible");
      await expectEvents("zh/cps-test/internal", ["view/none"]);
      await page.goto(site + "zh/team-building-games/#table/v1/1/4/adbxxx");
      await page.waitForSelector("#adopt-table");
      await expectEvents("zh/team-building-games/invite", ["view/none"]);
      await page.goto(site + "visual-memory-test/?private=1#recall/513/2", {
        referer: "https://github.com/chcbz/game",
      });
      await page.waitForSelector("#grid .picked");
      await expectEvents("en/visual-memory-test/github", ["view/none"]);
      await page.keyboard.press("5");
      await expectEvents("en/visual-memory-test/github", ["start/solo"]);
      await page.goto(site + "visual-memory-test/#card/914");
      await page.click("#grid button:enabled");
      await expectEvents("en/visual-memory-test/invite", [
        "view/none",
        "start/solo",
      ]);
      await page.goto(site + "choice-reaction-time-test/", {
        referer: "https://www.google.com/search?q=private",
      });
      await page.click("#begin");
      await page.keyboard.press("f");
      await expectEvents("en/choice-reaction-time-test/search", [
        "view/none",
        "start/solo",
      ]);
      await page.goto(site + "5-second-memory-challenge/#score/6");
      await page.click("#skip");
      for (const n of "12345678") await page.keyboard.press(n);
      await page.click("#check");
      await page.evaluate(() => {
        Object.defineProperty(navigator, "share", {
          value: async () => {
            throw new DOMException("Cancelled", "AbortError");
          },
        });
        document.getElementById("send").click();
      });
      await expectEvents("en/5-second-memory-challenge/invite", [
        "view/none",
        "start/solo",
        "complete/solo",
      ]);
      await page.click("#privacy summary");
      await page.click("#consent");
      await page.goto(duet);
      if (!protectedBrowser) {
        await page.click("#privacy summary");
        await page.click("#consent");
        await expectEvents("zh/2-player-rhythm-game/invite", ["view/none"]);
        // Same-origin storage events arrive in other open documents.
        await page.evaluate(() => {
          const sibling = document.createElement("iframe");
          document.body.append(sibling);
          sibling.contentWindow.localStorage.setItem("hugh-counts", "off");
        });
        await page.waitForFunction(
          () => document.getElementById("consent").textContent === "开启统计",
        );
        await page.evaluate(() => {
          Object.defineProperty(navigator, "share", { value: async () => {} });
          document.getElementById("send-pattern").click();
        });
      }
      await page.waitForTimeout(150);
      assert.equal(events.length, 0);
      await page.close();
    }
    console.log("Default off, opt-in, origin, opt-out DNT and GPC passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
