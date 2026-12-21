import { toolPage } from "./tool-page.js";
import { tempos, chart } from "./public/duet-rules.js";
export function duet({ origin, base, lang, L, portable = false }) {
  const name = L("2 Player Rhythm Game", "双人节奏默契挑战");
  const pad = (side, letter) =>
    `<button class="lane" data-side="${side}" disabled><span class="track" aria-hidden="true"></span><strong>${L(side ? "Right" : "Left", side ? "右" : "左")} · <span data-key-side="${side}">${letter}</span></strong></button>`;
  return toolPage({
    origin,
    base,
    lang,
    L,
    name,
    title:
      name + L(" – Co-op on One Keyboard or Phone", " · 同键盘或手机合作音游"),
    description: L(
      "Tap falling notes together on one keyboard or phone. Loop a four-beat bar, make a 16-beat rhythm pattern and challenge friends.",
      "同键盘或手机同屏合作，跟着下落音符轮流按键。可以慢速循环练习四拍小节，也可以自编 16 拍节奏谱，发给好友挑战。",
    ),
    category: "GameApplication",
    slug: "2-player-rhythm-game/",
    asset: "duet",
    preload: "duet-rules",
    body: `<section id="duet" aria-label="${name}">
 <div id="settings"><div id="tempos" role="group" aria-label="BPM">${tempos.map((bpm) => `<button data-bpm="${bpm}" aria-pressed="${bpm === 100}">${bpm} BPM</button>`).join("")}</div>
 <button id="sound" aria-pressed="false">${L("Sound off", "声音关")}</button>
 <button id="keys">${L("Test keys", "测试改键")}</button></div>
 <p id="target" hidden></p>
 <div id="actions"><button id="start-duet" class="btn dark" disabled>${L("Start duet", "开始合拍")} ▶</button><button id="stop-duet" hidden>${L("Stop", "停止")} · Esc</button><button id="next-duet" class="btn" hidden></button><button id="share-duet" class="btn" hidden>${L("Share score", "分享成绩")}</button></div>
 <div id="pattern-bar"><button id="edit-pattern">${L("Make a beat pattern", "自编节奏谱")} ↓</button> · <button id="find-loop">${L("Practice a bar","分段练习")} ↓</button></div>
 <div id="meter"><b id="score">0 / 16</b><strong id="feedback">${L("Tap at the line", "到线就按")}</strong><b id="combo">× 0</b></div>
 <div id="lanes">${pad(0, "A")}${pad(1, "L")}</div>
 <div id="timeline" aria-hidden="true">${chart.map(() => "<i></i>").join("")}</div>
 <p id="guide">${L("Tap your side as a note hits the line. Two notes? Both tap!", "音符到线时，点自己的一侧。两边都有就一起按！")}</p>
 <output id="best"></output><output id="notice"></output>
 </section>
 <section class="info" id="report" hidden><h2 tabindex="-1" id="result"></h2><p id="stats"></p><p id="coach"></p>
 <button class="btn" id="weak" hidden></button>
 <details><summary>${L("Beat by beat · timing in ms", "逐拍复盘 · 毫秒偏差")}</summary>
 <p>${L("Negative means early, positive means late. A dash means no press.", "负数表示提前，正数表示延迟，横线表示没有按键。")}</p>
 <table><thead><tr><th>#</th><th>${L("Notes", "音符")}</th><th>${L("Left", "左")}</th><th>${L("Right", "右")}</th><th>${L("Result", "结果")}</th></tr></thead><tbody id="beats"></tbody></table></details><div id="poster-box"></div></section>
 <section class="info" id="practice">
 <h2>${L("Rhythm practice: loop four beats","四拍循环练习")}</h2>
 <p>${L("Choose a bar from the active pattern. Play it four times in a row. Slow down to 80 BPM to work on doubles. Practice doesn’t change your best or your friend’s target.","从当前已应用的谱面选一小节，连续练四次。可降到 80 BPM 练合拍。练习不改变最高分和好友目标。")}</p>
 <div id="bars" role="group" aria-label="${L("Bar","小节")}">${[1,2,3,4].map(n=>`<button type="button"><b>${L("Bar "+n,"第 "+n+" 小节")}</b><span></span></button>`).join("")}</div>
 <label for="speed">${L("Practice tempo","练习速度")}</label> <select id="speed">${tempos.map(n=>`<option value="${n}">${n} BPM</option>`).join("")}</select>
 <div class="actions"><button class="btn dark" id="loop">${L("Play 4 loops","连练四遍")} ▶</button><button class="btn" id="send-loop">${L("Share practice","分享练习")}</button></div>
 <output id="loop-status"></output>
 <p>${L("Try bar 3 of the original chart at 80 BPM. Count “one, two, three, four” out loud. Left plays all four beats; right joins on three and four. Compare the four scores, then try the whole chart. After a full game, the practice button picks the bar with the most misses.", "试试标准谱第 3 小节，选 80 BPM，一起念「一、二、三、四」。左手每拍都按，右手只在三、四加入。比较四遍得分，再回到完整谱面。每次正式挑战后，练习按钮会推荐失分最多的小节。")}</p>
 </section>
 <section class="info" id="compose"><h2>${L("Make your own two-player rhythm chart", "怎么自编双人节奏谱？")}</h2>
 <p>${L("Read across each row of four beats. Tap a square to cycle left → right → both. Use each at least twice. Try swapping the lead every bar and meeting on beat four.", "每行是一个四拍小节。点格子切换左 → 右 → 合，每种至少两拍。试试两人轮流领拍，每小节第 4 拍一起按。")}</p>
 <div id="pattern">${chart.map((n, i) => `<button data-note="${n}"><small>${i + 1}</small><b>${L(n, { L: "左", R: "右", B: "合" }[n])}</b></button>`).join("")}</div>
 <output id="pattern-state"></output>
 <div class="actions"><button id="apply-pattern" class="btn dark">${L("Use pattern", "使用这张谱")} ↑</button><button class="btn" id="send-pattern">${L("Share pattern", "分享谱面")}</button><button id="standard">${L("Restore original", "恢复标准谱")}</button></div>
 <output id="pattern-link"></output>
 ${
   portable
     ? `<a id="online" href="${origin}${base}2-player-rhythm-game/" target="_blank" rel="noopener noreferrer">${L("Play this pattern online", "在线玩这张谱")} ↗</a>`
     : `<h3>${L("Download an offline rhythm game", "下载离线双人音游")}</h3>
 <p>${L("Save these 16 beats and the selected tempo in one HTML file. Open it in a desktop browser without Wi-Fi. It includes both languages, not your scores. Share links and QR codes open the online game.", "把上方 16 拍和当前速度保存成一个 HTML 文件，电脑浏览器双击即可断网玩。内含中英文，不含成绩。分享链接和二维码会打开在线版。")}</p>
 <button class="btn" id="save-duet">${L("Download playable HTML", "下载可玩 HTML")} ↓</button><output id="save-status"></output>`
 }
 <p>${L("Share a pattern without a score, or play it and send a score to beat. The link keeps all 16 notes and the tempo. Each pattern has its own local best.", "可以直接发谱，也可以玩完再发带分数的挑战。链接保留全部 16 拍和速度，每张谱按速度单独记录本机最高分。")}</p></section>
 <section class="info"><h2>${L("How to play a rhythm game together on one keyboard", "两个人怎么用一把键盘玩节奏游戏？")}</h2>
 <p>${L("One player uses A, the other L. Test your keys first if your laptop misses double notes. On a phone, sit side by side and use one finger each. A four-beat count-in sets the tempo. The orange and purple notes should touch the white line as you tap.", "两人分别按 A 和 L。笔记本漏掉合拍时先测试键位。手机上并排坐好，每人一根手指。先跟着四拍倒数找节奏，橙色、紫色音符中心到达白线时按下。")}</p>
 <p>${L("For the original chart, practice the four bars slowly. Read each group aloud: left, right, left, both / right, left, right, both / left, left, both, both / right, right, both, both. At 80 BPM each beat lasts 750 ms; at 120 it lasts 500 ms.", "标准谱先慢练四小节，念出每组口令：左、右、左、合 / 右、左、右、合 / 左、左、合、合 / 右、右、合、合。80 BPM 每拍 750 毫秒，120 BPM 每拍 500 毫秒。")}</p>
 <h2>${L("How do we earn all 16 points?", "怎么拿到满分 16 分？")}</h2>
 <p>${L("One point per beat. Each required tap must land within 150 ms of the beat. On doubles, your taps must also be within 90 ms of each other. On single notes the other side must rest. Only the first press on each side counts per beat. Try the visual cue without audio if Bluetooth delays the click.", "每拍一分。每个音符允许提前或延后 150 毫秒；合拍时两人的按键还要相差不超过 90 毫秒。单侧有音符时另一人要停手，每拍每侧只认第一次按键。蓝牙耳机有延迟时，可关声音看白线。")}</p>
 <p>${L("When both sides play, the best score at each tempo stays in this browser. A shared score is a friendly target at the same tempo, not a verified record or a live room.", "双方都操作时，本机浏览器会按速度保留最高分。分享链接携带相同速度和目标分数，不是认证战绩，也不需要同时在线。")}</p>
 <a href="${base}play/beat/">${L("Compete instead: Beat Drop", "换成对战：节拍碰撞")} ↗</a> · <a href="${base}same-keyboard-games/">${L("More two-player keyboard games", "更多同键盘双人游戏")} ↗</a></section>`,
  });
}
