import { games } from "./public/catalog.js";
import { toolPage } from "./tool-page.js";
export const cardKit = "https://github.com/chcbz/game/releases/download/cards-v1/hugh-game-cards.zip";
export function picker({ origin, base, lang, L }) {
  const title = L(
    "Random Game Picker Wheel – 12 Free Mini Games, No Repeats",
    "随机游戏转盘 · 12 款免费小游戏不重复抽取",
  );
  const name = L("Random Game Picker Wheel", "随机游戏转盘");
  const worksheet = {
    path: "/print/game-cards-" + lang.slice(0, 2) + ".pdf",
    name: L(
      "12 printable brain break game cards with QR codes",
      "12 张可打印的课间小游戏二维码抽签卡",
    ),
  };
  const illustration = {
    path: "/rounds/" + lang.slice(0, 2) + "-deck.png",
    caption: L("Printable Quick Draw card with two-player rules and QR code", "闪电抢拍抽签卡示例，含双人玩法和开玩二维码"),
    width: 1050,
    height: 1011,
  };
  const description = L(
    "Spin for a free mini game. Play on one phone or keyboard with a friend or the CPU. Print 12 game cards or play offline on one classroom computer.",
    "从 12 款小游戏里随机抽一款。两人共用手机或键盘，也能单人挑战电脑。不重复抽签，也能打印二维码游戏卡，下载离线课堂包。",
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
    worksheet,
    archive: {
      name: L("Offline classroom games with 12 printable cards", "离线课堂游戏包与 12 张可打印游戏卡"),
      url: cardKit,
    },
    illustration,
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
<section class="info" id="cards">
<a class="deck-example" href="${base}play/flash/"><img src="${illustration.path}" alt="${illustration.caption}" loading="lazy" width="${illustration.width}" height="${illustration.height}"></a>
<h2>${L("Printable brain break cards · 12 two-player games", "可打印的课间小游戏抽签卡 · 12 款双人游戏")}</h2>
<p>${L("Print the two A4 sheets and cut along the dashed lines. Shuffle face down. Each pair draws one card, scans the code and chooses Play 2P on one device. Set played cards aside and swap partners. A first visit needs internet access.", "用两张 A4 纸打印，沿虚线剪开。卡片背面朝上洗匀，每两人抽一张，用一台设备扫码，选「双人开战」。玩过的卡放在一旁，换搭档再抽。首次打开游戏需要联网。")}</p>
<a id="deck-pdf" href="${worksheet.path}">${L("Download all 12 game cards · PDF", "下载全部 12 张游戏卡 · PDF")} ↓</a>
<p>${L("Want a shorter game? Use Choose games above, then print your selection or just the games left on the wheel. Each card has the rules and a link you can tap in the PDF.", "只想玩几款？在上方「自选游戏」里勾选，再打印选中的卡片。转过转盘后，还能只打印没抽过的游戏。每张卡都有玩法，在 PDF 中也能点击链接开玩。")}</p>
<div class="actions"><button class="btn dark" id="print-picked" disabled>${L("Print selected", "打印所选")} · <span id="deck-size">12</span></button>
<button class="btn" id="print-rest" hidden>${L("Print remaining", "打印未抽")} · <span id="rest-size"></span></button></div>
<output id="deck-note"></output>
<h3>${L("How can a class play without Wi-Fi or phones?", "教室没网、没有手机，怎么用抽签卡玩游戏？")}</h3>
<p>${L("Download the ZIP before class. Extract it and open hugh-cards.html in a desktop browser. Choose a language, then pick the number on the paper card. No printer? Use Draw a card. It sets each pick aside until you undo or reset. Reloading or changing language resets the deck.", "课前下载 ZIP，解压后用电脑浏览器打开 hugh-cards.html。先选语言，再按纸卡编号开局，不用扫码。没有打印机就点「随机抽卡」。已抽的卡不会再抽到，可以撤销或重置。刷新或切换语言会重新洗牌。")}</p>
<p>${L("For six players, form three pairs. Take turns at one keyboard with A and L. Play one round per pair, close the result with × and swap partners after all three cards. The QR codes only open the online version.", "例如六人分三组，轮流用同一台电脑，分别按 A 和 L 对战。每组玩一回合，在结果页点 × 换组。抽完三张卡再换搭档。卡片二维码仅用于联网玩网页版。")}</p>
<a id="cards-zip" href="${cardKit}" rel="noreferrer">${L("Download the offline classroom kit · ZIP on GitHub", "从 GitHub 下载离线课堂包 · ZIP")} ↓</a>
</section>
<section class="info"><h2>${L("How to pick a game without repeats", "怎么抽游戏才不会重复？")}</h2>
<p>${L("Pick at least two games and spin. The next spin removes the previous winner. Each game can appear only once in a draw. Reset to shuffle again. Play on one device with A and L, tap opposite sides of a phone, or pick vs CPU to practise alone.", "选至少两款游戏后转动转盘。每次再转时，会移除上次抽中的游戏。一轮内每款只会出现一次，重置后重新打乱。两人可用 A 和 L 或点手机两侧，也可以选人机练习。")}</p>
<h2>${L("Can friends play the same draw?", "朋友能玩同一套游戏吗？")}</h2>
<p>${L("Share after a spin. The link and QR open the current pick and preserve the remaining order. Play links start matching rounds on separate devices. They don’t connect players online or share scores.", "转完后分享链接或二维码，朋友能看到当前结果，之后的抽取顺序也相同。双方可在各自设备开启同一组回合，不是实时联机，也不传成绩。")}</p>
<h2>${L("All 12 games on the wheel", "转盘上的 12 款小游戏")}</h2>
<div class="game-list">${games.map(([id, , en, cn, rule, ruleZh], i) => `<div><a href="${base}play/${id}/">№ ${String(i + 1).padStart(2, "0")} · ${L(en, cn)} ↗</a><small>${L(rule, ruleZh)}</small></div>`).join("")}</div>
</section>`,
  });
}
