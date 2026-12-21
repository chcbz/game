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
      L(" Online – Full Screen & Two Fingers", " · 全屏断触检测与双指同按"),
    description: L(
      "Test your touchscreen online. Check 96 zones in full screen, count simultaneous touches or play a two-finger challenge on one phone.",
      "全屏划过 96 格，排查手机屏幕断触。也可测多指同按峰值，或两个人用一部手机挑战五轮双指同按。",
    ),
    slug: "multi-touch-test/",
    asset: "touch",
    preload: "touch-rules",
    category: "UtilitiesApplication",
    body: `<a id="screen-link" href="#screen">${L("Full screen touch test · 96 zones", "全屏断触测试 · 96 格")} ↓</a>
 <section id="test" aria-label="${name}">
 <div id="switch"><button id="free" aria-pressed="true">${L("Touch test", "触屏检测")}</button><button id="sync" aria-pressed="false">${L("Two fingers", "双人同按")}</button><button id="reset">${L("Reset", "重测")} ↻</button></div>
 <div id="stats"><span>${L("Now", "当前")} <b id="now">0</b></span><span>${L("Peak", "峰值")} <b id="peak">0</b></span><span id="progress"></span></div>
 <div id="surface" aria-describedby="hint">${Array.from({ length: columns * rows }, () => "<span></span>").join("")}</div>
 <output id="hint" aria-live="polite"></output>
 </section>
 <div class="routes"><a href="${base}same-phone-games/">${L("Play on one phone", "一部手机双人游戏")} ↗</a><a href="${base}2-player-rhythm-game/">${L("Rhythm duet", "双人节奏合拍")} ↗</a><button id="copy">${L("Copy test link", "复制测试链接")}</button></div>
 <output id="copied"></output>
 <section class="info" id="screen">
 <h2>${L("Full screen touch test: how to check for dead zones", "全屏触摸测试：手机屏幕断触怎么测？")}</h2>
 <p>${L("Drag one finger slowly along each row. Move the toolbar to reach the cells behind it. Lift your finger and tap any dark square directly. Only sampled touches turn green; a fast swipe may leave gaps.", "用一根手指逐行缓慢划过，点「移栏」检查被挡住的格子。抬手后单独点按暗格。只有实际收到触摸的格子才变绿，快速划动可能漏采。")}</p>
 <button id="scan" class="btn dark" disabled>${L("Start full screen test", "开始全屏测试")} ↗</button>
 <button id="copy-scan" class="btn">${L("Copy test link", "复制测试链接")}</button>
 <output id="scan-link"></output>
 <div id="review" hidden><output id="total"></output><div id="map" aria-hidden="true"></div>
 <button class="btn" id="next-pair">${L("Try the two-finger challenge", "挑战双人同按")} →</button></div>
 <p>${L("Where full screen is unavailable, the grid fills the browser viewport. System gestures, camera cutouts and browser bars can hide the edges. Rotating or resizing clears the grid. Repeat in landscape: a gap alone does not prove a hardware fault.", "不支持全屏时，网格铺满浏览器可用区域。系统手势、摄像头开孔或地址栏可能遮挡边缘。旋转或改变窗口大小会清空网格。换横屏复测，不能仅凭空格判定硬件损坏。")}</p>
 </section>
 <dialog id="scanner" aria-label="${L("Touch coverage", "触屏覆盖")}">
 <div id="zones" aria-hidden="true"></div>
 <div id="scan-tools">
 <output id="coverage"></output>
 <button id="swap">${L("Move bar", "移栏")} ↕</button>
 <button id="wipe">${L("Reset", "重测")}</button>
 <button id="finish">${L("Done", "结束")} ✓</button>
 <small id="tip"></small>
 </div></dialog>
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
