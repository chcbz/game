import { toolPage } from "./tool-page.js";
import { boards, boardArt } from "./public/picture-rules.js";
export function memoryVideo({origin,lang,L}) {
  const videoPath = "/memory/" + lang.slice(0,2);
  return {
    "@type": "VideoObject",
    name: L("Five-second picture memory video challenge","五秒看图记忆视频挑战"),
    description: L("Remember nine positions in five seconds. Guess one square before the reveal, then find two more without seeing the board again.", "五秒记住九个位置。揭晓前猜出一格，再凭记忆找两个新图案，不重看原图。"),
    thumbnailUrl: origin + videoPath + ".jpg",
    contentUrl: origin + videoPath + ".mp4",
    uploadDate: "2026-12-21T21:26:00Z",
    duration: "PT13S",
    inLanguage: lang,
    isAccessibleForFree: true,
  };
}
export function picturesPage({ origin, base, lang, L }) {
  const name = L("Visual Memory Test", "视觉记忆力测试");
  const illustration = {
    path: "/rounds/" + lang.slice(0, 2) + "-memory.png",
    caption: L(
      "Picture memory challenge 513: nine illustrated objects in a 3×3 grid with a QR code to answer",
      "看图记忆挑战卡 513：九宫格中的九个图案和扫码答题入口",
    ),
  };
  const worksheet = {
    path: "/print/memory-" + lang.slice(0, 2) + ".pdf",
    name: L("Printable visual memory worksheet with answer key", "看图记忆游戏打印题包（附答案）"),
  };
  const videoPath = "/memory/" + lang.slice(0,2);
  const video = memoryVideo({origin,lang,L});
  return toolPage({
    video,
    worksheet,
    illustration,
    origin,
    base,
    lang,
    L,
    name,
    title:
      name + L(" – 5 Second Game & Printable Worksheet", " · 5 秒看图记位置小游戏与打印题包"),
    description: L(
      "Remember nine pictures in five seconds. Track your daily streak, challenge a friend on one phone or print a free visual memory worksheet with answers.",
      "5 秒记住九宫格，三轮找回 2、3、4 个图案。每日挑战可查七天成绩、分享同题战报，也能双人共用一部手机或免费下载带答案的打印题包。",
    ),
    category: "GameApplication",
    slug: "visual-memory-test/",
    asset: "pictures",
    feedTitle: L("Hugh Games · Daily Picture Memory","Hugh Games · 每日看图记忆"),
    preload: "picture-rules",
    body: `<section id="memory" class="ready" aria-label="${name}">
<div id="grid"><noscript>${boardArt(boards(17)[0].cells)}</noscript></div>
<div id="controls"><div id="pair" hidden><button id="solo-mode">${L("Solo","单人")}</button><button id="pair-mode">${L("2 players","双人轮流")}</button></div>
<b id="progress"></b><h2 id="task" role="status">${L("Remember the positions", "记住图案的位置")}</h2>
<div id="prompt"></div>
<a id="play-daily" href="${base}visual-memory-test/" hidden>${L("Play today’s 3 new grids","玩今日正式题 · 三组新图")} →</a>
<div id="points" hidden></div>
<div id="buttons"><button id="go" class="btn dark" disabled>${L("Start · 5s", "开始 · 5 秒")}</button>
<button id="undo" class="btn" hidden>${L("Undo", "撤销")}</button>
<button id="fresh" class="btn" disabled>${L("New puzzle", "换一组")}</button></div>
<div id="sharing" hidden><button id="again-pair" hidden>${L("Play 2P · New set","换新题玩双人")}</button><button id="send">${L("Share puzzle", "分享题目")}</button>
<button id="poster">${L("Save picture challenge", "保存看图挑战卡")} ↓</button><output id="note"></output></div>
<details id="lookup" hidden><summary>${L("Have a card number?", "输入挑战卡编号")}</summary>
<label for="number">${L("Card #", "编号 #")}</label><input id="number" inputmode="numeric" autocomplete="off" size="10" maxlength="12">
<button id="join">${L("Answer", "答题")} →</button><output id="error"></output></details>
</div></section>
<section class="info" id="memory-days"><h2>${L("Daily picture memory game","每日看图记忆挑战")}</h2>
<b id="memory-streak"></b><div role="group" id="memory-week" aria-label="${L("Last seven puzzles","最近七天的题目")}"></div>
<button class="btn" id="memory-copy" hidden>${L("Copy today’s spoiler-free score","复制今日战报（不含答案）")}</button><output id="memory-result"></output>
<p>${L("A new grid set at midnight UTC. Your first full solo finish on today’s set counts, even at 0/9. Scores stay in this browser. Choose a date to practice; replays, past puzzles, card answers and two-player games don’t change your streak.", "每天北京时间早上 8 点换题。单人首次完成今日题的三轮即打卡，0 分也算，成绩只保存在本浏览器。点日期可练习旧题；重玩、补做、看卡答题和双人局不改变连续天数。")}</p>
<p><a id="memory-feed" href="${origin+base}visual-memory-test/daily.rss">${L("Daily memory quiz RSS","订阅每日记忆小测 RSS")}</a> · ${L("Paste this address into your feed reader. Pick a square there, then finish the warm-up here without seeing today’s scored grids.","将订阅地址粘贴到 RSS 阅读器。看图选一格，回到这里完成热身，不剧透正式题。")}</p>
<button class="btn" id="copy-memory-feed" hidden>${L("Copy RSS link","复制订阅地址")}</button><output id="feed-result"></output></section>
<details id="score-kit" class="info" hidden><summary>${L("Share your score card and QR","分享成绩卡与二维码")}</summary><div id="card-body"></div></details>
<noscript>${L("Cover the example above. Which picture was in the middle? Enable JavaScript to play three rounds.", "遮住上面的示例图，中间是什么？开启 JavaScript 可以玩完整三轮。")}</noscript>
<section class="info" id="video"><video id="memory-video" controls muted playsinline preload="none" width="720" height="1280" poster="${videoPath}.jpg" src="${videoPath}.mp4" aria-label="${video.name}"></video>
<div><h2>${video.name}</h2><p>${video.description}</p>
<button class="btn dark" id="video-answer" hidden>${L("Answer two more · #914","继续找两个 · #914")}</button>
<p><a href="${base}5-second-memory-challenge/">${L("Hard mode: rebuild the other eight squares","进阶挑战：复原其余八格")} ↗</a></p>
<p><a href="${videoPath}.mp4" download>${L("Download 13s vertical video · MP4", "下载 13 秒竖屏视频 · MP4")} ↓</a></p>
<p>${L("On another device, scan the last frame or search #914 on Hugh Games. To make your own video, select New puzzle in solo mode, then Make 13s video in a supported browser. Only the puzzle is recorded, not your screen, voice or score.","用另一台设备扫片尾二维码，或在 Hugh Games 首页搜 #914。想自己出题？单人模式下点「换一组」，支持的浏览器可选「生成 13 秒竖屏视频」。只录制题目，不录屏、不采集声音，也不含成绩。")}</p></div></section>
<section class="info" id="worksheet"><h2>${worksheet.name}</h2>
<p>${L("Play on paper with a class or family. Print single-sided: show each board on pages 1–3 for five seconds, give each player page 4 and keep page 5 as the answer key. Hide the questions until the board is covered. Score one point per correct position.", "课间和家庭聚会都能玩，不用手机。请单面打印：第 1–3 页图板每张展示 5 秒，第 4 页答题纸每人一份，第 5 页答案由主持人保管。先收起图板，再露出当轮问题，每答对一个位置得 1 分。")}</p>
<a id="memory-pdf" class="btn" href="${worksheet.path}" download>${L("A4 PDF · Set #513","下载 A4 题包 · #513")} ↓</a>
<button class="btn dark" id="print-set" hidden></button><output id="sheet-note"></output>
<p>${L("For another worksheet, choose New puzzle above and print the current set or save as PDF. After the game, scan the sheet to replay all three rounds online.", "想换题？点上方「换一组」，再打印当前题组或另存为 PDF。游戏结束后扫答题纸上的二维码，可以在线重玩相同的三轮。")}</p></section>
<section class="info"><h2>${L("How to play the picture memory game", "看图记忆游戏怎么玩？")}</h2>
<p>${L("Study nine pictures for five seconds. When the board turns over, tap the original square of each picture in the order shown. You can also use 1–9, numbered left to right from the top. Undo a pick before checking. There’s no time limit for answering.", "每轮先看图 5 秒。翻面后，按提示顺序点出每个图案原来的位置。也可以按键盘 1–9，左上角是 1，右下角是 9。提交前可撤销，回答不限时。")}</p>
<p>${L("Each correct position earns one point, up to nine across three different boards. For a memory trick, link the three pictures in each row into a tiny story. Compare your first attempts, not a memorized replay. This game is not a clinical assessment.", "每找对一个位置得 1 分，三轮的图案排列各不相同，共 9 分。试试把每行三个图案串成一句话。和朋友比第一次的成绩，重玩同一题可以练习。本游戏不是医学测评。")}</p>
<h2>${L("How to play a two-player memory game on one phone","两个人怎样用一部手机玩记忆游戏？")}</h2>
<p>${L("Choose 2 players. The other player looks away while you study the board for five seconds and answer. When the screen clears, pass it over. Both players get the same pictures, questions and time. Answers appear only after both players lock in. Player 2 goes first in round two.","选择「双人轮流」。一人看图 5 秒并答题，另一人先移开视线。屏幕遮住答案后交给对方，两人看到的图片、题目和计时相同。两人都提交后才揭晓答案，第二轮由玩家 2 先手。")}</p>
<p>${L("The higher total wins; equal scores are a draw. Share a two-player link to replay the set on another device. The score card shows both totals and its QR opens a solo challenge against the higher score. No live connection required.","三轮总分高者获胜，同分算平局。双人链接可在另一台设备重玩原题；成绩卡展示双方总分，扫码则是单人挑战较高分。不需要联机。")}</p>
<h2>${L("Send a five-second picture challenge", "怎样发起五秒看图挑战？")}</h2>
<p>${L("Save the card before playing or after the final round. Give a friend five seconds to study it. Scanning the QR skips straight to the first question without showing the board again. Can’t scan? Enter the card number above. You can also share the puzzle link. It starts with a timed look at the same pictures.", "开局前或三轮结束后保存挑战卡，让朋友看 5 秒。扫码直接进入第一轮答题，不再展示原图。不能扫码时可以在上方输入挑战卡编号。也可以分享题目链接，打开后从同一组图片的计时看图开始。")}</p>
<p><a href="${base}embed-games/#memory-gif">${L("Add a five-second memory GIF to a GitHub README or blog","给 GitHub README 或博客嵌入五秒记忆动图题")} ↗</a></p>
<details id="sample"><summary>${L("Try a scan-to-play example · #513", "试一张扫码挑战卡 · #513")}</summary>
<img src="${illustration.path}" alt="${illustration.caption}" width="1080" height="1350" loading="lazy">
<button id="sample-play" class="btn dark">${L("Hide card and answer", "收起卡片，开始答题")}</button></details>
<p>${L("The daily set changes at midnight UTC. A saved card or shared link keeps its original puzzles. New puzzle gives you a fresh set anytime.", "每日题在北京时间早上 8 点更新，已保存的图片和链接保留原题。想随时练习可点「换一组」。")}</p>
<a href="${base}play/echo/">${L("Try two-player flash counting", "试试双人闪光记忆")} ↗</a> · <a href="${base}choice-reaction-time-test/">${L("Test your speed with four choices", "挑战四选一反应速度")} ↗</a></section>`,
  });
}
