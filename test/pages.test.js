import { createHash } from "node:crypto";
import { presetBadge } from "../public/badges.js";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { collections, tips } from "../content.js";
import { games } from "../public/catalog.js";
import { newMatch, round } from "../public/engine.js";
const dir = mkdtempSync(tmpdir() + "/hugh-check-");
after(() => rmSync(dir, { recursive: true, force: true }));
execFileSync(process.execPath, ["build.js", dir]);
const read = (p) => readFileSync(dir + p, "utf8");
test("embed is standalone, unindexed, and linked from both language editions", () => {
  for (const [file, slug] of [
    ["reaction-widget.html", "reaction-time-test"],
    ["cps-widget.html", "cps-test"],
    ["ten-widget.html", "10-second-challenge"],
  ]) {
    const widget = read("/" + file);
    assert.ok(widget.includes('name="robots" content="noindex"'));
    assert.ok(widget.includes("default-src 'none'"));
    assert.doesNotMatch(
      widget,
      /localStorage|document\.cookie|serviceWorker|postMessage|fetch\(|<script src/,
    );
    assert.ok(!read("/sitemap.xml").includes(file));
    for (const [root, lang] of [
      ["/", "en"],
      ["/zh/", "zh"],
    ]) {
      const page = read(root + slug + "/index.html");
      assert.ok(
        page.includes('src="https://game.chcbz.net/' + file + "#" + lang + '"'),
      );
      assert.ok(page.includes('id="copy-embed"'));
    }
  }
});
test("offline pack matches all published HTML, with localized home-screen shortcuts", () => {
  const pages = JSON.parse(read("/offline.json"));
  assert.equal(Object.keys(pages).length, 69);
  for (const [path, html] of Object.entries(pages)) {
    assert.equal(html, read(path + "index.html"));
    if (path !== "/classic/")
      assert.ok(
        html.includes(
          'rel="manifest" href="' +
            (path.startsWith("/zh/") ? "/zh/" : "/") +
            'app.json"',
        ),
      );
  }
  for (const base of ["/", "/zh/"]) {
    const manifest = JSON.parse(read(base + "app.json"));
    assert.equal(manifest.start_url, base);
    for (const item of manifest.shortcuts)
      assert.ok(pages[item.url] && item.url.startsWith(base));
    for (const icon of manifest.icons) {
      const png = readFileSync(dir + icon.src);
      assert.equal(
        icon.sizes,
        png.readUInt32BE(16) + "x" + png.readUInt32BE(20),
      );
    }
  }
});
test("unique titles, valid language pairs, metadata, real game links and covers", () => {
  const paths = [...read("/sitemap.xml").matchAll(/<loc>([^<]+)/g)].map(
    (x) => new URL(x[1]).pathname,
  );
  assert.equal(new Set(paths).size, 64);
  const titles = new Set(),
    covers = new Set();
  for (const p of paths) {
    const html = read(p + "index.html");
    const url = "https://game.chcbz.net" + p;
    const meta = JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1]);
    assert.equal(meta.url, url);
    if (p === "/") {
      assert.equal(meta.isPartOf.name, "Hugh Games");
      assert.equal(meta.isPartOf.url, url);
    }
    assert.ok(
      html.includes(
        'property="og:locale" content="' +
          (p.startsWith("/zh/") ? "zh_CN" : "en_US") +
          '"',
      ),
    );
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(
      html.includes('property="og:image" content="' + meta.image + '"'),
    );
    const img = readFileSync(dir + new URL(meta.image).pathname);
    assert.equal(img.readUInt32BE(16), 1200);
    assert.equal(img.readUInt32BE(20), 630);
    covers.add(meta.image);
    titles.add(html.match(/<title>([^<]+)/)[1]);
    for (const link of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g))
      assert.ok(
        paths.includes(link[1]) ||
          (p.endsWith("/keyboard-ghosting-test/") &&
            link[1] === (p.startsWith("/zh/") ? "/zh/" : "/") + "cps-test/#cps/10/space/60" &&
            read(link[1].split("#")[0] + "index.html").includes('data-pace="#cps/10/space/60"')) ||
          (p.endsWith("/embed-games/") &&
            link[1] ===
              presetBadge("ten", p.startsWith("/zh/") ? "zh" : "en").href &&
            paths.includes(link[1].split("#")[0])) ||
          ["pause-at-10/", "5-second-memory-challenge/"].some(
            (slug) => link[1] === (p.startsWith("/zh/") ? "/zh/" : "/") + slug,
          ) ||
          (paths.includes(link[1].split("#")[0]) &&
            /^\/(zh\/)?(random-game-picker\/#cards|embed-games\/#memory-gif|2-player-rhythm-game\/#compose|10-second-challenge\/#(blind3|pause|half)|visual-memory-test\/#(pair|worksheet)|choice-reaction-time-test\/#experiment|reaction-time-test\/#compare|cps-test\/#hundred|team-building-games\/#break|play\/[a-z]+\/#quiz)$/.test(
              link[1],
            ) &&
            read(link[1].split("#")[0] + "index.html").includes(
              'id="' + link[1].split("#")[1] + '"',
            )) ||
          (link[1] ===
            (p.startsWith("/zh/") ? "/zh/" : "/") + "cps-test/#battle/5" &&
            read(link[1].split("#")[0] + "index.html").includes(
              'id="battle"',
            )) ||
          (p.endsWith("/visual-memory-test/") &&
            link[1] ===
              "/print/memory-" +
                (p.startsWith("/zh/") ? "zh" : "en") +
                ".pdf" &&
            new URL(meta.associatedMedia[1].contentUrl).pathname === link[1] &&
            meta.associatedMedia[1].encodingFormat === "application/pdf" &&
            read(link[1]).startsWith("%PDF-")) ||
          (p.endsWith("/random-game-picker/") &&
            link[1] === "/print/game-cards-" + (p.startsWith("/zh/") ? "zh" : "en") + ".pdf" &&
            new URL(meta.associatedMedia[1].contentUrl).pathname === link[1] &&
            meta.associatedMedia[1].encodingFormat === "application/pdf" &&
            read(link[1]).startsWith("%PDF-")) ||
          (p.endsWith("/choice-reaction-time-test/") &&
            link[1] ===
              "/print/choice-lab-" +
                (p.startsWith("/zh/") ? "zh" : "en") +
                ".pdf" &&
            new URL(meta.associatedMedia.contentUrl).pathname === link[1] &&
            read(link[1]).startsWith("%PDF-")) ||
          (p.endsWith("/reaction-time-test/") &&
            link[1] ===
              "/print/reaction-lab-" +
                (p.startsWith("/zh/") ? "zh" : "en") +
                ".pdf" &&
            new URL(meta.associatedMedia.contentUrl).pathname === link[1] &&
            read(link[1]).startsWith("%PDF-")) ||
          (p.endsWith("/team-building-games/") &&
            ["/print/round-robin-","/print/double-round-robin-"].some((prefix,i)=>
              link[1]===prefix+(p.startsWith("/zh/")?"zh":"en")+".xlsx" &&
              new URL(meta.associatedMedia[i].contentUrl).pathname===link[1]) &&
            read(link[1]).startsWith("PK")) ||
          (p.endsWith("/team-building-games/") &&
            /^\/print\/team-break-(en|zh)\.(pptx|pdf)$/.test(link[1]) &&
            meta.associatedMedia
              .slice(1)
              .some((m) => new URL(m.contentUrl).pathname === link[1]) &&
            read(link[1]).startsWith(
              link[1].endsWith(".pdf") ? "%PDF-" : "PK",
            )) ||
          (p.endsWith("/party-games/") &&
            /^\/print\/brackets-(en|zh)\.pdf(#page=[1-6])?$/.test(link[1]) &&
            new URL(meta.associatedMedia.contentUrl).pathname ===
              link[1].split("#")[0]) ||
          link[1] === "/classic/" ||
          (meta.video && link[1] === new URL(meta.video.contentUrl).pathname),
        link[1],
      );
    const slug = p.replace(/^\/zh\//, "/");
    for (const [lang, root] of [
      ["en", ""],
      ["zh-CN", "/zh"],
      ["x-default", ""],
    ])
      assert.ok(
        html.includes(
          'hreflang="' +
            lang +
            '" href="https://game.chcbz.net' +
            root +
            slug +
            '"',
        ),
      );
  }
  assert.equal(titles.size, 64);
  assert.equal(covers.size, 64);
});
test("each preset is reproducible, playable and has a distinct game set", () => {
  const ids = games.map(([id]) => id);
  assert.ok(ids.every((id) => tips[id].length === 4));
  const sets = new Set();
  for (const c of collections) {
    const deck = c.ids.split(" ");
    assert.ok(deck.every((id) => ids.includes(id)));
    sets.add(deck.slice().sort().join(","));
    const m = newMatch(c.modes[0], 4, 690);
    const sample = deck.map((_, turn) => round({ ...m, turn }, null, deck).id);
    assert.deepEqual(sample.slice().sort(), deck.slice().sort());
    assert.equal(round(m, null, deck).id, sample[0]);
  }
  assert.equal(sets.size, collections.length);
});
test("hero priority and module hints match the active tool only", () => {
  for (const path of Object.keys(JSON.parse(read("/offline.json")))) {
    if (
      path === "/classic/" ||
      path.endsWith("/pause-at-10/") ||
      path.endsWith("/5-second-memory-challenge/")
    )
      continue;
    const html = read(path + "index.html");
    if (path.endsWith("/mouse-double-click-test/")) {
      assert.ok(html.includes('rel="modulepreload" href="/mouse-rules.js"'));
      assert.ok(html.includes('src="/mouse.js"'));
      assert.ok(html.includes('id="mouse-pad"'));
      assert.ok(!html.includes('src="/counts.js"'));
      continue;
    }
    if (path.endsWith("/multi-touch-test/")) {
      assert.ok(html.includes('rel="modulepreload" href="/touch-rules.js"'));
      assert.ok(html.includes('src="/touch.js"'));
      assert.equal((html.match(/<span><\/span>/g)||[]).length,24);
      continue;
    }
    if (path.endsWith("/keyboard-ghosting-test/")) {
      assert.ok(html.includes('rel="modulepreload" href="/rollover-rules.js"'));
      assert.ok(html.includes('src="/rollover.js"'));
      assert.equal((html.match(/data-code=/g)||[]).length,43);
      continue;
    }
    if (path.endsWith("/2-player-rhythm-game/")) {
      assert.ok(html.includes('rel="modulepreload" href="/duet-rules.js"'));
      assert.ok(html.includes('src="/duet.js"'));
      continue;
    }
    if (path.endsWith("/visual-memory-test/")) {
      assert.ok(html.includes('rel="modulepreload" href="/picture-rules.js"'));
      assert.ok(html.includes('src="/pictures.js"'));
      continue;
    }
    if (path.endsWith("/choice-reaction-time-test/")) {
      assert.ok(html.includes('rel="modulepreload" href="/choice-rules.js"'));
      assert.ok(html.includes('src="/choice.js"'));
      continue;
    }
    if (path.endsWith("/random-game-picker/")) {
      assert.ok(html.includes('rel="modulepreload" href="/wheel.js"'));
      assert.ok(html.includes('src="/picker.js"'));
      assert.equal(html.match(/type="checkbox"/g).length, 12);
      continue;
    }
    if (path.endsWith("/embed-games/")) {
      assert.ok(html.includes('rel="modulepreload" href="/widget-code.js"'));
      assert.ok(html.includes('src="/builder.js"'));
      assert.ok(!html.includes('src="/arena.js"'));
      continue;
    }
    assert.match(html, /<img class="duo" fetchpriority="high"/);
    const preloads = [
      ...html.matchAll(/rel="modulepreload" href="\/(\w+)\.js"/g),
    ].map((m) => m[1]);
    const expected = ["counts", "engine", "catalog", "keys", "pull"];
    if (path.endsWith("/reaction-time-test/")) expected.push("reaction");
    if (path.endsWith("/10-second-challenge/")) expected.push("ten");
    if (path.endsWith("/daily-challenge/")) expected.push("daily");
    if (path.endsWith("/cps-test/")) expected.push("cps");
    assert.deepEqual(preloads, expected, path);
  }
});

