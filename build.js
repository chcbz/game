import {mouse} from "./mouse.js";
import {touch} from "./touch.js";
import {rollover} from "./rollover.js";
import {duet} from "./duet.js";
import {badges} from "./public/badges.js";
import {badgeArt} from "./badge-art.js";
import {picturesPage,memoryVideo} from "./pictures.js";
import {choice} from "./choice.js";
import {picker} from "./picker.js";
import {warmup} from "./quiz-kit.js";
import {publisher} from "./publisher.js";
import {
  cpSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { refresh } from "./refresh-daily.mjs";
import { buildWorker } from "./offline-build.js";
import { newMatch } from "./public/engine.js";
import { games, modes } from "./public/catalog.js";
import { cardHints, collections, tips } from "./content.js";
import { watchPage, rebuildPage, videoMap } from "./watch.js";
import { groupKit, release as labRelease } from "./lab/section.js";
import { embedKit, widget } from "./widget.js";
const origin = "https://game.chcbz.net",
  downloads = "https://github.com/chcbz/game/releases/download/pocket-v3/",
  pocketURL = downloads + "hugh-games.html",
  zipURL = downloads + "hugh-games-party.zip",
  shots = new Map(),
  urls = [],
  videos = [];
const out = process.argv[2] || "dist";
mkdirSync(out, { recursive: true });
cpSync("public", out, { recursive: true });
function leagueKit(L, base, workbook, doubleBook, sample) {
  return `<section class="info" id="league">
 <h2>${L("Round robin schedule generator", "单循环与双循环赛程生成器")}</h2>
 <p>${L("Choose 3–8 players or teams. Choose one meeting or home and away. Use Play for one mini-game per match, or select a result manually for an event away from the screen. Change the result back to Pending to replay.", "选 3–8 人或队伍，单循环交手一次，双循环交换位置再赛一场。点「开赛」用一局小游戏决胜，也可以直接填入线下比赛的结果。改回「未赛」即可重玩。")}</p>
 <div class="league-tools"><label>${L("Players", "人数")} <select id="league-size">${[3, 4, 5, 6, 7, 8].map((n) => `<option ${n === 5 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
 <label>${L("Format","赛制")} <select id="league-legs"><option value="1">${L("Single","单循环")}</option><option value="2">${L("Double","双循环")}</option></select></label>
 <button id="league-csv">${L("Download CSV", "下载 CSV")}</button><button id="league-share">${L("Share schedule", "分享赛程")}</button><button id="league-card" disabled>${L("Share standings + QR","分享积分榜与二维码")}</button><button id="clear-league" disabled>${L("Reset scores", "清空比分")}</button></div>
 <strong id="league-format"></strong>
 <output id="league-link"></output><output id="league-status"></output>
 <small>${L("Win 3 · Draw 1 · Loss 0. Equal points share a rank. One score sheet per group size and format stays in this browser when storage is available. Share schedule sends no results. Share standings includes all recorded outcomes.", "胜 3 分，平 1 分，负 0 分。同分并列。本机浏览器允许存储时，按人数和赛制分别保存赛果。「分享赛程」不带成绩，「分享积分榜」包含已填赛果。")}</small>
 <details id="excel"><summary>${L("Excel template · Editable names and scores", "Excel 积分表模板 · 可改队名、填比分")}</summary>
 <h3>${L("Round robin schedule in Excel", "循环赛 Excel 赛程表怎么用？")}</h3>
 <p>${L("Choose the tab for 3–8 teams. Rename teams in yellow, then enter both scores for each match. A 0–0 score counts as a draw; leave unplayed scores blank. Points and ranks update automatically.", "按队数选择工作表，在黄色格中修改队名，逐场填写双方比分。0 比 0 算平局，未赛请留空。积分和名次会自动更新。")}</p>
 <p>${L("Click a match number to open that pairing online. Names and scores stay in the workbook. To save web results instead, use CSV.", "点击场次编号可在线打开对应对局，队名和比分不会同步。下载的是空白模板，要保存网页赛果请选「下载 CSV」。")}</p>
 <a href="${workbook}" id="league-book" download>${L("Single round robin Excel (.xlsx)", "单循环 Excel 模板（.xlsx）")} ↓</a><br>
 <a href="${doubleBook}" id="double-book" download>${L("Double round robin Excel (.xlsx)", "双循环 Excel 模板（.xlsx）")} ↓</a></details>
 <div class="league-grid"><div id="standings"><strong id="league-progress" aria-live="polite"></strong><button id="league-next" hidden></button><table class="draw-table"><thead><tr id="league-head"></tr></thead><tbody id="league-ranks"></tbody></table></div><div id="fixtures"></div></div>
 <h2>${L("How can I share a round robin standings table?", "循环赛积分榜怎么发到群里？")}</h2>
 <p>${L("Record at least one result, then choose Share standings + QR. Save the PNG for your group chat or send the link. Anyone with the link can preview the table and continue on their device. Each copy is independent. After corrections or another round, send a new snapshot.", "至少录入一场赛果后，选「分享积分榜与二维码」。保存 PNG 图片发到群里，或发送链接。收到的人可以先看排名，再选择是否保存到自己的浏览器继续比赛。各份进度不实时同步，改分或打完新一轮后请重新分享。")}</p>
 <a href="#table/v1/1/4/adbxxx"><img class="table-example" src="${sample.src}" alt="${sample.alt}" loading="lazy" width="1080" height="1350">${L("Preview a four-team table after three games","示例：四队打完三场后的积分榜")} ↗</a>
 <h2>${L("How many matches in a 5-team single round robin?", "5 队单循环赛要打几场？")}</h2>
 <p>${L("Five teams play 10 matches in five rounds. Each round has two games and one team resting. Six teams play 15 matches in five rounds with no byes. The total for n teams is n × (n − 1) ÷ 2.", "5 队共 10 场，分 5 轮，每轮 2 场、1 队轮空。6 队共 15 场，同样打 5 轮，无人轮空。总场次为队数乘以队数减一，再除以二。")}</p>
 <table class="draw-table"><thead><tr>${[L("Teams", "队数"), L("Rounds", "轮数"), L("Matches", "总场次"), L("Byes / round", "每轮轮空")].map((t) => `<th scope="col">${t}</th>`).join("")}</tr></thead><tbody>${[3, 4, 5, 6, 7, 8].map((n) => `<tr><th scope="row"><a href="#league/${n}">${n} ↗</a></th><td>${n - 1 + (n % 2)}</td><td>${(n * (n - 1)) / 2}</td><td>${n % 2}</td></tr>`).join("")}</tbody></table>
 <h2>${L("Double round robin: how many games does each team play?", "双循环比赛场次怎么算？")}</h2>
 <p>${L("Each team plays every opponent twice, so each plays 2 × (n − 1) games and the tournament needs n × (n − 1) games. With five teams that’s eight games per team, 20 matches and ten rounds. Each team sits out twice. In the return leg the orange and purple players switch places in the same mini-game.", "每队和其他队各交手两次，所以每队打 2 ×（队数 − 1）场，全赛共队数 ×（队数 − 1）场。以五队为例，每队 8 场，共 20 场、10 轮，每队轮空两次。次循环沿用首循环的小游戏，橙紫双方交换位置。")}</p>
 <div class="league-examples">${[3,4,5,6,7,8].map(n=>`<a href="#league/double/${n}">${L(n+" teams · "+n*(n-1)+" matches",n+" 队 · "+n*(n-1)+" 场")} ↗</a>`).join("")}</div>
 <p><a href="${base}party-games/">${L("Short on time? Use a single elimination bracket instead", "时间有限？改用单败淘汰赛对阵表")} ↗</a></p>
 </section>`;
}

function cardKit(page, L) {
  const url = page + "#today",
    image = page + "lineup.svg";
  const alt = L("Play the daily games at Hugh Games", "Hugh Games 每日挑战");
  const html = `<a href="${url}"><img src="${image}" alt="${alt}" width="720" style="max-width:100%;height:auto" referrerpolicy="no-referrer"></a>`;
  const md = `[![${alt}](${image})](${url})`;
  return `<details class="info" id="daily-card">
<summary>${L("Add a daily game card to your README or blog", "在 README 或博客放一张每日挑战卡")}</summary>
<p>${L("One linked image, no script. The first three rounds refresh at 00:00 UTC. Image caches can lag; the link always opens today’s first round. Win two rounds to finish early.", "只需一张带链接的图片，不用脚本。开局前三项每天北京时间 8 点更新，先赢两局可提前结束。图片缓存可能延迟，点击始终进入当天第一局。")}</p>
<a href="#today"><img src="lineup.svg" alt="${alt}" loading="lazy" width="720" height="196"></a>
${[
  ["Markdown", md],
  ["HTML", html],
]
  .map(
    ([format, code]) =>
      `<label>${format}<textarea rows="3" readonly>${code.replaceAll("<", "&lt;")}</textarea></label><button class="btn" data-card-copy="${format}">${L("Copy ", "复制 ") + format}</button> <output></output>`,
  )
  .join("")}
</details>`;
}

function put(path, text) {
  writeFileSync(out + "/" + path, text);
}
mkdirSync(out + "/badges", {recursive:true});
for(const lang of ["en","zh"])
  for(const kind of Object.keys(badges))
    put("badges/"+lang+"-"+kind+".svg", badgeArt(kind,lang));
put("reaction-widget.html", widget());
put("ten-widget.html", widget("ten"));
put("cps-widget.html",widget("cps"));
for (const zh of [false, true]) {
  const L = (en, cn) => (zh ? cn : en),
    base = zh ? "/zh/" : "/",
    lang = zh ? "zh-CN" : "en";
  mkdirSync(out + base, { recursive: true });
  put(
    base + "app.json",
    JSON.stringify({
      id: "/",
      name: "Hugh Games",
      short_name: "Hugh Games",
      lang,
      start_url: base,
      scope: "/",
      display: "standalone",
      background_color: "#fffaf1",
      theme_color: "#ffda58",
      icons: [192, 512].map((n) => ({
        src: "/app-" + n + ".png",
        sizes: n + "x" + n,
        type: "image/png",
      })),
      shortcuts: [
        "daily-challenge",
        "offline-games",
        "reaction-time-test",
        "party-games",
      ].map((slug) => ({
        name: L(...collections.find((c) => c.slug === slug).title),
        url: base + slug + "/",
      })),
    }),
  );
  const rebuild = rebuildPage({origin,base,lang,L,clip:memoryVideo({origin,lang,L})});
  videos.push(rebuild.video);
  mkdirSync(out+rebuild.path,{recursive:true});
  put(rebuild.path+"index.html",rebuild.html);
  for(const tool of [publisher,picker,choice,picturesPage,duet,rollover,touch,mouse]){
  const builder=tool({origin,base,lang,L});
  mkdirSync(out+builder.path,{recursive:true});
  put(builder.path+"index.html",builder.html);
  urls.push(origin+builder.path);
  if(tool===picker)shots.set(origin+builder.path,origin+"/rounds/"+lang.slice(0,2)+"-deck.png");
  if(tool===picturesPage)shots.set(origin+builder.path,origin+"/rounds/"+lang.slice(0,2)+"-memory.png");
  }
  for (const entry of [null, ...games, ...collections]) {
    const group = entry?.slug ? entry : null,
      item = group ? null : entry;
    const slug = group ? group.slug + "/" : item ? "play/" + item[0] + "/" : "",
      path = base + slug;
    const quiz = item && warmup(item, games[(games.indexOf(item)+1)%games.length], base, L);
    if (quiz) shots.set(origin+path, origin+quiz.src);
    const keyboard = group?.slug === "same-keyboard-games";
    const daily = group?.slug === "daily-challenge";
    const reaction = group?.slug === "reaction-time-test";
    const cps = group?.slug === "cps-test";
    const ten = group?.slug === "10-second-challenge";
    const test = reaction || cps || ten;
    const home = !group && !item;
    const replayHelp = ["flash", "reverse"].includes(item?.[0])
      ? `<h2>${L("How to save a reaction replay", "如何保存双人反应回放？")}</h2><p>${L(
          "Choose Play 2P on this page. If both players respond in the final round, choose Make 6s replay and keep the page visible. Save the vertical clip to compare the two times in slow motion. The QR code starts the same challenge, not a live room. If video export is unavailable, save the score card instead.",
          "在本页选择「双人开战」。最后一局两人都有效按下后，点「生成 6 秒竖屏回放」，保持页面在前台，生成后再点下载。视频用动画对比两人的反应时间，扫码可重玩同一场挑战，不是联机对战。浏览器不支持视频导出时，可下载战绩卡。",
        )}</p>`
      : "";
    const heading = group
      ? L(...group.title)
      : item
        ? L(item[2], item[3])
        : L("Party Arena", "聚会擂台");
    const league = group?.slug === "team-building-games";
    const sample = {
      src: "/rounds/" + (zh ? "zh" : "en") + "-standings.png",
      alt: L("Four-team round robin standings after three matches with a QR code to continue", "四队单循环赛打完三场后的积分榜与续赛二维码"),
    };
    if (league) shots.set(origin + path, origin + sample.src);
    const party = group?.slug === "party-games";
    const worksheet = "/print/reaction-lab-" + (zh ? "zh" : "en") + ".pdf";
    const slides = "/print/team-break-" + (zh ? "zh" : "en");
    const doubleBook = "/print/double-round-robin-" + (zh ? "zh" : "en") + ".xlsx";
    const workbook = "/print/round-robin-" + (zh ? "zh" : "en") + ".xlsx";
    const pdf = "/print/brackets-" + (zh ? "zh" : "en") + ".pdf";
    const offline = group?.slug === "offline-games";
    const title = offline
      ? L(
          "Offline HTML Games – 12 Games in One File for 1–8 Players",
          "双人离线小游戏 · 12 款游戏打包成一个 HTML 文件",
        )
      : ten
        ? L(
            "10 Second Stopwatch Challenge – Stop at 10.000",
            "10秒挑战 · 在线秒表游戏与盲计时诀窍",
          )
        : cps
          ? L(
              "CPS Test, Spacebar Counter & 2 Player Clicker Battle",
              "CPS 手速测试 · 双人点击对战、鼠标与空格键测速",
            )
          : reaction
            ? L(
                "Reaction Time Test – Visual & Auditory, 5 Trials in ms",
                "反应速度测试 · 视觉与听觉反应，5 次测量中位数",
              )
            : group
              ? daily
                ? L(
                    "Daily Mini Games – Free Challenge & 7-Day Replay",
                    "每日挑战小游戏 · 今日对战与七天回放",
                  )
                : group.searchTitle
                  ? L(...group.searchTitle)
                  : heading
              : item
                ? heading + " – " + L(...tips[item[0]])
                : L(
                    "Free 2 Player Games – One Phone or Keyboard",
                    "双人同屏小游戏 · 一部手机或一个键盘就能玩",
                  );
    const desc =
      item?.[0] === "tug"
        ? L(
            "Tap for five seconds on one phone or keyboard. Compare both players’ CPS, then send your pace to a friend to race on another device.",
            "一部手机或一个键盘，双人连点五秒比手速。查看双方每秒点击次数和平均 CPS，还能把你的节奏发给朋友异地挑战。",
          )
        : group
          ? L(...group.intro)
          : item
            ? L(item[4], item[5])
            : L(
                "Play 12 free two-player mini games on one phone or keyboard. Take on the CPU, pass the phone or run a knockout cup for up to eight.",
                "一部手机或一副键盘，12 款免费双人小游戏，免下载、免注册。支持人机、轮换擂台和最多 8 人的淘汰赛。",
              );
    const cover =
      origin +
      "/covers/" +
      (zh ? "zh" : "en") +
      "-" +
      (group?.slug || item?.[0] || "home") +
      ".png";
    const picks = group
      ? group.ids.split(" ").map((id) => games.find((g) => g[0] === id))
      : games;
    const pause = ten && {
      "@type": "VideoObject",
      name: L("Pause the video at 10 seconds", "暂停在 10 秒挑战"),
      description: L(
        "Pause the original 30 fps clip when the timer reads 10.000, then try the blind stopwatch.",
        "秒表显示 10.000 时暂停这段每秒 30 帧的原片，再试试盲计时。",
      ),
      inLanguage: lang,
      contentUrl: origin + "/pause/" + lang.slice(0, 2) + ".mp4",
      thumbnailUrl: origin + "/pause/" + lang.slice(0, 2) + ".jpg",
      duration: "PT15S",
      uploadDate: "2026-12-21",
    };
    if (pause) {
      const page = watchPage({ origin, base, lang, L, pause });
      videos.push(page.video);
      mkdirSync(out + page.path, { recursive: true });
      put(page.path + "index.html", page.html);
    }
    const meta = {
      "@context": "https://schema.org",
      "@type": test ? "WebApplication" : item ? "VideoGame" : "CollectionPage",
      name: heading,
      url: origin + path,
      inLanguage: lang,
      description: desc,
      image: cover,
      ...(quiz && {screenshot: {"@type":"ImageObject",contentUrl:origin+quiz.src,caption:quiz.alt,width:1200,height:630,inLanguage:lang}}),
      isAccessibleForFree: true,
      ...(pause && { video: pause }),
      ...(reaction && {
        associatedMedia: {
          "@type": "MediaObject",
          name: L("Visual vs auditory reaction time worksheet", "视觉与听觉反应时间实验记录单"),
          encodingFormat: "application/pdf",
          inLanguage: lang,
          contentUrl: origin + worksheet,
          isAccessibleForFree: true,
        },
      }),
      ...(league && {
        associatedMedia: [{
          "@type": "MediaObject",
          name: L("Round robin Excel template for 3–8 teams", "3–8 队单循环赛 Excel 积分表模板"),
          encodingFormat: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          inLanguage: lang,
          contentUrl: origin + workbook,
          isAccessibleForFree: true,
        }, {
          "@type":"MediaObject",
          name:L("Double round robin Excel template for 3–8 teams","3–8 队双循环赛 Excel 积分表模板"),
          encodingFormat:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          inLanguage:lang,
          contentUrl:origin+doubleBook,
          isAccessibleForFree:true,
        }, ...["pptx","pdf"].map(ext=>({
          "@type": "MediaObject",
          name: L("Team building games · Brain break slides", "团队破冰游戏 · 课间投屏三连赛"),
          encodingFormat: ext==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.presentationml.presentation",
          inLanguage: lang,
          contentUrl: origin + slides + "." + ext,
          isAccessibleForFree: true,
        })), {
          "@type": "ImageObject",
          contentUrl: origin + sample.src,
          caption: sample.alt,
          width: 1080, height: 1350, inLanguage: lang,
        }],
      }),
      ...(party && {
        associatedMedia: {
          "@type": "MediaObject",
          name: L(
            "Printable single elimination brackets for 3–8 players",
            "3–8 人可打印单败淘汰赛对阵表",
          ),
          encodingFormat: "application/pdf",
          inLanguage: lang,
          contentUrl: origin + pdf,
          isAccessibleForFree: true,
        },
      }),
      ...(offline && {
        associatedMedia: [
          [pocketURL, "text/html", "Hugh Games Pocket"],
          [zipURL, "application/zip", "Hugh Games Party Arena"],
        ].map(([contentUrl, encodingFormat, name]) => ({
          "@type": "MediaObject",
          name,
          version: "3",
          contentUrl,
          encodingFormat,
          isAccessibleForFree: true,
          inLanguage: ["en", "zh-CN"],
        })),
      }),
      ...(!item && {
        isPartOf: {
          "@type": "WebSite",
          "@id": origin + "/#website",
          name: "Hugh Games",
          url: origin + "/",
          inLanguage: ["en", "zh-CN"],
        },
      }),
      ...(test
        ? { applicationCategory: "GameApplication", operatingSystem: "Web" }
        : item
          ? {
              gamePlatform: "Web browser",
              applicationCategory: "GameApplication",
              operatingSystem: "Web",
              playMode: [
                "https://schema.org/SinglePlayer",
                "https://schema.org/MultiPlayer",
              ],
            }
          : {
              mainEntity: {
                "@type": "ItemList",
                itemListElement: picks.map(([id, , enName, zhName], i) => ({
                  "@type": "ListItem",
                  name: L(enName, zhName),
                  position: i + 1,
                  url: origin + base + "play/" + id + "/",
                })),
              },
            }),
    };
    const dependencies = ["counts", "engine", "catalog", "keys", "pull"];
    if (daily) dependencies.push("daily");
    if (test) dependencies.push(ten ? "ten" : cps ? "cps" : "reaction");
    const presets = collections
      .filter((c) => c !== group)
      .map(
        (c) =>
          `<a href="${base + c.slug}/" data-alias="${[...c.title, ...c.name].join(" ")}">${L(...c.title)} ↗</a>`,
      )
      .join("");
    urls.push(origin + path);
    mkdirSync(out + path, { recursive: true });
    const action = (mode, label, cl = "") =>
      `<button class="btn ${cl}" data-mode="${mode}">${label} <span aria-hidden="true">↗</span></button>`;
    const quickButton = (g, mode, label) =>
      `<button disabled data-quick="${mode}" aria-label="${label} · ${L(g[2], g[3])}">${label}</button>`;
    const cards = picks
      .filter((g) => g !== item)
      .map(
        (g) =>
          `<article data-card="${g[0]}"><a href="${base}play/${g[0]}/"><b class="symbol">${g[1]}</b><strong>${L(g[2], g[3])}</strong><small>${home ? L(...cardHints[g[0]]) : L(g[4], g[5])}</small></a><button class="fav" aria-label="${L("Favorite", "收藏")} ${L(g[2], g[3])}" aria-pressed="false">♡</button>${home ? `<div class="quick">${quickButton(g, "duel", L("2P", "双人"))}${quickButton(g, "solo", L("vs CPU", "人机"))}</div>` : ""}</article>`,
      )
      .join("");
    const gameGrid = `<div class="title" id="games"><h2>${daily ? L("Practice individual games", "单项练习") : ten ? L("Two-player timing games", "双人计时游戏") : cps ? L("Two-player tapping games", "双人手速对决") : reaction ? L("Two-player reaction games", "双人反应力游戏") : group ? L("In this mix", "组合里的游戏") : item ? L("More games", "更多游戏") : L("Pick a game", "自选游戏")}</h2><button id="filter" aria-pressed="false">♡ ${L("Favorites", "我的收藏")}</button></div><section class="cards">${cards}</section><p hidden id="empty">${L("Tap a heart to save a favorite.", "点击爱心收藏游戏。")}</p>`;
    put(
      path + "index.html",
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title} | Hugh Games</title>
 <meta name="description" content="${desc}"><meta name="theme-color" content="#fffaf1"><meta name="robots" content="max-image-preview:large">
 <meta property="og:type" content="website"><meta property="og:site_name" content="Hugh Games"><meta property="og:url" content="${origin + path}"><meta property="og:title" content="${title} | Hugh Games"><meta property="og:description" content="${desc}"><meta property="og:image" content="${cover}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${heading} – Hugh Games"><meta name="twitter:card" content="summary_large_image">
 <meta property="og:locale" content="${zh ? "zh_CN" : "en_US"}"><meta property="og:locale:alternate" content="${zh ? "en_US" : "zh_CN"}">
 <script type="application/ld+json">${JSON.stringify(meta)}</script>
 <link rel="canonical" href="${origin + path}"><link rel="alternate" hreflang="en" href="${origin}/${slug}"><link rel="alternate" hreflang="zh-CN" href="${origin}/zh/${slug}"><link rel="alternate" hreflang="x-default" href="${origin}/${slug}">
 ${daily || (!group && !item) ? `<link rel="alternate" type="application/rss+xml" title="${L("Hugh Games Daily Challenge", "Hugh Games 每日挑战")}" href="${origin + base}daily-challenge/daily.rss">` : ""}
 <link rel="icon" href="/arena.svg"><link rel="apple-touch-icon" href="/app-192.png"><link rel="manifest" href="${base}app.json"><link rel="stylesheet" href="/arena.css">${league ? '<link rel="stylesheet" href="/league.css">' : ""}${cps ? '<link rel="stylesheet" href="/cps.css">' : ""}${ten ? '<link rel="stylesheet" href="/pause.css">' : ""}${home ? '<link rel="stylesheet" href="/home.css">' : ""}
 ${dependencies.map((name) => `<link rel="modulepreload" href="/${name}.js">`).join("")}
 <script type="module" src="/arena.js"></script>${quiz ? '<script type="module" src="/warmup.js"></script>' : ""}${league ? '<script type="module" src="/league.js"></script>' : ""}${test ? '<script type="module" src="/embed.js"></script>' : ""}</head>
 <body data-current-alias="${group ? [...group.title, ...group.name].join(" ") : ""}" data-page="${item?.[0] || group?.slug || "home"}" data-deck="${group?.ids || ""}" data-game="${item?.[0] || ""}"><header><a class="logo" href="${base}"><img src="/arena.svg" width="34" height="34" alt="">Hugh <span>Games</span></a>
 <nav><button id="find" aria-haspopup="dialog" aria-controls="finder" aria-label="${L("Find games", "搜索游戏")}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m16 16 6 6"/></svg><span>${L("Find games", "搜索游戏")}</span></button><button id="stats">${L("My stats", "我的记录")}</button><a id="language" href="${zh ? "/" : "/zh/"}${slug}">${L("中文", "EN")}</a></nav></header>
 <main><section class="hero ${group ? "collection" : ""}"><div class="copy"><div class="tag">${group ? L(...group.name) : item ? L("ONE BUTTON / EACH", "每人只需一个按键") : L("1 DEVICE   /   2–8 PLAYERS", "一台设备   /   2–8 人")}</div>
 <h1>${heading}</h1>
 <p>${item || group ? desc : `<a href="#games" id="choose-game">${L("Pick a game ↓", "自选游戏 ↓")}</a> · ${L("12 free games", "12 款免费同屏游戏")}`}</p>
 ${offline ? `<div class="offline"><output id="saved">${L("Checking offline storage…", "正在检查离线缓存…")}</output><button id="install">${L("Add to home screen", "添加到主屏幕")} ↗</button><a href="#flight">${L("Playing on a plane?", "飞机上玩什么？")}</a><a href="#desktop"><strong>${L("Desktop HTML download", "电脑单文件下载")} ↓</strong></a></div>` : ""}
 ${ten ? `<div id="ten-mode" role="group" aria-label="${L("Stopwatch", "秒表")}"><button data-ten="visible" aria-pressed="true">${L("Visible", "看表")}</button><button data-ten="half" aria-pressed="false">${L("Hide at 5s", "5 秒后隐藏")}</button><button data-ten="blind" aria-pressed="false">${L("Blind", "盲计时")}</button></div><p id="ten-goal" hidden></p><small id="ten-best"></small>` : ""}
 ${cps ? `<div id="cps-duration" role="group" aria-label="${L("Duration", "时长")}">${[1, 5, 10, 30, 60].map((n) => `<button data-seconds="${n}" aria-pressed="${n === 5}">${n}${L(" sec", " 秒")}</button>`).join("")}</div><p id="cps-goal" hidden></p>` : ""}
 ${daily ? '<strong id="today-lineup"></strong>' : ""}
 <div class="actions">${league ? `<a class="btn dark" href="#league">${L("Round robin", "循环赛程")} ↓</a>` : ""}${ten ? `<button class="btn dark" id="ten" disabled>${L("Open stopwatch", "打开秒表")} ↗</button>` : cps ? `<button class="btn dark" id="cps" disabled>${L("Solo test", "单人测速")} ↗</button><button class="btn" id="battle" disabled>${L("2P click battle", "双人手速赛")} ↗</button>` : reaction ? `<button class="btn dark" id="measure" disabled>${L("Visual test", "视觉测试")} ↗</button><button class="btn" id="listen" disabled>${L("Sound test", "听觉测试")} ↗</button>` : ""}${(cps ? [] : group?.modes || ["duel", "solo"]).map((m, i) => action(m, party && m === "cup" ? L("Make a bracket", "生成对阵表") : m === "daily" ? L("Play today", "开始今日挑战") : m === "duel" ? L("Play 2P", "双人开战") : m === "solo" ? L("vs CPU", "人机练习") : L(...modes[m].slice(0, 2)), i || test || league ? "" : "dark")).join("")}${daily ? `<button class="btn" id="invite-today">${L("Invite a friend", "邀请好友")} ↗</button>` : ""}</div>
 ${keyboard || ["same-phone-games","couples-games","family-games"].includes(group?.slug) || item?.[0]==="beat" ? `<p><a href="${base}2-player-rhythm-game/"><strong>${L("Co-op rhythm game · Hit 16 beats together","双人节奏默契挑战 · 合作接住 16 拍")} ↗</strong></a></p>` : ""}
 ${quiz ? `<a href="#quiz">${L("Try a practice question","开局练习题")} ↓</a>` : ""}
 ${league ? `<a href="#break">${L("Brain break slides · Free PowerPoint & PDF","投屏破冰游戏 · 免费 PPT 和 PDF")} ↓</a>` : ""}
 ${cps ? `<button id="hundred-start" disabled>${L("100 clicks challenge", "100 次点击挑战")} ↗</button>` : ""}
 ${reaction ? `<a href="#compare">${L("Compare sight vs sound · 10 trials + PDF", "视听对比 · 10 次测试与实验单")} ↓</a> · <a href="#progress">${L("My progress","我的趋势")} ↓</a>` : ""}
 ${group?.slug==="same-phone-games" || item?.[0]==="tug" ? `<p><a href="${base}multi-touch-test/"><strong>${L("Can both players tap together? Multi touch test","两人能同时按吗？多点触控测试")} ↗</strong></a></p>` : ""}
 ${keyboard || item?.[0]==="tug" ? `<p><a href="${base}cps-test/#battle/5">${L("Race for 5 seconds · 2 player clicker battle", "双人同屏手速赛 · 比一比 5 秒能按几次")} ↗</a></p>` : ""}
 ${party ? `<a id="print-jump" href="#print">${L("Printable brackets · A4 PDF ↓", "可打印对阵表 · A4 PDF ↓")}</a>` : ""}
 ${item?.[0] === "tug" ? `<a id="pull-jump" href="#pull-races">${L("Race a 30-tap pace ↓", "挑战五秒 30 次 ↓")}</a>` : ""}
 ${keyboard ? `<button id="test-keys">${L("Test two keys or change controls", "双键同按测试与改键")} ↗</button>` : ""}
 ${daily ? '<output id="daily-link"></output>' : ""}
 ${ten ? `<a href="#pause" id="pause-jump">${L("Play the pause challenge ↓", "玩视频暂停挑战 ↓")}</a> <a id="triple-jump" href="#blind3">${L("Blind timer ×3 ↗", "盲计时三连 ↗")}</a>` : ""}
 <div class="hint">${party ? L("3–8 players · Play in pairs by keyboard or touch", "3–8 人轮流对战 · 键盘或触屏") : daily ? L("Tap orange or press <kbd>A</kbd> · Daily reset at 00:00 UTC", "点橙色或按 <kbd>A</kbd> · 北京时间 08:00 更新") : ten ? L("Tap twice or press Space twice", "点两次或按两次空格键") : cps ? L("Solo: first press starts · 2P: wait for GO", "单人首次按下计时 · 双人等 GO 再按") : reaction ? L("Solo · Tap on GO or on the beep", "单人测试 · 看到 GO 或听到提示音再按") : `${L(home ? "Tap a side or use" : "Tap your side or press", "点击自己一侧，键盘用")} <kbd>A</kbd> + <kbd>L</kbd> · ${group ? L("Game mix", "精选组合") : L("First to 2", "先赢两局")}`}</div></div>
 <img class="duo" fetchpriority="high" src="/duo.svg" width="520" height="340" alt=""></section>
 ${quiz ? quiz.html : ""}
 ${
   home
     ? `<section class="spotlight" aria-labelledby="spot-title">
 <span aria-hidden="true">10.000</span>
 <div><h2 id="spot-title">${L("10 second challenge", "10 秒挑战")}</h2>
 <p>${L("Stop at ten without looking, or pause the video on the exact frame.", "不看表默数十秒，或按暂停抓住正好 10 秒的那一帧。")}</p></div>
 <div class="spot-play">
 <a id="blind-entry" href="${base}10-second-challenge/#blind3">${L("Blind timer ×3", "盲计时三连")} ↗</a>
 <a id="pause-entry" href="${base}pause-at-10/">${L("Pause video", "视频暂停挑战")} ↗</a>
 </div></section><div role="navigation" class="shortcuts challenges" aria-label="${L("Quick challenges","快速挑战")}">
 <a id="duet-entry" href="${base}2-player-rhythm-game/">♫ ${L("2P rhythm duet","双人节奏合拍")} ↗</a>
 <a id="memory-entry" href="${base}5-second-memory-challenge/">▦ ${L("5s memory grid","五秒记忆复原")} ↗</a>
 </div><div class="shortcuts">
 <a class="wheel-entry" href="${base}random-game-picker/">${L("Spinner","随机转盘")} ↗</a>
 <a href="#party-modes">${L("Party & daily","多人和每日挑战")} ↓</a>
 <a href="#mixes">${L("Mixes","按场景选")} ↓</a>
 </div>${gameGrid}`
     : ""
 }
 ${
   party
     ? `<section class="info" id="print"><h2>${L("Printable tournament brackets for 3–8 players or teams", "3–8 人或队伍的单败淘汰赛对阵表打印模板")}</h2>
 <p>${L("For a paper tournament, choose your group size below. Print just that page in landscape. Write names beside P numbers and move the winner of each game to its matching # slot. Scan the QR code to play the same draw on one device.", "纸上办赛，按人数选择下方页码，横向打印对应页。在 P 编号旁写姓名或队名，每场胜者填到下一轮对应的 # 场次位置。扫码可在一台设备上从头玩同一签表。")}</p>
 <p><a href="${origin + base}team-building-games/#league/5">${L("Want everyone to play everyone? Generate a round robin schedule", "想让每两人都对战一次？生成单循环赛程")} ↗</a></p>
 <p><a href="${base}team-building-games/#break">${L("One projector for the whole group? Try three brain break games", "想让所有人同时玩？试试投屏破冰三连赛")} ↗</a></p>
 <a id="print-pdf" class="btn" href="${pdf}" download>${L("Download all 6 sheets · PDF", "下载全部 6 张对阵表 PDF")} ↓</a>
 <p>${L("The PDF uses a fixed draw (#513). For a fresh draw, select a player count in the first column, then save the SVG and print it from your browser. For team play, choose one representative per side for each match.", "PDF 使用固定签表（#513）。想随机抽签，点表格第一列的人数，下载横版 SVG，用浏览器打开后打印。若按队比赛，每场每队派一位代表出战。")}</p>
 <h2 id="progress-cup">${L("How to save and resume a tournament bracket without an account","淘汰赛怎么手动记分、保存进度和换手机续赛？")}</h2>
 <p>${L("Pick a player count below and select Enter winners manually. Use the player numbers for a real-world event, undo a wrong pick, or let a mini game decide the next match. To switch phones, open Share progress or scan the progress QR code. The link contains player numbers and results, not names. It’s an editable snapshot, not a live scoreboard. Save a new link after each change.", "点击下表人数，选「手动录入胜者」。线下赛按玩家编号记录晋级，点错可以撤销，也可让小游戏决定下一场胜负。换手机时点「分享进度」或扫描进度二维码。链接只带编号、签表和赛果，不含姓名。进度可编辑，不实时同步，每次更新后请重新保存链接。")}</p>
 <a href="${origin+base}party-games/#cup/5/513/1/4">${L("Try a five-player semifinal: P4 won the opener","试试五人赛半决赛：玩家 4 已赢得首场")} ↗</a>
 <h2>${L("Single elimination: how many matches and byes?", "单败淘汰赛要打几场？几人轮空？")}</h2>
 <p>${L("Select a group size to draw a bracket. Assign numbers before the draw. Each match eliminates one player, so five players need four decisions. A tie repeats the pairing without eliminating anyone.", "点击人数生成对阵表，抽签前先给每人编号。每场淘汰一人，所以五人需要四场分出胜负的对局。平局时原两人加赛，不淘汰任何人。")}</p>
 <table class="draw-table"><thead><tr>${[L("Players", "人数"), L("Opening games", "首轮场次"), L("Byes", "轮空人数"), L("Total", "总场次"), "PDF"].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>
 ${[3, 4, 5, 6, 7, 8]
   .map((n) => {
     const draw = newMatch("cup", n, 0);
     return `<tr><th scope="row"><button data-draw="${n}" aria-label="${L("Draw a bracket for " + n + " players", "生成 " + n + " 人对阵表")}">${n} ↗</button></th><td>${draw.queue.length / 2}</td><td>${draw.waiting.length}</td><td>${n - 1}</td><td><a href="${pdf}#page=${n - 2}" aria-label="${L(n + " player bracket PDF", n + " 人对阵表 PDF")}">${L("p.", "第")}${n - 2}${L("", "页")}</a></td></tr>`;
   })
   .join("")}</tbody></table>
 <p>${L("For six players, two opening winners join two players with byes in the semifinals. Eight players need four quarterfinals, two semifinals and one final. Save the image at any stage. Its QR code replays the original draw, not a live score.", "六人赛的首轮两名胜者与两名轮空者进入半决赛。八人赛则有四场四分之一决赛、两场半决赛和一场决赛。随时可保存对阵图，扫码能从头重玩同一签表，不同步比分。")}</p></section>`
     : ""
 }
 ${
   league
     ? `<section id="break" class="info">
 <h2>${L("Team building games for PowerPoint · Free brain break slides","团建破冰游戏 PPT · 课间三连赛")}</h2>
 <p>${L("Project one screen. Each team writes one answer and reveals it together. Count the odd numbers, spot the matching pairs, then memorize six digits in five seconds. Award one point per round. Ties share the win.","只需一块屏幕。每队写下一个答案，同时亮出。先数奇数，再找相同的数字对，最后用 5 秒记住 6 个数字。每轮答对得 1 分，总分最高获胜，同分并列。")}</p>
 <div class="actions"><button class="btn dark" id="break-play" disabled>${L("Present now","开始投屏")}</button><button class="btn" id="break-new" disabled>${L("New puzzles","换一套题")}</button><button id="break-send" disabled>${L("Share this set","分享这套题")} ↗</button></div>
 <output id="break-link"></output>
 <p>${L("Use the arrow keys or on-screen buttons to reveal answers. Send the link to replay the same puzzles. The eight-slide downloads always use set 513. Present them offline without macros or student devices. Only the optional two-player QR games need internet.","用方向键或翻页按钮揭晓答案。分享链接可让其他人重玩同一套题。下载版固定为第 513 套，共 8 页，可离线放映，不含宏，参与者无需手机。只有扫码双人加赛需要联网。")}</p>
 <div class="actions"><a download id="break-pptx" href="${slides}.pptx">${L("Download PowerPoint (.pptx)","下载演示文稿（PPTX）")} ↓</a><a download id="break-pdf" href="${slides}.pdf">${L("Download PDF","下载 PDF")} ↓</a></div>
 </section>` + leagueKit(L, base, workbook, doubleBook, sample) +
       `<div class="info"><a href="${origin + base}party-games/#print">${L("Hosting a team event? Print a 3–8 team bracket with byes", "主持团建？打印 3–8 队淘汰赛对阵表（含轮空）")} ↗</a></div>`
     : ""
 }
 ${
   cps
     ? `<section class="info" id="hundred">
 <h2>${L("100 clicks challenge: how fast can you click 100 times?", "100 次点击挑战：按满 100 次要几秒？")}</h2>
 <p>${L("This stopwatch runs from press 1 through press 100. There’s no countdown. Stick to one mouse button, one finger, a pen or the space bar. Holding a key won’t repeat. Switching tabs cancels the attempt.", "不限倒计时，第 1 次按下开始计时，第 100 次按下停表。全程使用同一种输入：鼠标左键或右键、单指触屏、触控笔或空格键。长按不连发，切换标签页会中断。")}</p>
 <button id="hundred-play" class="btn dark" disabled>${L("Race to 100", "开始百次挑战")} ↗</button>
 <p>${L("Check your time at 25, 50, 75 and 100 presses. If you reached 50 at 6 seconds and finished at 14, the last 50 took 8 seconds. Share your finish time by QR code and see if a friend can go faster with the same input. Targets are editable, not verified records.", "每 25 次记录一个累计时间。比如第 50 次用了 6 秒，第 100 次用了 14 秒，说明后半程用了 8 秒。分享成绩卡，让好友扫码用相同方式挑战总用时。目标可编辑，不是认证纪录。")}</p>
 </section>
 <section class="info" id="click-battle">
 <h2>${L("2 player clicker battle on one screen", "双人同屏手速赛怎么玩？")}</h2>
 <a href="${base}multi-touch-test/">${L("Check two fingers on one screen", "双指同按触屏检测")} ↗</a>
 <p>${L("Pick 1, 5, 10, 30 or 60 seconds above. Choose 2P click battle. On a keyboard, use", "上方任选 1、5、10、30 或 60 秒，点「双人手速赛」。共用键盘时，分别按")} <kbd data-key-side="0">A</kbd> ${L("and","和")} <kbd data-key-side="1">L</kbd>${L(". On a multitouch screen, tap opposite sides with one finger each. Both players must use the same input type.", "。多点触屏设备上，每人用一根手指点自己一侧。双方须用相同的输入方式。")}</p>
 <p>${L("Press once each to get ready. Wait for GO, then tap as often as you can. Readiness taps, early presses and held keys do not score. The orange and purple bar shows each player’s share of taps. Compare CPS and tap counts by interval. A shared link sets the duration, not a remote room.", "各按一次准备，等 GO 出现后尽快连按。准备、抢按和长按连发不计分。橙紫色条显示双方点击占比。赛后可对比双方 CPS 和各段次数。链接只设定比赛时长，不是联网房间。")}</p>
 <button id="test-keys">${L("Check both keys or change controls","双键同按测试与改键")} ↗</button>
 <p>${L("Prefer a mix of tapping games?","想轮换不同点击游戏？")}</p>
 ${action("duel",L("Mixed duel","混合对战"))}
 </section>
 <section class="info" id="pace">
 <a href="#embed">${L("Embed the click speed test on your site", "把手速测试嵌入你的网站")} ↓</a>
 <h2>${L("Can you keep a steady pace?", "你能保持匀速吗？")}</h2>
 <p>${L("Pick a target. The orange bar counts your presses; purple shows an even pace toward the target, not another player’s live taps. A positive gap means you’re ahead.", "选一个目标。橙条是你的实际次数，紫条是按目标匀速推进的次数，并非对方实时操作。差值为正表示领先。")}</p>
 <div id="pace-list">${[
   [
     "10/space/60",
     L("10 second spacebar counter", "10 秒空格键挑战"),
     L("60 presses", "60 次"),
   ],
   [
     "30/touch/150",
     L("30 second tap test", "30 秒触屏挑战"),
     L("150 taps", "150 次"),
   ],
   [
     "60/right/240",
     L("60 second right click test", "60 秒鼠标右键挑战"),
     L("240 clicks", "240 次"),
   ],
 ]
   .map(
     ([hash, caption, total]) =>
       `<button disabled data-pace="#cps/${hash}"><span>${caption}</span><b>${total} ↗</b></button>`,
   )
   .join("")}</div>
 <details id="make-pace"><summary>${L("Create a custom challenge", "自定义手速挑战")}</summary>
 <div class="pace-inputs">
 <label>${L("Input", "输入方式")}<select id="pace-input"></select></label>
 <label>${L("Seconds", "秒数")}<select id="pace-time"></select></label>
 <label>${L("Total presses", "目标次数")}<input type="number" inputmode="numeric" id="pace-taps" required min="1" max="999999" step="1" value="50"></label>
 </div>
 <strong id="pace-rate"></strong>
 <div class="actions"><button id="pace-go" class="btn dark" disabled>${L("Play target", "开始挑战")}</button><button id="pace-share" class="btn" disabled>${L("Invite friends", "邀请好友")}</button></div>
 <output id="pace-link"></output></details>
 <p>${L("For a 60 second CPS test, compare your first and last 10 seconds. For example, 50 clicks in the first block and 40 in the last means your pace went from 5 to 4 CPS. These are practice targets, not rankings.", "60 秒 CPS 测试可以对比开头和结尾的 10 秒。例如第一段点击 50 次，最后一段点击 40 次，手速就从每秒 5 次降到了 4 次。以上均为练习目标，不代表排名。")}</p></section>`
     : ""
 }
 ${
   item?.[0] === "tug"
     ? `<section id="pull-races" class="info"><h2>${L("Can you beat 30 taps in 5 seconds?", "五秒点击 30 次，你能超过吗？")}</h2>
    <p>${L("Try a single round against either practice pace. Both average 6 clicks per second (CPS). Orange is yours. Purple starts fast or finishes fast. Score 31 taps to win, 30 to draw.", "选一条练习节奏，单局挑战。两条都是平均每秒点击 6 次（6 CPS）。你按橙色，紫方可以先快后慢，也可以最后冲刺。点 31 次就赢，30 次平局。")}</p>
    <div class="pull-presets"><a href="#pull/9-7-6-5-3">${L("Fast start", "开局猛攻")} · 9 / 7 / 6 / 5 / 3 ↗</a><a href="#pull/3-5-6-7-9">${L("Late sprint", "最后冲刺")} · 3 / 5 / 6 / 7 / 9 ↗</a></div>
    <h2>${L("How to race a friend on another phone", "不在同一部手机上怎么比手速？")}</h2>
    <p>${L("After a round, expand the pace challenge below the table and choose your side. The link carries five one-second counts. On another device these taps are spaced evenly within each second. It’s a replay, not a live match or a verified score. Underlined numbers mark the faster side in each second.", "每局结束后，在表格下展开「用本局节奏挑战好友」，选自己一侧。链接只带五个逐秒次数，好友打开后，每秒内的点击会均匀回放。不是实时联机或认证成绩。表格中带下划线的数字表示该秒更快的一方。")}</p>
    <a href="${base}same-keyboard-games/">${L("Check two keys together", "测试双键同时按下")} ↗</a></section>`
     : ""
 }
 ${
   keyboard
     ? `<section class="info" id="keyboard-test"><h2>${L("Can two players press keys at the same time?", "两人同时按键，为什么有时只有一个人能动？")}</h2>
 <a href="${base}keyboard-ghosting-test/">${L("Keyboard ghosting test · Try three to six keys together","在线键盘冲突测试 · 三键到六键同按")} ↗</a>
 <p>${L("Open the two-key test above. Hold A, then press L before releasing A. If both light up together, the browser received that pair. Repeat in reverse. If only one lights up, try F + J or W + ↑, then use the pair that works in your game.", "打开上方双键测试，按住 A 不放，再按 L。两个色块同时打勾，说明浏览器收到了这组按键。换个顺序再试。若只能识别一个，换 F + J 或 W + ↑，选中可用组合后直接开玩。")}</p>
 <p>${L("A missed key can come from keyboard rollover limits or a system shortcut. This checks one pair, not every possible combination or input latency. Change keys before any arena round. Touch controls and solo test tools stay the same.", "漏键可能来自键盘冲突或系统快捷键。这里只验证所选两键，不测全键无冲或输入延迟。每局准备时都能改键，不影响触屏和单人测速工具。")}</p></section>`
     : ""
 }
 ${
   daily
     ? `<section class="info"><h2>${L("Last 7 days", "近 7 天")}</h2><p id="daily-progress"></p><button class="btn" hidden id="send-best"></button><output id="best-link"></output><div id="week"></div><div class="rss"><a id="feed" href="${origin + path}daily.rss">${L("Daily challenge RSS", "每日挑战 RSS 订阅")}</a><button hidden id="copy-rss">${L("Copy feed URL", "复制订阅地址")}</button><output id="rss-status"></output></div></section>
 <section class="info"><h2>${L("Warm up for today’s opening games", "今日开局热身")}</h2><ol id="warmup"></ol></section>
 ${cardKit(origin + path, L)}`
     : ""
 }
 ${
   group
     ? `<section class="info"><h2>${daily ? L("How to play the daily challenge", "每日挑战怎么玩？") : ten ? L("How to play the 10 second game", "10 秒挑战怎么玩？") : cps ? L("How to test your click speed", "如何测试点击速度？") : reaction ? L("How to test your reaction time", "怎么测反应速度？") : L("Set up your match", "开赛指南")}</h2><p>${L(...group.how)}</p>${reaction ? `<a href="${base}play/flash/">${L("2 player reaction time test: compare both times on one screen", "双人反应速度测试：同屏比较两人的毫秒差距")} ↗</a>` : ""}${test ? `<h2>${ten ? L("How to get closer to 10.000", "10 秒挑战有什么诀窍？") : cps ? L("How is CPS calculated?", "CPS 怎么计算？") : L("Average or median?", "看平均值还是中位数？")}</h2>` : ""}${daily ? `<h2>${L("When does my streak count?", "怎样保持连续挑战？")}</h2>` : ""}<p>${L(...group.tip)}</p>${group.challenge ? `<h2>${ten ? L("Who wins if one player stops early?", "提前和超时怎么比？") : cps ? L("Compare click speed with friends", "怎么和好友比手速？") : L("How do I challenge a friend?", "怎么和好友异地比反应速度？")}</h2><p>${L(...group.challenge)}</p>` : ""}</section>`
     : item
       ? `<div class="info">${item[0] === "reverse" ? `<a href="${base}play/flash/">${L("Prefer tapping on GO? Try the 2 player reaction test", "想看到 GO 就按？试试双人闪电抢拍")} ↗</a>` : ""}${item[0] === "clock" ? `<a href="${base}10-second-challenge/">${L("Solo: stop at 10 seconds", "单人挑战：停在 10 秒")} ↗</a> · <a href="${base}10-second-challenge/#half">${L("Practice with a timer that disappears at 5 seconds", "练习盲计时：5 秒后隐藏秒表")} ↗</a>` : ""}${["tug", "dash"].includes(item[0]) ? `<a href="${base}cps-test/">${L("Measure your clicks per second", "测一测每秒能点几次")} ↗</a> · <a href="${base}cps-test/#hundred">${L("Race to 100 clicks","挑战 100 次点击")} ↗</a>` : ""}${item[0] === "flash" ? `<a href="${base}reaction-time-test/">${L("Solo: test your reaction time in 5 tries", "单人反应速度测试 · 测 5 次看中位数")} ↗</a>` : ""}<h2>${L("How to play", "玩法说明")}</h2><p>${L(...tips[item[0]].slice(2))}</p><p>${L("By default, player 1 uses A or the orange pad. Player 2 uses L or the violet pad. First to two wins. Ties score nothing. Play this game alone against the CPU or together.", "默认玩家一按 A 或橙色区域，玩家二按 L 或紫色区域。先赢两局，平局不计分，可与电脑或朋友对战。")}</p>${replayHelp}${["flash","reverse","beat"].includes(item[0])?`<p><a href="${base}reaction-time-test/#compare">${L("Compare your reaction to sound vs sight in 10 trials","听声和看画面哪个反应更快？做 10 次对比测试")} ↗</a></p>`:""}<a href="${base}">← ${L("All party modes", "全部派对模式")}</a></div>`
       : `<section id="party-modes" class="modes">${["relay", "cup", "daily"].map((m, i) => `<button data-mode="${m}"><span aria-hidden="true">${["↻", "♛", "☀"][i]}</span><div><strong>${L(...modes[m].slice(0, 2))}</strong><small>${L(...modes[m].slice(2))}</small></div><b>↗</b></button>`).join("")}</section>`
 }
 ${
   offline
     ? `<section class="info" id="flight"><h2>${L("What can two people play on a plane without Wi-Fi?", "飞机上没网，两个人用一部手机玩什么？")}</h2>
 <p>${L("Before boarding, wait for “Ready offline”. Turn on airplane mode, switch Wi-Fi off and try a round in the same browser. Save any videos or downloads separately.", "登机前先联网，等到显示「已可离线玩」。打开飞行模式、关闭 Wi-Fi，用同一浏览器试玩一局。视频和下载文件需要另存。")}</p>
 <h3><a href="${base}visual-memory-test/#pair">${L("Pass the phone: Picture Memory", "轮流传手机：看图记忆")} →</a></h3>
 <p>${L("Only one tray table free? Take turns memorizing a grid and tapping the pictures from memory. Look away during the other player’s turn.", "座位窄，不方便同时点屏幕？轮流记住九宫格里的图案，再凭记忆点出位置。对方玩时先移开视线。")}</p>
 <h3><a href="${base}play/clock/">${L("Play quietly together: Blind Timer", "安静同屏对战：盲计时")} →</a></h3>
 <p>${L("Choose two players. Watch for GO, count silently and tap your side once when you think the target time is up. The closer tap wins.", "选双人模式。看到 GO 后在心里默数，觉得到了目标时间，就点一下自己那半边屏幕。谁更接近谁赢。")}</p></section>
 <section class="info" id="desktop"><h2>${L("Pocket v3: 12 offline games in one HTML file", "Pocket v3：12 款离线小游戏，单个 HTML 文件")}</h2>
 <p>${L("Download once while online. Open hugh-games.html in a modern desktop browser, even without Wi-Fi. No install, account or server. Play solo, share A and L with a friend, or pass the keyboard around for a 3–8 player cup.", "联网时下载一次，用新版桌面浏览器打开 hugh-games.html。无需安装、账号或服务器。可单人练习、用 A 和 L 双人同屏，或让 3–8 人轮换键盘打淘汰赛。")}</p>
 <p><a id="pocket" class="btn dark" href="${pocketURL}" rel="noreferrer">${L("Download HTML from GitHub ↓", "从 GitHub 下载 HTML ↓")}</a></p>
 <p>${L("The file works on its own. Your browser may restrict local saves. If your phone only previews HTML, use the offline browser option above.", "文件可独立运行。战绩能否保存取决于浏览器的本地文件权限。手机若只能预览 HTML，请使用上方的网页离线模式。")}</p>
 <h3>${L("How do I replay a friend’s challenge without Wi-Fi?", "没网时，怎么重玩好友分享的比赛？")}</h3>
 <p>${L("Copy a match link before you go offline. In the downloaded file’s main menu, expand “Play a challenge link offline”, paste the link and check the game and mode. This restores the starting setup, not the scores. Solo stopwatch, CPS and reaction test targets aren’t included.", "出发前先复制好友发来的比赛链接。打开已下载的文件，在主菜单展开「离线打开挑战链接」，粘贴后核对游戏和模式。复现的是比赛开局，不同步分数，不支持单人秒表、手速和反应测试目标。")}</p>
 <p>${L("No link yet? Select the 30-tap example to try a five-second pace offline. For daily cards ending in #today, the file uses your device’s UTC date. To play on one keyboard, choose Test or change keys before a round.", "还没有链接？在导入区选「五秒 30 次」就能断网挑战。粘贴以 #today 结尾的每日卡片链接，会按设备当前 UTC 日期开赛。共用键盘时，回合开始前可选「测试或更换按键」。")}</p>
 <a href="${origin + base}party-games/#v1/cup/5/513">${L("Example: 5-player knockout draw · #513", "示例：5 人淘汰赛签表 · #513")} ↗</a>
 <p><a href="${origin + base}play/tug/#pull/9-7-6-5-3">${L("Five-second tapping pace · 30 taps", "五秒拔河节奏 · 30 次")} ↗</a></p>
 <p><a href="${labRelease}" rel="noreferrer">${L("Teaching reaction time? Download the offline sight vs sound lab with worksheets", "课堂反应时间实验：下载含实验单的离线视听对比工具")} ↗</a></p>
 <h3>${L("Can two people play a rhythm game offline?", "两人能断网玩节奏游戏吗？")}</h3>
 <p>${L("Yes. The rhythm duet is a separate download, not part of Pocket. Choose 80, 100 or 120 BPM and edit the 16 beats before saving. Open the HTML file on a laptop, test A and L together and play the same pattern on every device. A score QR opens the online version when you reconnect.", "可以。双人合拍需要单独下载，不含在上方 12 款游戏里。先选 80、100 或 120 BPM，编好 16 拍后保存 HTML。用电脑打开文件，先测试 A 和 L 能否同按。把同一文件复制给各组就能断网同谱比赛，联网后还可以扫成绩码挑战。")}</p>
 <a href="${base}2-player-rhythm-game/#compose">${L("Make and download a rhythm game", "自编并下载离线双人音游")} ↗</a>
 <h3>${L("Offline classroom games on one computer", "一台电脑就能玩的离线课堂游戏")}</h3>
 <p>${L("For a group taking turns, use the separate classroom ZIP. It pairs two printable A4 sheets with a numbered game board. Pick the matching card or draw without repeats, then play in pairs on a shared keyboard.", "多人轮流玩时，可以单独下载课堂包。内含中英文抽签卡和对应编号的离线游戏。先抽纸卡，再选编号，或直接随机抽取，两人共用键盘就能玩。")}</p>
 <a href="${base}random-game-picker/#cards">${L("Get the classroom ZIP and printable cards", "获取课堂 ZIP 和可打印抽签卡")} ↗</a>
 <h3 id="static-zip">${L("Single HTML file or HTML5 game ZIP?", "单个 HTML 和 HTML5 游戏 ZIP，应该下载哪个？")}</h3>
 <p>${L("For one computer without a server, use the HTML file above. For a static website, extract the ZIP into one directory and serve index.html over HTTP or HTTPS. Use zh.html for Chinese. Keep the JavaScript, CSS and SVG files together. Opening the ZIP’s index.html as a local file may block game modules.", "个人电脑断网玩，选上方 HTML 单文件。部署到静态网站，选 ZIP，解压到同一目录，通过 HTTP 或 HTTPS 访问 index.html，中文入口是 zh.html。保留同目录的 JS、CSS 和 SVG 文件；直接双击解压后的 index.html 可能无法加载游戏模块。")}</p>
 <a id="party-zip" href="${zipURL}" rel="noreferrer">${L("Download static game ZIP from GitHub", "从 GitHub 下载静态游戏 ZIP")} ↓</a>
 </section>`
     : ""
 }
 ${
   pause
     ? `<section class="info" id="pause">
 <video controls muted playsinline disableremoteplayback disablepictureinpicture preload="none" width="1080" height="1920" aria-label="${pause.name}" poster="${new URL(pause.thumbnailUrl).pathname}" src="${new URL(pause.contentUrl).pathname}"></video>
 <div><h2>${pause.name}</h2>
 <p>${L("Tap the video to play, then tap again at 10.000. The timer runs for 12 seconds. Play muted or download with sound.", "点视频播放，在 10.000 秒再点一次。数字只显示到第 12 秒，无需声音。")}</p>
 <output id="pause-score"></output>
 <div class="actions"><button class="btn dark" id="pause-toggle" hidden>${L("Play clip", "播放挑战")}</button><button class="btn" id="pause-blind" hidden>${L("Try blind", "试试盲计时")}</button><button hidden class="btn" id="pause-share">${L("Share clip link", "分享挑战")}</button></div><output id="pause-link"></output>
 <small>${L("At 30 frames per second, 9.967 and 10.033 are one frame away. Playback lag can affect the result. This does not count toward your stopwatch best.", "原片每秒 30 帧，9.967 和 10.033 都只差一帧。播放延迟会影响结果，不计入秒表最佳纪录。")}</small><br>
 <a href="${base}pause-at-10/"><strong>${L("Watch and compare two players", "双人轮流暂停，比比谁更准")} ↗</strong></a><br>
 <a href="${new URL(pause.contentUrl).pathname}" download="hugh-games-pause-${lang}.mp4">${L("Download the 15s vertical video", "下载 15 秒竖屏视频")} ↓ MP4</a></div>
 </section>`
     : ""
 }
 ${
   ten
     ? `<section class="info" id="half"><h2>${L("How do you stop at 10 seconds when the timer disappears at 5?", "秒表 5 秒后消失，怎样停在 10 秒？")}</h2>
 <p>${L("Choose Hide at 5s. Count along with the first five seconds, then keep the same beat for five more after the digits vanish. Stop on ten. The stopwatch keeps running while hidden. Try a few rounds before switching to fully blind timing.", "选「5 秒后隐藏」。前五秒跟着秒表数拍，数字消失后保持原来的节奏，再数五拍，数到十就停。数字隐藏时秒表仍在走。练几局后，可以试试全程盲计时。")}</p>
 <p>${L("After three attempts, check the median of your last three to five stops in this mode on this page. For 9.800, 9.940 and 10.050 seconds, the middle stop is 60 ms early. Try waiting slightly longer. Only the error of the round you share sets your friend’s target.", "同一页面、同一模式玩满三局，就会显示最近三至五次停表的中位数。例如 9.800、9.940、10.050 秒，中间的 9.940 秒提前了 60 毫秒，下局可以稍晚一点按。分享给好友的目标只看当局误差。")}</p>
 <button class="btn dark" id="practice-half" disabled>${L("Try the disappearing timer", "挑战消失的秒表")} ↗</button></section>
 <section class="info" id="blind3"><h2>${L("Blind timer: three tries at 10 seconds", "盲计时三连：连续三次挑战 10 秒")}</h2>
 <p>${L("Start and stop without seeing the clock. Add the three absolute errors: 9.900, 10.050 and 10.020 seconds total 170 ms, not 30 ms. A smaller total wins. Send the target to a friend or swap players on the same device.", "不用看表，连续三次凭感觉停在 10 秒。三次误差相加，提前和超时不抵消。比如 9.900、10.050、10.020 秒，合计误差为 170 毫秒。总误差小的赢，可以分享给好友或轮流挑战。")}</p>
 <button id="ten-triple" class="btn dark" disabled>${L("Play three rounds", "开始三连挑战")} ↗</button><p id="triple-best" hidden></p></section>`
     : ""
 }
 ${reaction ? `<section class="info" id="progress">
 <h2>${L("Reaction time tracker", "反应速度趋势记录")}</h2>
 <p>${L("Run five trials to add a point. Each bar shows one test’s median in milliseconds, newest first. Shorter is faster. Compare runs with the same device and input: switching from a mouse to a phone can change the result.", "每完成 5 次有效测试就新增一条记录。条形长度表示该轮中位数（毫秒），越短越快，最新一轮排在最上方。建议用相同设备和按键方式比较，换成手机可能会改变结果。")}</p>
 <div id="trend-visual"></div><div id="trend-audio"></div>
 <small>${L("Last 10 solo tests per mode, stored in this browser when available. No classroom comparisons or individual taps. Clearing a chart keeps your personal best and last result.", "浏览器允许时仅在本机保留每种模式最近 10 轮单人测试的日期和中位数。不记录课堂对比或单次按键。清空图表仍保留个人最佳和上次成绩。")}</small>
 </section>
 <section class="info" id="compare">
 <h2>${L("Visual vs auditory reaction time test", "视觉与听觉反应速度对比测试")}</h2>
 <p>${L("Which cue do you react to faster? Choose the order. Tap on GO for five trials and on a beep for five more, using the same hand, device and input. Only the ten valid trials in this run count.", "看到 GO 和听到短音，哪种反应更快？选择顺序，同一只手、同一设备、同一种按法各测 5 次。只比较本轮的 10 次有效成绩。")}</p>
 <div class="actions"><button id="visual-first" class="btn dark" disabled>${L("Sight → Sound", "先看 → 再听")}</button><button id="sound-first" class="btn" disabled>${L("Sound → Sight", "先听 → 再看")}</button></div>
 <p>${L("Subtract the visual median from the sound median. A negative difference means a faster response to sound in this run. For example, 214 − 239 = −25 ms. Try the reverse order to check for practice effects.", "用听觉中位数减去视觉中位数，负数代表本轮听觉反应更快。例如 214 − 239 = −25 毫秒。调换顺序再测，观察练习是否影响结果。")}</p>
 <p>${L("Download your results as CSV before closing. Comparison runs do not change personal bests. For a class, print one sheet per participant and alternate starting cues.", "关闭前可下载 CSV。对比测试不会改写个人纪录。课堂使用时，每人打印一张记录单，相邻两人选择不同的起始顺序。")}</p>
 <p><a href="#classroom">${L("Group results and offline classroom download", "小组汇总与课堂离线版下载")} ↓</a></p>
 <a href="${worksheet}" id="lab-pdf" download>${L("Download reaction time experiment worksheet · A4 PDF", "下载视听反应时间实验记录单 · A4 PDF")} ↓</a>
 <p><a href="${base}choice-reaction-time-test/#experiment">${L("Next experiment: does having four choices slow you down? · Printable worksheet", "下一个实验：选项增加会变慢吗？附希克定律实验单")} ↗</a></p>
 <h2>${L("How to take the auditory reaction time test", "听觉反应速度怎么测？")}</h2>
 <p>${L("Select Sound test at a comfortable volume. Listen to the sample, then start. The pad stays the same color. Tap or press Space as soon as you hear the short beep. An early tap repeats the trial. No microphone is needed.", "调低音量，选「听觉测试」。听清示例音再开始。测试区不会变色，听到短音就点按或按空格键。抢跑需重测该次。无需麦克风。")}</p>
 <h3>${L("Is sound faster than sight?", "听声音和看画面，哪种反应更快？")}</h3>
 <p>${L("Try five of each on the same device with the same input. Compare the two medians, then reverse the order. Sound timing starts at the scheduled beep, not when it reaches your ears. Bluetooth buffering can add delay. Use speakers or wired headphones and treat this as a game, not a hearing test.", "在同一设备上用同一种按法各测 5 次，比较中位数，再调换顺序试试。听觉计时从浏览器预定发声时刻开始，并非声音到达耳朵的时刻。蓝牙缓冲可能增加延迟，建议用扬声器或有线耳机。这是游戏，不是听力检查。")}</p></section>` : ""}
 ${league || group?.slug==="family-games" ? `<section class="info"><a href="${base}visual-memory-test/#worksheet">${L("Printable visual memory game · 3 boards, worksheet and answer key", "看图记忆游戏打印版 · 3 张图板、答题纸和答案")} ↗</a></section>` : ""}
 ${["same-phone-games","family-games"].includes(group?.slug) || item?.[0]==="echo" ? `<section class="info"><a href="${base}visual-memory-test/#pair">${L("Two-player memory game · Pass one phone and compare all nine answers","双人看图记忆游戏 · 一部手机轮流答，看看谁能拿满 9 分")} ↗</a></section>` : ""}
 ${item?.[0]==="echo" ? `<section class="info"><a href="${base}5-second-memory-challenge/">${L("5 second memory video challenge · Rebuild the 3×3 grid","五秒记忆视频挑战 · 复原九宫格")} ↗</a></section>` : ""}
 ${item?.[0]==="match" ? `<section class="info"><a href="${base}visual-memory-test/">${L("Visual memory test · Remember nine pictures in five seconds","看图记忆挑战 · 给你 5 秒，能记住九张图的位置吗？")} ↗</a></section>` : ""}
 ${reaction || item?.[0]==="flash" ? `<section class="info"><a href="${base}choice-reaction-time-test/">${L("Choice reaction time test · Can you hit the right key 12 times?","选择反应时测试 · 二选一或四选一，你能连续答对 12 次吗？")} ↗</a></section>` : ""}
 ${cps || item?.[0]==="tug" || item?.[0]==="dash" ? `<section class="info"><a href="${base}mouse-double-click-test/">${L("One click counted twice? Test your left, right or middle mouse button","只按一下却算两次？检测鼠标左键、右键和中键连点")} ↗</a></section>` : ""}
 ${cps || item?.[0]==="beat" ? `<section class="info"><a href="${base}keyboard-ghosting-test/">${L("Missing inputs? Test keyboard rollover and find a working pair","两人同按会漏键？测试键盘冲突，找到可用键位")} ↗</a></section>` : ""}
 ${reaction ? groupKit(L) : ""}
 ${test ? embedKit(origin, zh, cps?"cps":ten?"ten":"reaction") : ""}
 ${!group && !item ? `<div class="title" id="mixes"><h2>${L("Play your way", "按场景选游戏")}</h2></div><section class="routes">
 <a href="${base}mouse-double-click-test/">${L("Mouse double click test","鼠标双击测试")} ↗</a>
 <a href="${base}multi-touch-test/">${L("Multi touch test","多点触控测试")} ↗</a>
 <a href="${base}keyboard-ghosting-test/">${L("Keyboard ghosting test","键盘冲突测试")} ↗</a>
 <a href="${base}visual-memory-test/">${L("Visual memory test","看图记忆测试")} ↗</a>
 <a href="${base}choice-reaction-time-test/">${L("Choice reaction time test","选择反应时测试")} ↗</a>
 ${presets}</section>` : ""}
 ${home ? "" : gameGrid}
 ${group || item ? `<h2 class="title">${L("Try another mix", "换个组合")}</h2><section class="routes">${presets}</section>` : ""}
 ${item || group ? `<section class="info"><a href="${base}random-game-picker/">${L("What should we play next? Spin the random game picker wheel","下一局玩什么？转动随机游戏转盘")} ↗</a>${league || party ? ` · <a href="${base}random-game-picker/#cards">${L("Printable QR game cards", "打印二维码游戏抽签卡")} ↗</a>` : ""}</section>` : ""}
 ${home || test ? `<section class="info"><a href="${base}embed-games/">${L("Free game embeds · HTML, WordPress and GitHub README badges","游戏嵌入工具 · HTML、WordPress 与 GitHub README 徽章")} ↗</a></section>`:""}
 <div class="tools"><button id="send">${L("Share this page", "分享此页")} ↗</button><output id="copied"></output><button id="audio" aria-pressed="false">${L("Sound: off", "音效：关")}</button><button id="privacy">${L("Anonymous counts", "匿名统计")}</button></div>
 </main><footer><a href="/classic/">经典街机 ↗</a><span>${L("Progress stays on this device", "记录仅保存在本机")}</span><a href="https://github.com/chcbz/game">GitHub ↗</a></footer>
 <dialog id="finder" aria-labelledby="find-title"><div class="find-box">
 <button id="close-finder" aria-label="${L("Close search", "关闭搜索")}">×</button>
 <strong id="find-title">${L("Find games", "搜索游戏")}</strong>
 <input type="search" id="query" aria-labelledby="find-title" autocomplete="off" placeholder="${L("Try rhythm, CPS or offline", "试试：节奏、手速、离线")}" enterkeyhint="go" autofocus>
 <div id="find-list"></div><p id="no-match" hidden>${L("No match. Try a shorter name.", "没有匹配项，换个短词试试。")}</p></div></dialog>
 <dialog id="panel" aria-label="${L("Party Arena", "聚会擂台")}"></dialog><noscript>${L("Enable JavaScript to play.", "请开启 JavaScript 后游玩。")}</noscript></body></html>`,
    );
  }
}
put("video-sitemap.xml", videoMap(videos));
put(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " +
    origin +
    "/sitemap.xml\nSitemap: " +
    origin +
    "/video-sitemap.xml\n",
);
put(
  "sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    urls.map((url) => `<url><loc>${url}</loc>${shots.has(url)?`<image:image><image:loc>${shots.get(url)}</image:loc></image:image>`:""}</url>`).join("") +
    "</urlset>",
);
await refresh(out);
const entries = readdirSync(out, { recursive: true }).sort();
const pages = Object.fromEntries(
  entries
    .filter((f) => f.endsWith("index.html"))
    .map((f) => [
      "/" + f.slice(0, -"index.html".length),
      readFileSync(out + "/" + f, "utf8"),
    ]),
);
put("offline.json", JSON.stringify(pages));
buildWorker(out,entries,shots);
console.log((urls.length-16) + " game pages + 2 builder pages + 2 picker pages + 2 choice pages + 2 memory pages + 2 rhythm pages + 2 rollover pages + 2 touch pages + 2 mouse pages + " + videos.length + " watch pages");
