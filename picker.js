import { games } from "./public/catalog.js";
import { toolPage } from "./tool-page.js";
export function picker({ origin, base, lang, L }) {
  const title = L(
    "Random Game Picker Wheel – 12 Free Mini Games, No Repeats",
    "随机游戏转盘 · 12 款免费小游戏不重复抽取",
  );
  const name = L("Random Game Picker Wheel", "随机游戏转盘");
  const description = L(
    "Spin for a free mini game. Play on one phone or keyboard with a friend or the CPU. Share a draw of up to 12 games without repeats.",
    "从 12 款小游戏里随机抽一款。两人共用手机或键盘，也能单人挑战电脑。可自选游戏、分享抽签顺序，每轮不重复。",
  );
  return toolPage({
    origin,
    base,
    lang,
    L,
    title,
    name,
    description,
    slug: "random-game-picker/",
    category: "GameApplication",
    asset: "picker",
    preload: "wheel",
    body: `
<section id="picker" aria-label="${name}">
 <div class="dial"><div id="disc" aria-hidden="true"></div></div>
 <div class="choices">
 <div id="draw" role="status"><strong id="pick-title">${L("What should we play?", "这局玩什么？")}</strong><p id="pick-rule"></p></div>
 <div class="actions" id="launch" hidden><a id="duel" class="btn dark">${L("Play 2P", "双人开战")} ↗</a><a id="solo" class="btn">${L("vs CPU", "人机练习")} ↗</a></div>
 <div class="actions"><button id="spin" class="btn" disabled>${L("Spin the wheel", "转动转盘")}</button><button id="reset" disabled>${L("Reset draw", "重置抽签")}</button></div>
 <details id="custom"><summary>${L("Choose games", "自选游戏")} · <span id="size">12</span></summary>
 <fieldset id="pool"><legend>${L("Changing the list starts a fresh draw.", "更换候选游戏会重新抽签。")}</legend>
 <div class="presets"><button data-set="all">${L("All", "全部")}</button><button data-set="reflex">${L("Reflexes", "反应")}</button><button data-set="timing">${L("Timing", "节奏计时")}</button><button data-set="clear">${L("Clear", "清空")}</button></div>
 <div class="checklist">${games.map(([id, , en, cn]) => `<label><input type="checkbox" checked value="${id}">${L(en, cn)}</label>`).join("")}</div>
 </fieldset></details>
 <p id="drawn"></p>
 <button id="send-draw" hidden>${L("Share draw & QR", "分享抽签和二维码")} ↗</button>
 <output id="message"></output><canvas hidden id="draw-code" width="336" height="336" aria-label="${L("Scan to open this draw", "扫码打开同一轮抽签")}"></canvas>
 </div>
</section>
<noscript>${L("Enable JavaScript to spin or choose a game below.", "请启用 JavaScript 转动转盘，或直接从下方选游戏。")}</noscript>
<section class="info"><h2>${L("How to pick a game without repeats", "怎么抽游戏才不会重复？")}</h2>
<p>${L("Pick at least two games and spin. The next spin removes the previous winner. Each game can appear only once in a draw. Reset to shuffle again. Play on one device with A and L, tap opposite sides of a phone, or pick vs CPU to practise alone.", "选至少两款游戏后转动转盘。每次再转时，会移除上次抽中的游戏。一轮内每款只会出现一次，重置后重新打乱。两人可用 A 和 L 或点手机两侧，也可以选人机练习。")}</p>
<h2>${L("Can friends play the same draw?", "朋友能玩同一套游戏吗？")}</h2>
<p>${L("Share after a spin. The link and QR open the current pick and preserve the remaining order. Play links start matching rounds on separate devices. They don’t connect players online or share scores.", "转完后分享链接或二维码，朋友能看到当前结果，之后的抽取顺序也相同。双方可在各自设备开启同一组回合，不是实时联机，也不传成绩。")}</p>
<h2>${L("All 12 games on the wheel", "转盘上的 12 款小游戏")}</h2>
<div class="game-list">${games.map(([id, , en, cn, rule, ruleZh]) => `<div><a href="${base}play/${id}/">${L(en, cn)} ↗</a><small>${L(rule, ruleZh)}</small></div>`).join("")}</div>
</section>`,
  });
}