test("the printable numbers and classroom download match in both languages", () => {
  const zip = "https://github.com/chcbz/game/releases/download/cards-v1/hugh-game-cards.zip";
  for (const root of ["/", "/zh/"]) {
    const html = read(root + "random-game-picker/index.html");
    assert.ok(read(root+"offline-games/index.html").includes('href="'+root+'random-game-picker/#cards"'));
    const media = JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1]).associatedMedia;
    assert.equal(media[2].contentUrl, zip);
    assert.equal(media[2].encodingFormat, "application/zip");
    assert.ok(html.includes('id="cards-zip" href="'+zip+'"'));
    for (const [i,game] of games.entries()) {
      assert.ok(html.includes('href="'+root+'play/'+game[0]+'/">№ '+String(i+1).padStart(2,"0")+' · '+game[root==="/"?2:3]));
    }
  }
});

test("both offline guides point to the same versioned desktop download", () => {
  for (const path of ["/offline-games/", "/zh/offline-games/"]) {
    const html = read(path + "index.html");
    assert.ok(html.includes('id="pocket"'));
    const [app, archive] = JSON.parse(
      html.match(/application\/ld\+json">([^<]+)/)[1],
    ).associatedMedia;
    assert.equal(app.version, "3");
    assert.equal(archive.version, "3");
    assert.equal(archive.encodingFormat, "application/zip");
    assert.equal(
      archive.contentUrl,
      "https://github.com/chcbz/game/releases/download/pocket-v3/hugh-games-party.zip",
    );
    assert.ok(
      html.includes('id="party-zip" href="' + archive.contentUrl + '"'),
    );
    assert.ok(html.includes("play/tug/#pull/9-7-6-5-3"));
    assert.ok(html.includes('href="' + app.contentUrl + '"'));
    assert.ok(html.includes("/party-games/#v1/cup/5/513"));
    assert.ok(
      html.includes(
        'href="https://github.com/chcbz/game/releases/download/pocket-v3/hugh-games.html"',
      ),
    );
  }
});

test("pause clips are localized, downloadable and never precached", () => {
  for (const [root, lang] of [
    ["/", "en"],
    ["/zh/", "zh"],
  ]) {
    const html = read(root + "10-second-challenge/index.html");
    const { video } = JSON.parse(
      html.match(/application\/ld\+json">([^<]+)/)[1],
    );
    const src = "/pause/" + lang + ".mp4";
    assert.equal(video.contentUrl, "https://game.chcbz.net" + src);
    assert.equal(video.duration, "PT15S");
    assert.equal(
      video.thumbnailUrl,
      "https://game.chcbz.net/pause/" + lang + ".jpg",
    );
    assert.ok(html.includes('href="' + src + '" download'));
    assert.ok(html.includes('src="' + src + '"'));
    assert.ok(html.includes('preload="none"'));
    assert.equal(
      readFileSync(dir + src)
        .subarray(4, 8)
        .toString(),
      "ftyp",
    );
    assert.equal(
      readFileSync(dir + "/pause/" + lang + ".jpg").readUInt16BE(0),
      0xffd8,
    );
  }
  assert.doesNotMatch(read("/sw.js"), /\.mp4|\.jpg/);
});
test("video sitemap points to standalone localized watch pages", () => {
  const map = read("/video-sitemap.xml");
  const origin = "https://game.chcbz.net";
  assert.ok(
    read("/robots.txt").includes("Sitemap: " + origin + "/video-sitemap.xml"),
  );
  const entries = map.match(/<url>.*?<\/url>/gs);
  assert.equal(entries.length, 4);
  for (const [slug, game, seconds] of [
    ["pause-at-10/", "10-second-challenge/", 15],
    ["5-second-memory-challenge/", "visual-memory-test/", 13],
  ])
    for (const base of ["/", "/zh/"]) {
      const path = base + slug;
      const html = read(path + "index.html");
      const v = JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1]);
      const row = entries.find((x) =>
        x.includes("<loc>" + origin + path + "</loc>"),
      );
      assert.equal(v["@type"], "VideoObject");
      assert.equal(v.url, origin + path);
      assert.equal(v.duration, "PT" + seconds + "S");
      assert.ok(
        row.includes("<video:duration>" + seconds + "</video:duration>"),
      );
      assert.ok(html.includes('rel="canonical" href="' + v.url + '"'));
      for (const [lang, root] of [
        ["en", "/"],
        ["zh-CN", "/zh/"],
        ["x-default", "/"],
      ])
        assert.ok(
          html.includes(
            'hreflang="' + lang + '" href="' + origin + root + slug + '"',
          ),
        );
      for (const value of [v.contentUrl, v.thumbnailUrl, v.description, v.name])
        assert.ok(row.includes(value));
      assert.ok(
        html.includes('poster="' + new URL(v.thumbnailUrl).pathname + '"'),
      );
      assert.ok(html.includes('src="' + new URL(v.contentUrl).pathname + '"'));
      for (const src of [base, base + game])
        assert.ok(read(src + "index.html").includes('href="' + path + '"'));
      assert.match(html, /<main><section>\s*<video controls/);
    }
});

