const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const browser = await chromium.launch();
  try {
    const slow = await browser.newPage({ serviceWorkers: "block" });
    slow.setDefaultTimeout(6000);
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await slow.route("**/find.js", async (route) => {
      await gate;
      await route.continue();
    });
    await slow.goto(base + "/");
    await slow.click("#find");
    await slow.fill("#query", "daily");
    await slow.press("#query", "Enter");
    release();
    await slow.waitForURL(base + "/daily-challenge/");
    await slow.close();
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.url().includes("never-transmit-query"))
        errors.push("search left device");
    });
    await p.goto(base + "/zh/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    assert.ok(
      await p.evaluate(
        () =>
          innerWidth === document.body.scrollWidth &&
          document.querySelector("header").scrollWidth <= innerWidth,
      ),
    );
    await p.locator(".fav").nth(1).click();
    await p.tap("#find");
    await p.waitForSelector("#find-list a");
    assert.equal(await p.locator("#find-list a").count(), 35);
    assert.equal(
      await p.locator("#find-list a").first().getAttribute("href"),
      "/zh/play/tug/",
    );
    for (const query of [
      "wordpress shortcode",
      "github readme badges",
      "游戏徽章",
      "插件",
      "iframe generator",
      "小游戏嵌入工具",
      "free games to embed",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p
          .locator("#find-list a")
          .first()
          .evaluate((a) => a.pathname),
        "/zh/embed-games/",
      );
    }
    for (const query of [
      "four choice reaction time test",
      "四选一",
      "hicks law experiment",
      "希克定律",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").getAttribute("href"),
        "/zh/choice-reaction-time-test/",
      );
    }
    for (const query of [
      "rebuild the grid",
      "复原九宫格",
      "memory video challenge",
      "看图记忆视频挑战",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").first().getAttribute("href"),
        "/zh/5-second-memory-challenge/",
      );
    }
    for (const query of [
      "visual memory test",
      "picture memory game",
      "每日看图记忆挑战",
      "daily picture memory game",
      "memory quiz rss",
      "每日记忆小测",
      "memory game for two players",
      "双人看图记忆",
      "看图记忆",
      "九宫格",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").first().getAttribute("href"),
        "/zh/visual-memory-test/",
      );
    }
    for (const query of ["随机游戏转盘", "random game picker wheel", "printable brain break cards", "打印游戏卡", "离线课堂包", "offline classroom games"]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").getAttribute("href"),
        "/zh/random-game-picker/",
      );
    }
    await p.fill("#query", "＃５１３");
    assert.equal(
      await p.locator("#find-list a").getAttribute("href"),
      "/zh/visual-memory-test/#card/513",
    );
    await p.fill("#query", "#4294967296");
    assert.ok(await p.locator("#no-match").isVisible());
    await p.fill("#query", "never-transmit-query");
    assert.ok(await p.locator("#no-match").isVisible());
    for (const query of [
      "single file html games",
      "电脑离线",
      "games to play on a plane without wifi",
      "飞机上可以玩的手机游戏",
      "pocket",
      "github download",
    ]) {
      await p.fill("#query", query);
      assert.equal(await p.locator("#find-list a").count(), 1);
      assert.equal(
        await p.locator("#find-list a").evaluate((a) => a.pathname),
        "/zh/offline-games/",
      );
    }
    for (const query of ["disappearing timer", "消失的秒表", "5 秒后隐藏"]) {
      await p.fill("#query", query);
      assert.equal(await p.locator("#find-list a").evaluate((a) => a.pathname), "/zh/10-second-challenge/");
    }
    for (const query of ["pause at 10 seconds", "视频暂停", "10 秒暂停挑战"]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").evaluate((a) => a.pathname),
        "/zh/pause-at-10/",
      );
    }
    for (const query of [
      "round robin",
      "单循环赛程",
      "double round robin",
      "round robin standings table",
      "分享积分榜",
      "双循环赛程",
      "excel",
      "积分表模板",
      "brain break slides",
      "team building games ppt",
      "团建破冰游戏",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p
          .locator("#find-list a")
          .first()
          .evaluate((a) => a.pathname),
        "/zh/team-building-games/",
      );
    }
    for (const query of ["mouse double click test", "鼠标双击测试", "鼠标单击变双击", "middle button", "鼠标连点检测"]) {
      await p.fill("#query", query);
      assert.equal(await p.locator("#find-list a").getAttribute("href"),"/zh/mouse-double-click-test/");
    }
    for (const query of ["multi touch test","触屏测试","multitouch","full screen touch test","touch screen dead zone test","手机屏幕断触测试"]) {
      await p.fill("#query",query);
      assert.equal(await p.locator("#find-list a").getAttribute("href"),"/zh/multi-touch-test/");
    }
    for (const query of ["editable tournament bracket", "扫码续赛"]) {
      await p.fill("#query",query);
      assert.equal(await p.locator("#find-list a").evaluate(a=>a.pathname),"/zh/party-games/");
    }
    for (const query of ["keyboard rollover", "shift w space", "按住w空格没反应", "键盘冲突测试", "keyboard ghosting", "改键"]) {
      await p.fill("#query", query);
      assert.equal(
        await p
          .locator("#find-list a")
          .first()
          .evaluate((a) => a.pathname),
        query === "改键" ? "/zh/same-keyboard-games/" : "/zh/keyboard-ghosting-test/",
      );
    }
    for (const query of [
      "two player rhythm game",
      "双人默契游戏",
      "co-op music",
      "rhythm practice",
      "四拍循环练习",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").first().getAttribute("href"),
        "/zh/2-player-rhythm-game/",
      );
    }
    await p.fill("#query", "rhythm");
    await p.press("#query", "Enter");
    await p.waitForURL(base + "/zh/play/beat/");
    await p.click("#find");
    await p.waitForSelector("#find-list a");
    for (const query of [
      "100 clicks challenge",
      "100 次点击挑战",
      "spacebar counter 10 seconds",
      "60 second right click",
      "空格键计数器",
      "embed cps test",
      "嵌入手速测试",
      "2 player clicker battle",
      "双人手速赛",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p.locator("#find-list a").evaluate((a) => a.pathname),
        "/zh/cps-test/",
      );
    }
    await p.fill("#query", "cps");
    await p.click("#find-list a");
    await p.waitForURL(base + "/zh/cps-test/");
    await p.click("#language");
    await p.waitForURL(base + "/cps-test/");
    await ctx.setOffline(true);
    await p.keyboard.press("/");
    await p.waitForSelector("#find-list a");
    for (const query of [
      "reaction time tracker",
      "反应速度趋势",
      "auditory reaction time",
      "听觉反应",
      "视听对比",
      "reaction time experiment",
      "sound reaction",
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p
          .locator("#find-list a")
          .first()
          .evaluate((a) => a.pathname),
        "/reaction-time-test/",
      );
    }
    await p.fill("#query", "反应速度");
    await p.press("#query", "ArrowDown");
    await p.keyboard.press("Enter");
    await p.waitForURL(base + "/reaction-time-test/");
    await p.click("#find");
    await p.waitForSelector("#find-list a");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#finder", { state: "hidden" });
    await p.click("#measure");
    await p.waitForSelector("#reaction-pad");
    assert.deepEqual(errors, []);
    console.log(
      "320px header, 35 routes, local favorites, Chinese/English search, keyboard, offline handoff passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
