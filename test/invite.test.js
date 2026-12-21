import test from "node:test";
import assert from "node:assert/strict";
import { games } from "../public/catalog.js";
import { collections } from "../content.js";
import { inviteRoutes, parseInvite } from "../portal/invite.js";
import { round } from "../public/engine.js";
const routes = inviteRoutes(games, collections);
const site = "https://game.chcbz.net/";
test("Pocket accepts both languages of all public match pages and preserves round order", () => {
  assert.equal(Object.keys(routes).length, 24);
  for (const [path, route] of Object.entries(routes)) {
    for (const prefix of [site, site + "zh/"]) {
      for (const mode of route.modes) {
        const n = ["relay", "cup"].includes(mode) ? 5 : 2;
        const url = prefix + path + "#v1/" + mode + "/" + n + "/4294967295";
        const item = parseInvite("Hugh Games 2:1\n" + url, routes, true);
        assert.equal(item.page, prefix + path);
        assert.equal(item.seed, 4294967295);
        assert.equal(item.n, n);
        assert.equal(item.mode, mode);
        const fixed = games.find((g) => "play/" + g[0] + "/" === path)?.[0];
        const ids = collections
          .find((c) => c.slug + "/" === path)
          ?.ids.split(" ");
        for (let turn = 0; turn < 12; turn++) {
          const m = { seed: item.seed, turn };
          assert.deepEqual(
            round(m, item.fixed, item.deck),
            round(m, fixed, ids),
          );
        }
      }
    }
  }
});
test("Only a single official, supported match may be imported", () => {
  const ok = site + "#v1/duel/2/0";
  assert.equal(parseInvite(ok, routes, false).seed, 0);
  for (const text of [
    ok + " " + ok,
    ok.replace("net", "net.example"),
    ok.replace("net", "net@example.com"),
    "file:///game.html#v1/duel/2/0",
    site + "#v1/cup/2/19",
    site + "#v1/solo/3/2",
    site + "#v1/duel/2/4294967296",
    site + "play/flash/#v1/relay/4/14",
    site + "party-games/#v1/solo/2/14",
    site + "reaction-time-test/#rt5/300",
    site + "unknown/#v1/duel/2/2",
    ok + "?extra",
    site + "#v1/duel/2/1.5",
    "x".repeat(1024) + ok,
  ]) {
    assert.equal(parseInvite(text, routes, true), null, text);
  }
});
test("Portable daily cards and bounded five-second pace links work in either language", () => {
  for (const prefix of [site, site + "zh/"]) {
    const daily = parseInvite(prefix + "daily-challenge/#today", routes, true);
    assert.equal(daily.mode, "daily");
    assert.equal(
      daily.seed,
      +new Date().toISOString().slice(0, 10).replaceAll("-", ""),
    );
    assert.equal(daily.deck.length, 12);
    const item = parseInvite(
      "Beat my pace!\n" + prefix + "play/tug/#pull/9-0-8-4-5",
      routes,
      true,
    );
    assert.deepEqual(item.pull, [9, 0, 8, 4, 5]);
    assert.equal(item.fixed, "tug");
    assert.equal(item.name, "能量拔河");
    for (const path of [
      "play/tug/#today",
      "play/tug/#pull/9-8-3-4-100",
      "play/tug/#pull/0-0-0-0-0",
      "play/tug/#pull/1-2-3-4-5?x",
      "daily-challenge/#pull/9-0-8-4-5",
      "play/flash/#pull/1-2-3-4-5",
    ])
      assert.equal(parseInvite(prefix + path, routes, false), null);
  }
});

test("scored daily links only allow calendar dates, daily routes and final scores", () => {
  const page = site + "daily-challenge/";
  const path = "#v1/daily/2/20240229/";
  for (const result of ["2-0", "2-1", "1-2", "0-2"]) {
    const item = parseInvite(page + path + result, routes, false);
    assert.equal(item.seed, 20240229);
    assert.deepEqual(item.target, result.split("-").map(Number));
    assert.equal(item.deck.length, 12);
  }
  for (const value of [
    site + path + "2-1",
    page + path + "1-1",
    page + path + "2-2",
    page + path + "3-2",
    page + path + "2-1/0",
    page + path + "2-1?more",
    page + "#v1/daily/2/20250229/2-1",
    page + "#v1/daily/2/20241301/2-1",
    page + "#v1/duel/2/20240229/2-1",
  ])
    assert.equal(parseInvite(value, routes, true), null, value);
});