test("classroom file is linked in each language alongside the online group controls", () => {
  for (const base of ["/", "/zh/"]) {
    const link =
      "https://github.com/chcbz/game/releases/download/reaction-lab-v1/hugh-reaction-lab.html";
    const html = read(base + "reaction-time-test/index.html");
    assert.ok(html.includes(link));
    assert.ok(read(base + "offline-games/index.html").includes(link));
    for (const id of [
      "group-csv",
      "group-undo",
      "group-clear",
      "group-summary",
    ])
      assert.ok(html.includes('id="' + id + '"'));
  }
});

test("localized game stills are visible, unique and mapped to the right question and sitemap URL", () => {
  const map = read("/sitemap.xml");
  assert.ok(
    map.includes(
      'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"',
    ),
  );
  const entries = [
    ...map.matchAll(
      /<url><loc>([^<]+)<\/loc><image:image><image:loc>([^<]+)<\/image:loc><\/image:image><\/url>/g,
    ),
  ];
  assert.equal(entries.length, games.length * 2 + 6);
  assert.equal(new Set(entries.map((m) => m[2])).size, 30);
  const questions = new Set();
  for (const [, url, shot] of entries) {
    const path = new URL(url).pathname;
    const league = path.endsWith("/team-building-games/");
    const deck = path.endsWith("/random-game-picker/");
    if (deck || league || path.endsWith("/visual-memory-test/")) {
      const html = read(path + "index.html");
      const meta = JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1]);
      const image =
        "/rounds/" + (path.startsWith("/zh/") ? "zh" : "en") + (league ? "-standings.png" : deck ? "-deck.png" : "-memory.png");
      assert.equal(shot, "https://game.chcbz.net" + image);
      assert.equal(meta.associatedMedia[league ? 4 : 0].contentUrl, shot);
      assert.ok(
        html.includes(
          'src="' + image + '" alt="' + meta.associatedMedia[league ? 4 : 0].caption + '"',
        ),
      );
      const png = readFileSync(dir + image);
      const media = meta.associatedMedia[league ? 4 : 0];
      assert.equal(png.readUInt32BE(16), deck ? 1050 : 1080);
      assert.equal(png.readUInt32BE(20), deck ? 1011 : 1350);
      assert.equal(media.width, png.readUInt32BE(16));
      assert.equal(media.height, png.readUInt32BE(20));
      assert.ok(!read("/sw.js").includes(image));
      continue;
    }
    const [, locale, id] = path.match(/^\/(zh\/)?play\/([a-z]+)\/$/);
    assert.equal(
      shot,
      "https://game.chcbz.net/rounds/" +
        (locale ? "zh" : "en") +
        "-" +
        id +
        ".png",
    );
    const html = read(path + "index.html");
    const meta = JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1]);
    assert.equal(meta.screenshot.contentUrl, shot);
    const image = new URL(shot).pathname;
    assert.ok(html.includes('src="' + image + '"'));
    assert.ok(html.includes('alt="' + meta.screenshot.caption + '"'));
    const png = readFileSync(dir + image);
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.ok(!read("/sw.js").includes(image));
    questions.add(html.match(/id="quiz-title">([^<]+)/)[1]);
    assert.equal(html.match(/data-correct="true"/g).length, 1);
    assert.equal(html.match(/data-correct="false"/g).length, 1);
  }
  assert.equal(questions.size, 24);
});

