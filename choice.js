import { toolPage } from "./tool-page.js";
export function choice({ origin, base, lang, L }) {
  const name = L("Choice Reaction Time Test", "选择反应时测试");
  return toolPage({
    origin,
    base,
    lang,
    L,
    name,
    title:
      name +
      L(
        " – 2 or 4 Keys, Speed & Accuracy",
        " · 二选一和四选一在线反应速度游戏",
      ),
    description: L(
      "Tap the tile marked GO or press its key. Try 12 random signals with two or four choices, then compare accuracy and median reaction time in milliseconds.",
      "看到 GO，点亮起的方块或按对应字母键。任选二选一或四选一模式，完成 12 次随机信号挑战，对比正确率与反应时间中位数。",
    ),
    slug: "choice-reaction-time-test/",
    category: "GameApplication",
    asset: "choice",
    preload: "choice-rules",
    body: `
<section id="board" aria-label="${name}">
<div class="modes-row"><button data-size="2" aria-pressed="true">${L("2 choices", "二选一")}</button><button data-size="4" aria-pressed="false">${L("4 choices", "四选一")}</button></div>
<p id="target" hidden></p>
<div id="steps" aria-hidden="true"></div>
<div id="cue" role="status">${L("Get ready", "准备好了吗？")}</div>
<div id="tiles"></div>
<div class="play-row"><button id="begin" class="btn dark" disabled>${L("Start test", "开始挑战")}</button> <button id="stop" hidden>${L("Cancel", "退出本局")}</button></div>
<div id="results" hidden></div>
</section>
<noscript>${L("Enable JavaScript to play.", "请启用 JavaScript 开始游戏。")}</noscript>
<section class="info"><h2>${L("Two choices or four: what changes?", "二选一和四选一，区别在哪？")}</h2>
<p>${L("Rest your index fingers on F and J. In four-choice mode add your middle fingers on D and K. On a phone, tap the matching tile instead. Each signal is independent: the same tile can light up twice in a row.", "两手食指放在 F、J 键上。切换到四选一时，再把中指放在 D、K 上。手机直接点对应方块。每轮信号独立随机，同一个方块可能连续亮起。")}</p>
<p>${L("For a quick experiment, play 2 → 4 → 4 → 2 on the same device. Compare runs with similar accuracy. Unlike a simple reaction test, you must choose a response. A longer time can reflect both the extra decision and a less familiar finger movement.", "试试用同一台设备按 2 → 4 → 4 → 2 的顺序玩四局，比较正确率相近的成绩。和看到信号就按的简单反应测试不同，你还要选择按哪个键。变慢可能是因为判断更复杂，也可能是中指不如食指灵活。")}</p>
<h2>${L("How is the winner decided?", "怎样才算赢？")}</h2>
<p>${L("More correct answers win. On a tie, the lower median of correct times wins. For example, 12/12 at 410 ms beats 11/12 at 320 ms. An early press, wrong tile or no answer within two seconds costs one trial. For an even number of correct answers the median is the average of the middle pair, rounded to milliseconds.", "先比答对次数，相同再比正确反应时间的中位数，越短越好。例如全对、410 毫秒胜过答对 11 次、320 毫秒。抢跑、按错或两秒内未按均算失误。答对次数为偶数时，取中间两个用时的平均值，四舍五入到毫秒。")}</p>
<p>${L("Display, browser and input delays affect results. This is a game, not a medical assessment. Challenge links carry the mode and score, not the sequence or trial log.", "屏幕、浏览器和输入设备延迟都会影响结果。游戏不作医学评估。分享链接只含模式和成绩，不含出题顺序或逐轮记录。")}</p>
<a href="${base}reaction-time-test/">${L("Compare simple visual and sound reaction times", "对比简单视觉与听觉反应时间")} ↗</a> · <a href="${base}play/flash/">${L("Race a friend on one screen", "同屏双人抢拍")} ↗</a></section>`,
  });
}
