import { buttons, cooldown, settings, sample } from "./mouse-rules.js";
const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang.startsWith("zh");
const L = (a, b) => (zh ? b : a);
const pad = $("mouse-pad");
const race = $("race").href;
let run, config, timer, doubles;
const format = (ms) => (ms === null ? "—" : Number(ms.toFixed(1)) + " ms");
function render() {
  const s = run.stats;
  pad.dataset.state = s.done ? "done" : s.waiting ? "wait" : "ready";
  $("prompt").textContent = s.done
    ? L("Done", "完成")
    : s.waiting
      ? L("Wait", "请等待")
      : L("Click once", "点一下") + " · " + $("button").selectedOptions[0].text;
  $("cue").textContent =
    config.mode === "slow"
      ? L("Prompts: ", "已响应提示：") + s.cues + " / 10"
      : L("Free clicks", "自由点击");
  for (const k of ["downs", "short", "min", "last"])
    $(k).textContent = ["min", "last"].includes(k) ? format(s[k]) : s[k];
  $("legend").hidden = !s.recent.length;
  $("history").replaceChildren(
    ...s.recent.map((gap) => {
      const span = document.createElement("span");
      span.textContent = (gap < config.limit ? "! " : "") + format(gap);
      return span;
    }),
  );
  $("note").textContent = s.done
    ? L("Extra presses: ", "额外按下：") +
      (s.downs - 10) +
      L(
        ". Repeat to compare; this is not a diagnosis.",
        "。建议重测对照，不能据此判定硬件故障。",
      )
    : config.mode === "slow"
      ? L(
          "One press per prompt. Release and wait for the color to return.",
          "每次只按一下，松开后等色块恢复。",
        )
      : config.button === "left"
        ? L("Browser double clicks: ", "浏览器双击事件：") + doubles
        : L("Measuring press intervals only.", "仅测量按下间隔。");
}
function reset() {
  clearTimeout(timer);
  config = {
    button: $("button").value,
    limit: +$("limit").value,
    mode: $("mode").value,
  };
  run = sample(config);
  doubles = 0;
  $("copied").textContent = "";
  $("race").href =
    race +
    (config.button === "middle"
      ? ""
      : "#cps/5/" + (config.button === "left" ? "mouse" : "right") + "/25");
  $("race").textContent =
    config.button === "middle"
      ? L("Try the CPS test", "挑战点击手速")
      : L("5s challenge · ", "5 秒挑战 · ") +
        $("button").selectedOptions[0].text +
        L(" ×25", " 25 次");
  render();
}
function load() {
  const options = settings(location.hash) ?? {
    button: "left",
    limit: 80,
    mode: "slow",
  };
  for (const k of Object.keys(options)) $(k).value = options[k];
  $("language").hash = settings(location.hash) ? location.hash : "";
  reset();
}
for (const id of ["button", "mode", "limit"])
  $(id).onchange = () => {
    const hash =
      "#mouse/" +
      $("button").value +
      "/" +
      $("limit").value +
      "/" +
      $("mode").value;
    history.replaceState(null, "", location.pathname + location.search + hash);
    load();
  };
$("reset").onclick = reset;
$("copy-settings").onclick = async () => {
  const url =
    location.origin +
    location.pathname +
    "#mouse/" +
    config.button +
    "/" +
    config.limit +
    "/" +
    config.mode;
  try {
    await navigator.clipboard.writeText(url);
    $("copied").textContent = L("Link copied", "链接已复制");
  } catch {
    $("copied").textContent = url;
  }
};
pad.oncontextmenu = pad.onauxclick = (e) => e.preventDefault();
pad.onmousedown = (e) => e.preventDefault();
pad.onpointerdown = (e) => {
  if (run.stats.done) return;
  if (e.pointerType !== "mouse") {
    $("note").textContent = L(
      "Use a mouse or trackpad. Touch and pen do not count.",
      "请用鼠标或触控板，触屏和笔不计数。",
    );
    return;
  }
  if (buttons[e.button] !== config.button) {
    $("note").textContent =
      L("Use the selected button: ", "请使用已选按键：") +
      $("button").selectedOptions[0].text;
    return;
  }
  const waiting = run.stats.waiting;
  if (!run.press(e.button, e.timeStamp)) return;
  if (!waiting && run.stats.waiting)
    timer = setTimeout(() => {
      run.ready();
      render();
    }, cooldown);
  render();
};
pad.ondblclick = (e) => {
  if (
    config.button === "left" &&
    config.mode === "free" &&
    e.button === 0 &&
    run.stats.downs >= 2 &&
    e.sourceCapabilities?.firesTouchEvents !== true
  ) {
    doubles++;
    render();
  }
};
window.addEventListener("blur", () => run.disconnect());
window.addEventListener("hashchange", load);
load();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
