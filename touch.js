import { toolPage } from "./tool-page.js";
import { columns, rows } from "./public/touch-rules.js";
export function touch({ origin, base, lang, L }) {
  const name = L("Multi Touch Test", "多点触控测试");
  return toolPage({
    origin,
    base,
    lang,
    L,
    name,
    title:
      name +
      L(
        " Online – Touchscreen & Two-Finger Check",
        " · 在线触屏检测与双指同按",
      ),
    description: L(
      "Test your touchscreen online. Hold several fingers on the grid, check the peak count or play five rounds together on one phone.",
      "在下方同时按住多根手指，查看触点峰值。也可以两个人用一部手机，挑战五轮双指同按。",
    ),
    slug: "multi-touch-test/",
    asset: "touch",
    preload: "touch-rules",
    category: "UtilitiesApplication",
    body: `<section id="test" aria-label="${name}">
 <div id="switch"><button id="free" aria-pressed="true">${L("Touch test", "触屏检测")}</button><button id="sync" aria-pressed="false">${L("Two fingers", "双人同按")}</button><button id="reset">${L("Reset", "重测")} ↻</button></div>
 <div id="stats"><span>${L("Now", "当前")} <b id="now">0</b></span><span>${L("Peak", "峰值")} <b id="peak">0</b></span><span id="progress"></span></div>
 <div id="surface" aria-describedby="hint">${Array.from({ length: columns * rows }, () => "<span></span>").join("")}</div>
 <output id="hint" aria-live="polite"></output>
 </section>
 <div class="routes"><a href="${base}same-phone-games/">${L("Play on one phone", "一部手机双人游戏")} ↗</a><a href="${base}2-player-rhythm-game/">${L("Rhythm duet", "双人节奏合拍")} ↗</a><button id="copy">${L("Copy test link", "复制测试链接")}</button></div>
 <output id="copied"></output>
 <section class="info"><h2>${L("How many fingers can my phone detect?", "手机能识别几根手指？")}</h2>
 <p>${L("On an iPhone, Android phone or touchscreen computer, hold one finger on the grid. Add fingers one by one without lifting. Now counts simultaneous contacts inside the pad, not taps. Peak is the highest count observed since reset. A mouse or stylus does not count.", "在 iPhone、安卓手机或触屏电脑上，按住一格不放，逐根增加手指。「当前」是测试区内同时按住的触点数，不是累计点击数；「峰值」是重测后观察到的最大值。鼠标和触控笔不计入。")}</p>
 <h2>${L("How do I check for missed touches?", "触屏有一块没反应，怎么排查？")}</h2>
 <p>${L("In Touch test, drag slowly through all 24 squares. A tick means the browser saw a touch there. Tap any unmarked square directly. Fast swipes can skip samples. Rotate and reset to compare. A blank cell alone does not prove a dead zone.", "在触屏检测模式下缓慢划过 24 格。打勾表示浏览器在该格收到过触点。快速滑动可能跳过采样，没亮的格子请单独点按，再旋转手机重测。格子没亮不能单独证明屏幕损坏。")}</p>
 <h2>${L("Can two players press at once?", "两个人可以同时按吗？")}</h2>
 <p>${L("Choose Two fingers. One player holds A, the other B. Keep both pressed for half a second, lift both fingers and find the next pair. Complete five pairs. If a touch drops, try away from screen edges. System gestures can interrupt a test, so this is not a hardware limit or latency measurement.", "选「双人同按」，一人按 A，另一人按 B。两人同时保持半秒，全部松手再找下一组，共五组。若触点消失，试试避开屏幕边缘。系统手势可能中断测试，这里不能测硬件上限或触控延迟。")}</p>
 <p>${L("The grid only checks touches that begin inside it. Touch positions and results stay in memory on this page. The link shares only the mode. Scroll beside the grid.", "仅检测从测试区内开始的触摸。位置和结果只留在当前页面内存中，链接只分享模式。请从格子旁边滑动页面。")}</p>
 <a href="${base}keyboard-ghosting-test/">${L("Using a keyboard? Test multiple keys instead", "用实体键盘？试试多键冲突测试")} ↗</a></section>`,
  });
}
