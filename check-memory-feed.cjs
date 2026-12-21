const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE || "http://127.0.0.1:18817";
(async () => {
  const b = await chromium.launch();
  const { boards, pictures } = await import("./public/picture-rules.js");
  try {
    for (const zh of [true, false]) {
      const p = await b.newPage({
        viewport: { width: 320, height: 740 },
        isMobile: true,
        hasTouch: true,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      const path = (zh ? "/zh/" : "/") + "visual-memory-test/";
      const url = base + path;
      const published = "https://game.chcbz.net" + path;
      await p.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (text) => (window.value = text) },
        }),
      );
      await p.goto(url);
      await p.click("#copy-memory-feed");
      assert.equal(
        await p.evaluate(() => window.value),
        published + "daily.rss",
      );
      assert.equal(
        await p.getAttribute('link[type="application/rss+xml"]', "href"),
        published + "daily.rss",
      );
      const items = await p.evaluate(async () => {
        const r = await fetch("daily.rss");
        if (
          !r.ok ||
          !r.headers.get("content-type").startsWith("application/rss+xml")
        )
          throw Error("RSS response");
        const xml = new DOMParser().parseFromString(
          await r.text(),
          "application/xml",
        );
        if (xml.querySelector("parsererror")) throw Error("Bad XML");
        return Array.from(xml.querySelectorAll("channel > item"), (item) => {
          const body = new DOMParser().parseFromString(
            item.querySelector("description").textContent,
            "text/html",
          );
          return {
            primary: item.querySelector("link").textContent,
            links: [...body.links].map((a) => a.href),
            rows: body.querySelectorAll("p")[1].innerHTML.split("<br>"),
          };
        });
      });
      assert.equal(items.length, 7);
      for (const { primary, links, rows } of items) {
        assert.equal(links.length, 4);
        assert.equal(links[3], primary);
        const { cells } = boards(100000000 + Number(primary.split("#pic/")[1]))[0];
        const labels = rows.flatMap((r) => r.split(" · "));
        assert.equal(labels.length, 9);
        cells.forEach((id, i) => {
          assert.ok(labels[i].startsWith(i + 1 + ". "));
          assert.ok(labels[i].endsWith(pictures[id][zh ? 1 : 0]));
        });
      }
      for (const link of items[0].links.slice(0, 3)) {
        assert.ok(link.startsWith(published + "#recall/"));
        const [, seed, slot] = link.split("#")[1].split("/");
        const { cells, asks } = boards(Number(seed))[0];
        await p.goto(url + new URL(link).hash);
        await p.waitForSelector("#grid button:nth-child(" + slot + ").picked");
        assert.equal(await p.locator("#grid svg").count(), 1);
        await p.locator("#grid button").nth(cells.indexOf(asks[1])).tap();
        await p.tap("#go");
        assert.equal(
          await p.locator("#grid .hit").count(),
          Number(slot) === cells.indexOf(asks[0]) + 1 ? 2 : 1,
        );
        await p.click("#play-daily");
        await p.waitForSelector("#memory.ready");
        assert.equal(p.url(), url);
        assert.equal(
          await p.innerText("#memory-week a:first-child strong"),
          "—",
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        path,
        "RSS XML, 7 boards, 3 warm-up options, scoring and daily handoff passed",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
