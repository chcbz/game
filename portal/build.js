// Standalone HTML5 game for hosts that serve ZIP contents under an unknown subpath.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  utimesSync,
  chmodSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { games, modes } from "../public/catalog.js";
import { inviteRoutes } from "./invite.js";
import { tips, collections } from "../content.js";
const out = "portal-out";
mkdirSync(out, { recursive: true });
const files = new Map();
for (const asset of [
  "arena.js",
  "keys.js",
  "pull.js",
  "clip.js",
  "bracket.js",
  "sheet.js",
  "catalog.js",
  "engine.js",
  "arena.css",
  "arena.svg",
  "duo.svg",
  "qr.js",
  "qr-code.js",
]) {
  files.set(asset, readFileSync("public/" + asset));
}
// No analytics, service workers, third-party embeds or external resource dependencies.
files.set(
  "counts.js",
  "export const allowed=false; export function consent(){} export function count(){}",
);
files.set("reaction.js", "export function installTest(){}");
files.set("portal.css", readFileSync("portal/portal.css"));
// Both portable builds use the same entry point. Flatten the source import
// because game modules and the invite parser are siblings in the ZIP.
files.set(
  "invite.js",
  readFileSync("portal/invite.js", "utf8").replace(
    '"../public/pull.js"',
    '"./pull.js"',
  ),
);
files.set(
  "welcome.js",
  `import {start} from "./arena.js";
import {installImport} from "./invite.js";
import {modes} from "./catalog.js";
installImport(${JSON.stringify(inviteRoutes(games, collections))},document.documentElement.lang==="zh-CN",modes,start);`,
);
const route = (zh, id) =>
  id ? (zh ? "zh-" : "en-") + id + ".html" : zh ? "zh.html" : "index.html";
for (const zh of [false, true]) {
  const L = (en, cn) => (zh ? cn : en);
  const main = route(zh);
  for (const item of [null, ...games]) {
    const id = item?.[0] || "";
    const title = item ? L(item[2], item[3]) : L("Party Arena", "聚会擂台");
    const page = (zh ? "/zh/" : "/") + (id ? "play/" + id + "/" : "");
    const list = games
      .filter((g) => g !== item)
      .map(
        ([k, icon, en, cn]) =>
          `<article data-card="${k}"><a href="${route(zh, k)}"><b class="symbol">${icon}</b><strong>${L(en, cn)}</strong></a><button class="fav" aria-label="${L("Favorite", "收藏")} ${L(en, cn)}" aria-pressed="false">♡</button></article>`,
      )
      .join("");
    const events = ["relay", "cup", "daily"]
      .map(
        (key, i) =>
          `<button data-mode="${key}"><span aria-hidden="true">${["↻", "♛", "☀"][i]}</span><div><strong>${L(...modes[key].slice(0, 2))}</strong><small>${L(...modes[key].slice(2))}</small></div></button>`,
      )
      .join("");
    files.set(
      route(zh, id),
      `<!doctype html><html lang="${zh ? "zh-CN" : "en"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>Hugh Games · ${title}</title>
<link rel="icon" href="arena.svg"><link rel="stylesheet" href="arena.css"><link rel="stylesheet" href="portal.css"><script type="module" src="${id ? "arena" : "welcome"}.js"></script></head>
<body data-portable="${page}" data-game="${id}">
<header><a class="logo" href="${main}"><img src="arena.svg" width="32" height="32" alt="">Hugh <span>Games</span></a>
<nav><a href="${id ? main : "#games"}">${L("Games", "游戏")}</a><button id="stats">${L("My stats", "我的记录")}</button><a id="language" href="${route(!zh, id)}">${L("中文", "EN")}</a></nav></header>
<main><section class="hero"><div class="copy">
<div class="tag">${L("ONE DEVICE  /  ", "一台设备  /  ")}${id ? "1–2" : "1–8"} ${L("PLAYERS", "人")}</div>
<h1>${title}</h1>
<p>${item ? L(item[4], item[5]) : L("One key each. Twelve mini-games. First to two wins.", "每人一个键，12 款小游戏，先赢两局获胜。")}</p>
<div class="actions"><button class="btn dark" data-mode="duel">${L("Play 2P", "双人开战")} ↗</button><button class="btn" data-mode="solo">${L("vs CPU", "人机练习")} ↗</button></div>
<div class="hint">${L("Tap your side or press", "点击各自一侧或按")} <kbd>A</kbd> + <kbd>L</kbd></div></div>
<img class="duo" alt="" src="duo.svg" width="520" height="340"></section>
${item ? `<div class="info"><p>${L(...tips[id].slice(2))}</p><a href="${main}">← ${L("All party modes", "全部派对模式")}</a></div>` : `<section class="modes">${events}</section>`}
<div class="title" id="games"><h2>${L("Pick a game", "自选游戏")}</h2><button id="filter" aria-pressed="false">♡ ${L("Favorites", "我的收藏")}</button></div>
<section class="cards">${list}</section><p hidden id="empty">${L("Tap a heart to save a favorite.", "点击爱心收藏游戏。")}</p>
<div class="tools"><button id="audio" aria-pressed="false"></button><button id="send">${L("Share web version", "分享网页版")} ↗</button><output id="copied"></output></div></main>
<footer><span>${L("Challenges open on game.chcbz.net. Saves depend on browser storage.", "分享挑战在官网打开，记录取决于浏览器存储权限。")}</span><a href="https://game.chcbz.net${page}" target="_blank" rel="noopener noreferrer">${L("Website", "官网")} ↗</a></footer>
<dialog id="panel" aria-label="${title}"></dialog></body></html>`,
    );
  }
}
// A fixed DOS timestamp, file permissions and timezone make identical builds
// byte-comparable without embedding the host's local clock or umask.
for (const [name, data] of files) {
  const path = out + "/" + name;
  writeFileSync(path, data);
  chmodSync(path, 0o644);
  utimesSync(path, 946684800, 946684800);
}
const archive = "hugh-games-party.zip";
const zip = execFileSync(
  "zip",
  ["-X", "-q", "-9", "-", ...[...files.keys()].sort()],
  { cwd: out, env: { ...process.env, TZ: "UTC" } },
);
writeFileSync(out + "/" + archive, zip);
console.log(archive, files.size, "files,", zip.length, "bytes");
