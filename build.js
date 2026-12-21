import {
  cpSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { games, modes } from "./public/catalog.js";
const origin = "https://game.chcbz.net",
  urls = [];
const out = process.argv[2] || "dist";
mkdirSync(out, { recursive: true });
cpSync("public", out, { recursive: true });
function put(path, text) {
  writeFileSync(out + "/" + path, text);
}
for (const zh of [false, true]) {
  const L = (en, cn) => (zh ? cn : en),
    base = zh ? "/zh/" : "/",
    lang = zh ? "zh-CN" : "en";
  for (const item of [null, ...games]) {
    const slug = item ? "play/" + item[0] + "/" : "",
      path = base + slug;
    const title = item
      ? L(item[2] + " – Play with a friend", item[3] + " · 双人同屏游戏")
      : L(
          "Party Arena – Two player games on one device",
          "聚会擂台 · 双人同屏小游戏",
        );
    const desc = item
      ? L(item[4], item[5])
      : L(
          "Play 12 free two-player mini games on one phone or keyboard. Take on the CPU, pass the phone or run a knockout cup for up to eight.",
          "一部手机或一副键盘，12 款免费双人小游戏，免下载、免注册。支持人机、轮换擂台和最多 8 人的淘汰赛。",
        );
    urls.push(origin + path);
    mkdirSync(out + path, { recursive: true });
    const action = (mode, label, cl = "") =>
      `<button class="btn ${cl}" data-mode="${mode}">${label} <span aria-hidden="true">↗</span></button>`;
    const cards = games
      .filter((g) => g !== item)
      .map(
        (g) =>
          `<article data-card="${g[0]}"><a href="${base}play/${g[0]}/"><b class="symbol">${g[1]}</b><strong>${L(g[2], g[3])}</strong><small>${L(g[4], g[5])}</small></a><button class="fav" aria-label="${L("Favorite", "收藏")} ${L(g[2], g[3])}" aria-pressed="false">♡</button></article>`,
      )
      .join("");
    put(
      path + "index.html",
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title} | CHCBZ Games</title>
 <meta name="description" content="${desc}"><meta name="theme-color" content="#fffaf1"><meta name="robots" content="max-image-preview:large">
 <link rel="canonical" href="${origin + path}"><link rel="alternate" hreflang="en" href="${origin}/${slug}"><link rel="alternate" hreflang="zh-CN" href="${origin}/zh/${slug}"><link rel="alternate" hreflang="x-default" href="${origin}/${slug}">
 <link rel="icon" href="/arena.svg"><link rel="stylesheet" href="/arena.css"><script type="module" src="/arena.js"></script></head>
 <body data-game="${item?.[0] || ""}"><header><a class="logo" href="${base}"><img src="/arena.svg" width="34" height="34" alt="">CHCBZ<span>Games</span></a>
 <nav><a href="#games">${L("Games", "游戏")}</a><button id="stats">${L("My stats", "我的记录")}</button><a id="language" href="${zh ? "/" : "/zh/"}${slug}">${L("中文", "EN")}</a></nav></header>
 <main><section class="hero"><div class="copy"><div class="tag">${item ? L("ONE BUTTON / EACH", "每人只需一个按键") : L("1 DEVICE   /   2–8 PLAYERS", "一台设备   /   2–8 人")}</div>
 <h1>${item ? L(item[2], item[3]) : L("Party Arena", "聚会擂台")}</h1>
 <p>${item ? desc : L("One phone. Two rivals. Who’s staying on top?", "手机往桌上一放，面对面开战。谁能守住擂台？")}</p>
 <div class="actions">${action("duel", L("Play 2P", "双人开战"), "dark")}${action("solo", L("vs CPU", "人机练习"))}</div>
 <div class="hint">${L("Tap your side or press", "点击自己一侧，键盘用")} <kbd>A</kbd> + <kbd>L</kbd> · ${L("First to 2", "三局两胜")}</div></div>
 <img class="duo" src="/duo.svg" width="520" height="340" alt=""></section>
 ${
   item
     ? `<div class="info"><h2>${L("How to play", "玩法说明")}</h2><p>${desc} ${L("Player 1 uses A or the orange pad. Player 2 uses L or the violet pad. Ties replay. Play this game alone against the CPU or together.", "玩家一按 A 或橙色区域，玩家二按 L 或紫色区域。平局重赛，可与电脑或朋友对战。")}</p><a href="${base}">← ${L("All party modes", "全部派对模式")}</a></div>`
     : `<section class="modes">${["relay", "cup", "daily"].map((m, i) => `<button data-mode="${m}"><span aria-hidden="true">${["↻", "♛", "☀"][i]}</span><div><strong>${L(...modes[m].slice(0, 2))}</strong><small>${L(...modes[m].slice(2))}</small></div><b>↗</b></button>`).join("")}</section>`
 }
 <div class="title" id="games"><h2>${item ? L("More games", "更多游戏") : L("Pick a game", "自选游戏")}</h2><button id="filter" aria-pressed="false">♡ ${L("Favorites", "我的收藏")}</button></div><section class="cards">${cards}</section><p hidden id="empty">${L("Tap a heart to save a favorite.", "点击爱心收藏游戏。")}</p>
 </main><footer><a href="/classic/">经典街机 ↗</a><span>${L("Progress stays on this device", "记录仅保存在本机")}</span><a href="https://github.com/chcbz/game">GitHub ↗</a></footer>
 <dialog id="panel" aria-label="${L("Party Arena", "聚会擂台")}"></dialog><noscript>${L("Enable JavaScript to play.", "请开启 JavaScript 后游玩。")}</noscript></body></html>`,
    );
  }
}
put(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
);
put(
  "sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((url) => "<url><loc>" + url + "</loc></url>").join("") +
    "</urlset>",
);
const files = readdirSync(out, { recursive: true })
  .filter((f) => /\.(js|html|css|svg)$/.test(f) && f !== "sw.js")
  .sort();
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync(out + "/" + f));
const shell = files.map((f) => "/" + f.replace(/index.html$/, ""));
put(
  "sw.js",
  `const key="arena-${hash.digest("hex").slice(0, 16)}", files=${JSON.stringify(shell)};
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('arena-')&&k!==key).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(u.pathname))
 e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(u.pathname))))
})`,
);
console.log(urls.length + " bilingual pages");
