import { toolPage } from "./tool-page.js";
export function choice({ origin, base, lang, L, file = false }) {
  const name = L("Choice Reaction Time Test", "选择反应时测试");
  const worksheet = {
    name: L(
      "Choice reaction time experiment worksheet",
      "选择反应时实验记录单",
    ),
    path: "/print/choice-lab-" + lang.slice(0, 2) + ".pdf",
  };
  return toolPage({
    worksheet,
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
      "Tap GO or press its key. Compare speed and accuracy with 2 or 4 choices. Play 12 trials or try a Hick’s law experiment with a free worksheet and CSV.",
      "看到 GO，点亮起的方块或按对应字母键。二选一或四选一，12 次挑战比速度和正确率。还可完成四局希克定律实验，下载实验单和 CSV。",
    ),
    slug: "choice-reaction-time-test/",
    category: "GameApplication",
    asset: "choice",
    preload: "choice-rules",
    body: `
<section id="board" aria-label="${name}">
<div class="modes-row"><button data-size="2" aria-pressed="true">${L("2 choices", "二选一")}</button><button data-size="4" aria-pressed="false">${L("4 choices", "四选一")}</button></div>
<p id="target" hidden></p>
<p id="block" hidden></p>
<div id="steps" aria-hidden="true"></div>
<div id="cue" role="status">${L("Get ready", "准备好了吗？")}</div>
<div id="tiles"></div>
<div class="play-row"><button id="begin" class="btn dark" disabled>${L("Start test", "开始挑战")}</button> <button id="stop" hidden>${L("Cancel", "退出本局")}</button></div>
<div id="results" hidden></div>
</section>
<noscript>${L("Enable JavaScript to play.", "请启用 JavaScript 开始游戏。")}</noscript>
<section class="info" id="experiment">
<h2>${L("Hick’s law experiment: 2 vs 4 choices", "希克定律实验：二选一和四选一")}</h2>
<p>${L("Does doubling the number of choices slow you down? Practise both modes above, then pick an order for four blocks of 12 trials. Use the same device and input throughout. Ask a partner to start in the opposite order.", "选项翻倍，你会变慢吗？先在上方练习两种模式，再选一个顺序，完成四局，每局 12 次。全程保持设备和操作方式不变，同伴可选相反顺序。")}</p>
<div id="orders"><button class="btn dark" data-first="2" disabled>${L("Start", "开始")} 2 → 4 → 4 → 2</button><button class="btn" data-first="4" disabled>${L("Start", "开始")} 4 → 2 → 2 → 4</button></div>
<div id="lab" hidden>
<div id="report" role="status"></div>
<button class="btn dark" id="advance" hidden></button>
<button class="btn" id="csv" hidden>${L("Save trials · CSV", "下载记录 · CSV")}</button>
<button id="end-lab">${L("Exit and clear", "退出并清空")}</button>
</div>
<p>${L("Save before exiting, switching languages or reloading. Trial data stays in this tab. Sharing the activity link sends no results.", "逐次记录只在当前标签页保留，退出、切换语言或刷新前请下载。分享实验链接不含成绩。")}</p>
<a id="sheet" href="${worksheet.path}" download>${L("Printable A4 worksheet", "A4 实验记录单")} · PDF ↓</a>
<p>${file ? L("Offline edition · Links to other games, activity links and score cards point to the online site.", "离线版 · 其他游戏、分享链接及成绩卡均指向在线网站。") : `<a id="download-lab" href="https://github.com/chcbz/game/releases/download/choice-lab-v1/hugh-choice-lab.zip" rel="noreferrer">${L("Offline classroom kit · ZIP", "离线课堂包 · ZIP")} ↓</a> · ${L("Extract and open the English or Chinese HTML in a desktop browser.", "解压后在电脑浏览器打开对应语言的 HTML 文件。")}`}</p>
<button id="copy-lab">${L("Copy activity link", "复制实验链接")}</button> <output id="link-state"></output>
<h3>${L("What does Hick’s law predict?", "希克定律预测什么？")}</h3>
<p>${L("With equally likely signals, response time tends to increase with the logarithm of the number of alternatives. Going from 2 to 4 choices adds one bit of information, not a prediction that time doubles. This short demonstration cannot establish the shape of a curve.", "当信号等概率出现时，反应时间通常随选项数的对数增加。从两个选项增至四个，信息量增加 1 比特，并不意味着用时翻倍。只测两个条件，不能证明曲线形状。")}</p>
<p>${L("For each mode, pool correct times from both blocks and find the median. Do not average the two medians. Check accuracy first: fewer hits may mean you traded accuracy for speed. A positive 4 minus 2 difference means four choices were slower.", "每种模式合并两局答对的用时，再取中位数，不是把两局中位数求平均。先看答对次数，答对更少可能是为了速度牺牲了准确率。四选一减二选一为正，表示四选一更慢。")}</p>
<a href="https://doi.org/10.1080/17470215208416600" rel="noreferrer">W. E. Hick (1952) · On the Rate of Gain of Information ↗</a>
</section>
<section class="info"><h2>${L("Two choices or four: what changes?", "二选一和四选一，区别在哪？")}</h2>
<p>${L("Rest your index fingers on F and J. In four-choice mode add your middle fingers on D and K. On a phone, tap the matching tile instead. Each signal is independent: the same tile can light up twice in a row.", "两手食指放在 F、J 键上。切换到四选一时，再把中指放在 D、K 上。手机直接点对应方块。每轮信号独立随机，同一个方块可能连续亮起。")}</p>
<p>${L("Compare runs with similar accuracy. Unlike a simple reaction test, you must choose a response. A longer time can reflect both the extra decision and a less familiar finger movement.", "比较正确率相近的成绩。和看到信号就按的简单反应测试不同，你还要选择按哪个键。变慢可能是因为判断更复杂，也可能是中指不如食指灵活。")}</p>
<h2>${L("How is the winner decided?", "怎样才算赢？")}</h2>
<p>${L("More correct answers win. On a tie, the lower median of correct times wins. For example, 12/12 at 410 ms beats 11/12 at 320 ms. An early press, wrong tile or no answer within two seconds costs one trial. For an even number of correct answers the median is the average of the middle pair, rounded to milliseconds.", "先比答对次数，相同再比正确反应时间的中位数，越短越好。例如全对、410 毫秒胜过答对 11 次、320 毫秒。抢跑、按错或两秒内未按均算失误。答对次数为偶数时，取中间两个用时的平均值，四舍五入到毫秒。")}</p>
<p>${L("Display, browser and input delays affect results. This is a game, not a medical assessment. Challenge links carry the mode and score, not the sequence or trial log.", "屏幕、浏览器和输入设备延迟都会影响结果。游戏不作医学评估。分享链接只含模式和成绩，不含出题顺序或逐轮记录。")}</p>
<a href="${base}reaction-time-test/">${L("Compare simple visual and sound reaction times", "对比简单视觉与听觉反应时间")} ↗</a> · <a href="${base}play/flash/">${L("Race a friend on one screen", "同屏双人抢拍")} ↗</a></section>`,
  });
}
