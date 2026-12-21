import { toolPage } from "./tool-page.js";
import { layout, presets, label } from "./public/rollover-rules.js";
export function rollover({ origin, base, lang, L }) {
  const name = L("Keyboard Ghosting Test", "键盘冲突测试");
  const title =
    name + L(" – Check Multiple Keys & Rollover", " · 在线多键同按与无冲测试");
  const description = L(
    "Hold multiple keys to check keyboard rollover online. Try movement plus Space, six keys or two players on one keyboard. No installation.",
    "用实体键盘在线测试多个键能否同时响应。试试移动加空格、六键同按或两人共用键盘，找到适合双人游戏的键位。",
  );
  return toolPage({
    origin,
    base,
    lang,
    L,
    name,
    title,
    description,
    category: "UtilitiesApplication",
    asset: "rollover",
    preload: "rollover-rules",
    slug: "keyboard-ghosting-test/",
    body: `
 <section id="tester" class="info">
 <div class="settings"><label for="preset">${L("Combination", "测试组合")}</label>
 <select id="preset">${Object.entries(presets)
   .map(
     ([id, keys]) =>
       `<option value="${id}">${keys.length ? keys.map(label).join(" + ") : L("Free test", "自由测试")}</option>`,
   )
   .join("")}</select>
 <button id="reset">${L("Reset", "重测")}</button></div>
 <p id="how">${L("Click the keyboard below, then hold the highlighted keys together. Esc stops the test.", "点击下方键盘，再同时按住标黄的键。按 Esc 退出测试。")}</p>
 <div id="board" tabindex="0" role="group" aria-label="${name}" aria-describedby="how">
 <div id="metrics"><b id="live"></b><b id="peak"></b></div>
 ${layout.map((row) => `<div class="key-row">${row.map((k) => `<span data-code="${k}">${label(k)}</span>`).join("")}</div>`).join("")}
 <div id="focus">${L("Click to test", "点击开始测试")}</div>
 </div>
 <output id="result" aria-live="polite"></output>
 <div id="options"><button id="apply" class="btn dark" hidden>${L("Use this pair in games", "游戏使用这组键")}</button>
 <button id="link" class="btn">${L("Copy test link", "复制测试链接")}</button></div>
 <output id="message"></output>
 <small>${L("Physical keyboard required. Only listed positions are checked while the board has focus. No keystrokes saved or sent. Links contain the preset only.", "需要实体键盘。仅在测试区获得焦点时检测图中键位。不保存或发送按键记录，链接只包含所选预设。")}</small>
 </section>
 <section class="info"><h2>${L("Which keys work for two players?", "双人共用键盘选哪组键？")}</h2>
 <p>${L("Choose A + L. Hold A, add L, then release both. Repeat starting with L. If both orders pass, save that pair for your games. Otherwise try F + J or W + ↑. Letters refer to physical QWERTY positions.", "选择 A + L，先按住 A 再加按 L，全部松开后反过来试。两种顺序都通过就可以保存为游戏键位。若有漏键，试 F + J 或 W + ↑。字母表示标准 QWERTY 的物理位置。")}</p>
 <div class="routes"><a href="${base}same-keyboard-games/">${L("Play on one keyboard", "同键盘双人对战")} ↗</a><a href="${base}2-player-rhythm-game/">${L("Play a rhythm duet", "合作节奏挑战")} ↗</a></div>
 <p><a href="${base}multi-touch-test/">${L("No physical keyboard? Test your touchscreen instead","没有实体键盘？试试多点触控测试")} ↗</a></p>
 <h2>${L("Ghosting or a blocked key?", "漏键和鬼键有什么区别？")}</h2>
 <p>${L("Hold W and D, then add Space. If Space works alone but never lights up with W and D, the combination may be blocked. A key lighting up without being pressed is a possible ghost input. Reverse the order, check shortcuts and repeat on another keyboard before blaming hardware.", "先按住 W 和 D，再加按空格。空格单独能用，但三键同按时一直不亮，可能是这组键被阻塞。没按的键却亮起，才可能是鬼键。换顺序、排查系统快捷键、换一把键盘复测，再判断是不是硬件问题。")}</p>
 <h2>${L("Does six keys mean 6KRO or NKRO?", "测到六个键就代表六键或全键无冲吗？")}</h2>
 <p>${L("No. Peak is the most keys this page saw held at once, including Shift. Try A S D J K L, then use Free test to try other groups. One successful combination cannot certify all six-key combinations or N-key rollover. Browsers cannot see events intercepted by the operating system.", "不能。峰值只是页面见过的同时按键数，包含 Shift。先测 A S D J K L，再用自由测试换其他组合。一组成功不能证明任意六键无冲或全键无冲，浏览器也看不到被系统拦截的按键。")}</p></section>`,
  });
}
