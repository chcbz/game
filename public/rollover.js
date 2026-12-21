import { presets, label, tester, jumpGuide } from "./rollover-rules.js";
const $ = (id) => document.getElementById(id);
const L = (a, b) => (document.documentElement.lang === "en" ? a : b);
const board = $("board"),
  select = $("preset"),
  cells = [...board.querySelectorAll("[data-code]")];
let test;
const steps = [...document.querySelectorAll("#steps button")];
function summary(results) {
  const [walk, space, jump, left, right, a, d] = results;
  if (!walk || !space)
    return L(
      "Retry W and Space individually with the board focused. Check the input method before testing combinations.",
      "点击测试区，分别重测 W 和空格。先检查输入法，再测试组合。",
    );
  if (!jump)
    return L(
      "W and Space registered separately. Retry the pair in reverse order and compare another keyboard.",
      "W 和空格单独都能识别。换顺序重测双键，并用另一把键盘对比。",
    );
  const tips = [];
  if (left !== right)
    tips.push(
      left
        ? L(
            "Only left Shift worked for sprint jumps. Try it in game.",
            "冲刺跳只有左 Shift 通过，可尝试绑定左侧。",
          )
        : L(
            "Only right Shift worked for sprint jumps. Try it in game.",
            "冲刺跳只有右 Shift 通过，可尝试绑定右侧。",
          ),
    );
  else if (!left)
    tips.push(
      L(
        "Retry with Shift held first. Check each Shift in Free test.",
        "先按住 Shift 再重测，并在自由测试中单独检查两个 Shift。",
      ),
    );
  if (!a || !d)
    tips.push(
      L("Check the diagonal keys separately: ", "单独检查斜向移动键：") +
        [!a && "A", !d && "D"].filter(Boolean).join(", "),
    );
  return (
    tips.join(" ") ||
    L(
      "All seven registered. If jumps still fail, check the game's bindings and movement rules.",
      "七组都能识别。若仍无法跳跃，请检查游戏键位和移动规则。",
    )
  );
}
function renderGuide(target) {
  const { index, results, down, status } = test;
  const done = index === -1;
  $("skip").hidden = done;
  $("jump-game").hidden = !done || !results[1];
  $("diagnosis").textContent = done ? summary(results) : "";
  steps.forEach((btn, i) => {
    btn.setAttribute("aria-current", i === index ? "step" : "false");
    btn.dataset.seen = String(results[i]);
    btn.querySelector("b").textContent =
      results[i] === null ? "" : results[i] ? "✓" : L("Not seen", "未检测到");
  });
  const missing = target.filter((c) => !down.has(c));
  const extra = [...down].some((c) => !target.includes(c));
  $("result").textContent = done
    ? L("Detected: ", "已检测到：") + results.filter(Boolean).length + "/7"
    : index +
      1 +
      "/7 · " +
      (status.passed
        ? L("✓ Release all to continue", "✓ 全部松开，进入下一步")
        : extra || !missing.length
          ? L("Release all and retry", "全部松开重试")
          : (down.size
              ? L("Still needed: ", "还需按住：")
              : L("Hold: ", "按住：")) + missing.map(label).join(" + "));
}
function render() {
  const guide = select.value === "jump";
  const target = guide ? test.target : presets[select.value],
    { peak, passed, forward, reverse } = test.status;
  for (const cell of cells) {
    const code = cell.dataset.code;
    cell.classList.toggle("goal", target.includes(code));
    cell.classList.toggle("down", test.down.has(code));
  }
  $("live").textContent = L("Held: ", "当前：") + test.down.size;
  $("peak").textContent = guide
    ? L("Detected: ", "已检测到：") + test.results.filter(Boolean).length + "/7"
    : L("Peak: ", "峰值：") + peak;
  $("focus").textContent =
    guide && test.index === -1
      ? L("Finished · Select a step to retry", "排查结束 · 点选步骤可重测")
      : document.activeElement === board
        ? L("Listening · Esc to stop", "测试中 · Esc 退出")
        : L("Click to test", "点击开始测试");
  $("jump-check").hidden = !guide;
  $("jump-start").hidden = guide;
  $("apply").hidden = guide || target.length !== 2;
  if (guide) return renderGuide(target);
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
  test = select.value === "jump" ? jumpGuide() : tester(select.value);
  $("apply").textContent = L("Use this pair in games", "游戏使用这组键");
  $("language").hash = fragment();
  $("message").textContent = "";
  $("how").textContent =
    select.value === "jump"
      ? L(
          "Click the board. Hold the yellow keys, then release all to advance. If a combination doesn't register, release it and choose Not detected. Esc stops listening.",
          "点击测试区，按住黄色键，全部松开后自动继续。若组合无法识别，松开后点「未检测到」。按 Esc 退出监听。",
        )
      : presets[select.value].length === 2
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
for (const link of document.querySelectorAll('a[href="#test/jump"]')) {
  link.onclick = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.replaceState(null, "", "#test/jump");
    if (select.value !== "jump") load();
    board.focus();
    board.scrollIntoView({ block: "center" });
  };
}
$("skip").onclick = () => {
  test.skip();
  render();
  board.focus();
};
steps.forEach(
  (button, i) =>
    (button.onclick = () => {
      test.retry(i);
      render();
      board.focus();
    }),
);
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