test("crawler allowlist covers every published sitemap route without queries", () => {
  const config = readFileSync("deploy/game.chcbz.net.conf", "utf8");
  const line = config
    .split("\n")
    .find((s) => s.includes("(?<hugh_public_path>"));
  const rule = new RegExp(JSON.parse(line.trim().split(" ")[0]).slice(1));
  for (const map of ["/sitemap.xml", "/video-sitemap.xml"]) {
    for (const [, url] of read(map).matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const path = new URL(url).pathname;
      assert.equal(
        rule.exec(path + "?ignored=1")?.groups.hugh_public_path,
        path,
      );
      assert.equal(rule.exec(path + "private/"), null);
    }
  }
});

test("homepage shortcuts preserve game links and ItemList order", () => {
  for (const root of ["/", "/zh/"]) {
    const page = read(root + "index.html");
    const schema = JSON.parse(
      page.match(/application\/ld\+json">(.+?)<\/script>/)[1],
    );
    const links = [
      ...page.matchAll(/<article data-card="[^"]+"><a href="([^"]+)"/g),
    ].map((m) => m[1]);
    assert.deepEqual(
      links,
      games.map(([id]) => root + "play/" + id + "/"),
    );
    assert.deepEqual(
      schema.mainEntity.itemListElement.map((x) => x.url),
      links.map((url) => "https://game.chcbz.net" + url),
    );
    for (const mode of ["duel", "solo"])
      assert.equal(
        page.split('data-quick="' + mode + '"').length - 1,
        games.length,
      );
    assert.deepEqual(
      schema.mainEntity.itemListElement.map((x) => x.name),
      games.map((g) => g[root === "/" ? 2 : 3]),
    );
    assert.equal(page.split('id="games"').length, 2);
  }
});

test("memory video previews are opt-in, downloadable and match localized VideoObject metadata", () => {
  for (const [base, lang] of [
    ["/", "en"],
    ["/zh/", "zh"],
  ]) {
    const html = read(base + "visual-memory-test/index.html");
    const { video } = JSON.parse(
      html.match(/application\/ld\+json">([^<]+)/)[1],
    );
    const src = "/memory/" + lang;
    assert.equal(video.contentUrl, "https://game.chcbz.net" + src + ".mp4");
    assert.equal(video.thumbnailUrl, "https://game.chcbz.net" + src + ".jpg");
    assert.equal(video.duration, "PT13S");
    assert.ok(html.includes('href="' + src + '.mp4" download'));
    assert.ok(html.includes('poster="' + src + '.jpg" src="' + src + '.mp4"'));
    assert.match(html, /<video id="memory-video"[^>]*preload="none"/);
    assert.equal(
      readFileSync(dir + src + ".mp4")
        .subarray(4, 8)
        .toString(),
      "ftyp",
    );
    assert.equal(readFileSync(dir + src + ".jpg").readUInt16BE(0), 0xffd8);
    assert.ok(!read("/sw.js").includes(src + ".mp4"));
  }
});

test("duet HTML kit is precached, bilingual and has no external assets", () => {
  const kit = read("/duet-kit.txt");
  assert.ok(read("/sw.js").includes('"/duet-kit.txt"'));
  assert.equal(kit.split('data-start="auto"').length, 2);
  assert.doesNotMatch(kit, /hugh-counts|\/_counts\/|fetch\(|serviceWorker/);
  assert.ok(kit.includes("default-src 'none'"));
  assert.doesNotMatch(kit, /<script src=|<link rel="stylesheet"|<img src=/);
  for (const lang of ["en", "zh"]) {
    const base = lang === "en" ? "/" : "/zh/";
    assert.ok(kit.includes('<template id="' + lang + '">'));
    assert.ok(kit.includes('href="https://game.chcbz.net' + base + '2-player-rhythm-game/"'));
    assert.ok(read(base + "2-player-rhythm-game/index.html").includes('id="save-duet"'));
  }
});

test("offline assets match published modules, styles, icons and integrity manifest", () => {
  const text = JSON.parse(read("/offline-assets.json"));
  const manifest = JSON.parse(
    read("/sw.js").split("\n")[0].split("digests}=")[1].slice(0, -1),
  );
  assert.deepEqual(manifest.assets, Object.keys(text));
  assert.equal(manifest.bundle, "/offline-assets.json");
  assert.deepEqual(Object.keys(manifest.digests).sort(), [
    "/app-192.png",
    "/app-512.png",
    "/offline-assets.json",
    "/offline.json",
  ]);
  for (const [path, integrity] of Object.entries(manifest.digests))
    assert.equal(
      integrity,
      "sha256-" +
        createHash("sha256")
          .update(readFileSync(dir + path))
          .digest("base64"),
    );
  for (const [path, body] of Object.entries(text)) {
    assert.equal(body, read(path));
    assert.doesNotMatch(
      path,
      /lineup\.svg|\/sw\.js|\/rounds\/|\/covers\/|\.mp4|\.gif/,
    );
  }
  for (const page of Object.values(JSON.parse(read("/offline.json")))) {
    for (const match of page.matchAll(
      /(?:href|src)="(\/[^"]+\.(?:js|css|svg))"/g,
    )) {
      if (!match[1].endsWith("/lineup.svg"))
        assert.ok(Object.hasOwn(text, match[1]), match[1]);
    }
  }
});
