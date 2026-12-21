import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { boards, pictures } from "../public/picture-rules.js";
import { recall } from "../public/recall.js";
import { refresh } from "../refresh-daily.mjs";
import { round } from "../public/engine.js";
import { games } from "../public/catalog.js";
import { collections } from "../content.js";

test("daily feeds and static lineups track deployed daily rounds, not the build date", async (t) => {
  const root = mkdtempSync(tmpdir() + "/hugh-rss-");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync(process.execPath, ["build.js", root]);
  const read = (path) => readFileSync(root + path, "utf8");
  const deck = collections
    .find((c) => c.slug === "daily-challenge")
    .ids.split(" ");
  for (const today of ["2028-02-29", "2028-03-01", "2029-01-01"]) {
    await refresh(root, today);
    const sitemap = read("/sitemap.xml");
    assert.equal((sitemap.match(/<lastmod>/g) || []).length, 2);
    for (const base of ["/", "/zh/"]) {
      const path = base + "daily-challenge/";
      const page = "https://game.chcbz.net" + path;
      const feed = read(path + "daily.rss");
      const card = read(path + "lineup.svg");
      assert.doesNotMatch(
        card,
        /<script|<image|href=|onload=|<foreignObject|<style/i,
      );
      assert.doesNotMatch(read("/sw.js"), /lineup\.svg/);
      assert.ok(
        sitemap.includes(
          "<loc>" + page + "</loc><lastmod>" + today + "</lastmod>",
        ),
      );
      const html = read(path + "index.html");
      for (const shell of [html, read(base + "index.html")])
        assert.ok(
          shell.includes('type="application/rss+xml"') &&
            shell.includes(page + "daily.rss"),
        );
      const memoryPage =
        "https://game.chcbz.net" + base + "visual-memory-test/";
      const warmups = read(base + "visual-memory-test/daily.rss")
        .split("<item>")
        .slice(1);
      assert.equal(warmups.length, 7);
      const entries = feed.split("<item>").slice(1);
      assert.equal(entries.length, 7);
      entries.forEach((item, i) => {
        const iso = new Date(Date.parse(today) - 86400000 * i)
          .toISOString()
          .slice(0, 10);
        const seed = Number(iso.replaceAll("-", ""));
        const warmup = warmups[i];
        assert.ok(
          warmup.includes("<link>" + memoryPage + "#pic/" + seed + "</link>"),
        );
        assert.ok(item.includes(memoryPage + "#pic/" + seed));
        const guesses = Array.from(warmup.matchAll(/#recall\/\d+\/\d/g), (m) =>
          recall(m[0]),
        );
        assert.equal(guesses.length, 3);
        const options = new Set(guesses.map((o) => o.slot));
        assert.equal(options.size, 3);
        const quiz = seed + 100000000;
        const { cells, asks } = boards(quiz)[0];
        assert.ok(guesses.every((o) => o.seed === quiz));
        assert.ok(options.has(cells.indexOf(asks[0]) + 1));
        assert.ok(!options.has(cells.indexOf(asks[1]) + 1));
        cells.forEach((id, n) =>
          assert.ok(
            warmup.includes(n + 1 + ". ") &&
              warmup.includes(pictures[id][base === "/" ? 0 : 1]),
          ),
        );
        const link = page + "#v1/daily/2/" + seed;
        assert.ok(item.includes("<link>" + link + "</link>"));
        assert.ok(
          item.includes('<guid isPermaLink="true">' + link + "</guid>"),
        );
        const names = [0, 1, 2].map((turn) => {
          const id = round({ turn, seed }, null, deck).id;
          assert.ok(item.includes(base + "play/" + id + "/"));
          return games.find((g) => g[0] === id)[base === "/" ? 2 : 3];
        });
        const title = iso + " UTC · " + names.join(" → ");
        assert.ok(item.includes("<title>" + title + "</title>"));
        if (!i) {
          assert.ok(card.includes("Hugh Games · " + title + "</title>"));
          for (const name of names)
            assert.ok(card.includes(">" + name + "</text>"));
          assert.ok(
            html.includes("](" + page + "lineup.svg)](" + page + "#today)"),
          );
          assert.ok(
            html.includes('<strong id="today-lineup">' + title + "</strong>"),
          );
        }
      });
    }
    const inode = statSync(root + "/sitemap.xml").ino;
    await refresh(root, today);
    assert.equal(statSync(root + "/sitemap.xml").ino, inode);
  }
  // A broken template must not advance the other language or the sitemap.
  const old = read("/daily-challenge/daily.rss");
  writeFileSync(root + "/zh/daily-challenge/index.html", "missing");
  await assert.rejects(refresh(root, "2029-01-02"), /Missing daily template/);
  assert.equal(old, read("/daily-challenge/daily.rss"));
});
