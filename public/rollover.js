import { presets, label, tester } from "./rollover-rules.js";
const $ = (id) => document.getElementById(id);
const L = (a, b) => (document.documentElement.lang === "en" ? a : b);
const board = $("board"),
  select = $("preset"),
  cells = [...board.querySelectorAll("[data-code]")];
let test;
function render() {
  const target = presets[select.value],
    { peak, passed, forward, reverse } = test.status;
  for (const cell of cells) {
    const code = cell.dataset.code;
    cell.classList.toggle("goal", target.includes(code));
    cell.classList.toggle("down", test.down.has(code));
  }
  $("live").textContent = L("Held: ", "当前：") + test.down.size;
  $("peak").textContent = L("Peak: ", "峰值：") + peak;
  $("focus").textContent =
    document.activeElement === board
      ? L("Listening · Esc to stop", "测试中 · Esc 退出")
      : L("Click to test", "点击开始测试");
  $("apply").hidden = target.length !== 2;
  $("apply").disabled = !passed;
  const missing = target.filter((c) => !test.down.has(c)).map(label);
  const extra = [...test.down].filter((c) => !target.includes(c)).map(label);
  const names = target.map(label);
  $("result").textContent = !target.length
    ? L(
        "Free test · Hold any of the keys shown.",
        "自由测试 · 同时按住图中任意键。",
      )
    : extra.length
      ? L("Other keys: ", "额外按键：") +
        extra.join(" + ") +
        L(" · Release all and retry", " · 请全部松开重试")
      : !passed && !missing.length && !forward && !reverse
        ? L("Release all keys and retry", "请全部松开重试")
        : passed
          ? L("✓ Detected together", "✓ 已检测到同按") +
            (target.length === 2
              ? L(" in both orders", "，两个顺序均通过")
              : "")
          : forward || reverse
            ? L("Release all, then hold ", "全部松开，再依次按住 ") +
              (forward ? names.reverse() : names).join(" → ")
            : test.down.size
              ? L("Still needed: ", "还需按住：") + missing.join(" + ")
              : L("Hold together: ", "同时按住：") + names.join(" + ");
}
const fragment = () => "#test/" + select.value;
function reset() {
  test = tester(select.value);
  $("apply").textContent = L("Use this pair in games", "游戏使用这组键");
  $("language").hash = fragment();
  $("message").textContent = "";
  $("how").textContent =
    presets[select.value].length === 2
      ? L(
          "Hold one, add the other. Release both and reverse the order.",
          "先按住一个键再加按另一个，全部松开后反过来试。",
        )
      : L(
          "Click the keyboard below and hold the highlighted keys together. Free test accepts any shown keys.",
          "点击下方键盘，再同时按住标黄的键。自由测试可按图中任意键。",
        );
  render();
}
function load() {
  const id = location.hash.slice(6);
  select.value =
    location.hash.startsWith("#test/") && Object.hasOwn(presets, id)
      ? id
      : "move";
  reset();
}
select.onchange = () => {
  history.replaceState(null, "", fragment());
  reset();
  board.focus();
};
$("reset").onclick = () => {
  reset();
  board.focus();
};
board.onclick = () => board.focus();
board.onfocus = render;
function clear() {
  test.clear();
  render();
}
window.addEventListener("blur", clear);
board.onblur = clear;
document.addEventListener("visibilitychange", clear);
board.onkeydown = (e) => {
  if (e.key === "Escape") return board.blur();
  if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) {
    clear();
    return;
  }
  if (!e.repeat && test.press(e.code)) render();
  if (test.down.has(e.code)) e.preventDefault();
};
board.onkeyup = (e) => {
  test.release(e.code);
  render();
};
$("apply").onclick = () => {
  if (!test.status.passed || presets[select.value].length !== 2) return;
  try {
    localStorage.setItem("chcbz-party-v1:keys", select.value);
    $("apply").textContent = L("Saved ✓", "已保存 ✓");
    $("message").textContent =
      L("Saved for games in this browser: ", "本浏览器游戏已改用：") +
      presets[select.value].map(label).join(" + ");
  } catch {
    $("message").textContent = L(
      "Storage unavailable. Select this pair in the game.",
      "无法保存，请在游戏中手动选择这组键。",
    );
  }
};
$("link").onclick = async () => {
  const url = location.origin + location.pathname + fragment();
  try {
    await navigator.clipboard.writeText(url);
    $("message").textContent = L("Test link copied", "已复制测试链接");
  } catch {
    $("message").textContent = url;
  }
};
window.addEventListener("hashchange", load);
load();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
