import { toolPage } from "./tool-page.js";
import { limits } from "./public/mouse-rules.js";
export function mouse({ origin, base, lang, L }) {
  const name = L("Mouse Double Click Test", "鼠标双击测试");
  return toolPage({
    origin,
    base,
    lang,
    L,
    name,
    title:
      name +
      L(
        " Online – Left, Right & Middle Buttons",
        " · 左键、右键和中键连点检测",
      ),
    description: L(
      "Does your mouse click twice when you press once? Try 10 paced clicks, compare short gaps in milliseconds and check left, right or middle clicks. No download.",
      "鼠标单击变双击？按提示慢点 10 次，查看多出来的按下次数和最短间隔。支持左键、右键、滚轮中键，浏览器本地检测，无需下载。",
    ),
    slug: "mouse-double-click-test/",
    asset: "mouse",
    preload: "mouse-rules",
    category: "UtilitiesApplication",
    body: `<section class="mouse-box" aria-label="${name}">
 <div class="options">
 <label>${L("Button", "按键")} <select id="button"><option value="left">${L("Left", "左键")}</option><option value="right">${L("Right", "右键")}</option><option value="middle">${L("Middle", "中键")}</option></select></label>
 <label>${L("Test", "模式")} <select id="mode"><option value="slow">${L("10 slow clicks", "慢点 10 次")}</option><option value="free">${L("Free clicks", "自由点击")}</option></select></label>
 <label>${L("Short gap", "短间隔")} <select id="limit">${limits.map((n) => `<option value="${n}" ${n === 80 ? "selected" : ""}>&lt; ${n} ms</option>`).join("")}</select></label>
 <button id="reset">${L("Reset", "重测")} ↻</button></div>
 <div id="mouse-pad" aria-live="polite"><strong id="prompt">${L("Loading…", "加载中…")}</strong><span id="cue"></span></div>
 <div class="readings">${["downs", "short", "last", "min"].map((id, i) => `<div>${L(["Presses", "Short gaps", "Last gap", "Shortest"][i], ["按下次数", "短间隔次数", "上次间隔", "最短间隔"][i])}<b id="${id}">—</b></div>`).join("")}</div>
 <div id="history"></div><small id="legend" hidden>${L("Last 10 intervals, oldest first. ! marks a gap below the selected limit.", "最近 10 个间隔，从早到晚排列。! 表示小于所选阈值。")}</small><output id="note"></output>
 <div class="links"><button id="copy-settings">${L("Copy test settings link", "复制测试设置链接")}</button><a id="race" href="${base}cps-test/">${L("Try the CPS test", "挑战点击手速")} ↗</a></div>
 <output id="copied"></output>
 </section>
 <noscript>${L("Enable JavaScript to measure clicks.", "请开启 JavaScript 测量点击间隔。")}</noscript>
 <section class="info">
 <h2>${L("How do I test a mouse that double clicks on a single click?", "鼠标单击变双击怎么测？")}</h2>
 <p>${L("Select a button and press it once inside the pad each time Click appears. Release it fully. Wait for the next prompt, even if you think a click was missed. Ten prompts should produce ten presses. Extra presses during a 700 ms wait count toward the total, not the next prompt.", "选择要测的按键。每次出现「点一下」时，在色块内只按一次并完全松开。即使感觉没点上，也先等下一次提示。10 次提示应对应 10 次按下。每次等待 700 毫秒，期间多出的按下只计入总数，不会跳到下一次提示。")}</p>
 <p>${L("For example, 11 presses across 10 prompts with one 23 ms gap means the browser saw one extra press. If you clicked only once per prompt, reset and repeat. Try another mouse on the same computer, then the same mouse on a second computer. Check button remapping or macros before blaming the switch.", "例如，按提示慢点 10 次却记录到 11 次按下，其中一次间隔仅 23 毫秒，说明浏览器多收到一次按下。若确认没有多按，先重测，再在原电脑上换鼠标、用原鼠标换电脑对照。也要排查按键映射和宏设置。")}</p>
 <h2>${L("Short interval or browser double click?", "短间隔就等于系统双击吗？")}</h2>
 <p>${L("No. The test measures time from one press to the next, not the time a button stays down. The 40, 80 and 120 ms filters are comparison tools, not hardware fault thresholds. Free clicks also shows left-button dblclick events reported by the browser. These depend on timing, pointer movement and system settings. Two deliberate fast clicks can be entirely normal.", "不是。这里测的是两次按下之间的时间，不是按住的时长。40、80、120 毫秒只是筛选条件，不是硬件故障标准。自由点击模式还会单列浏览器报告的左键双击事件，它受系统设置、速度和指针移动影响。主动快速点两次也可能完全正常。")}</p>
 <h2>${L("Can I test right click or the scroll wheel button?", "右键和滚轮中键能测吗？")}</h2>
 <p>${L("Yes. Choose Right or Middle and click without holding another button. Menus and auto-scroll are suppressed only on the pad where supported. Swapped buttons and trackpads can report logical rather than physical buttons. Touch and pen input do not count. Changing a setting resets the run. Measurements stay on this page; the link contains settings only.", "可以。选右键或中键，单独按下，不要同时按住其他键。仅在测试区内尝试阻止右键菜单和中键滚动。按键互换或使用触控板时，浏览器报告的可能是映射后的按键。触屏和手写笔不计入。更改设置会重测，数据只留在本页，链接只带设置。")}</p>
 <div class="links"><a href="${base}multi-touch-test/">${L("Touchscreen test", "多点触控测试")} ↗</a><a href="${base}keyboard-ghosting-test/">${L("Keyboard test", "键盘冲突测试")} ↗</a><a href="${base}play/tug/">${L("2 player tap battle", "双人能量拔河")} ↗</a></div>
 </section>`,
  });
}
