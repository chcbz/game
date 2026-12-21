import { newRun, firstInput, completeRun, shared } from "./play-counts.js";
import { bonusBoard, pictures, iconArt, boardArt } from "./picture-rules.js";

const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang === "zh-CN";
const L = (en, cn) => (zh ? cn : en);
const name = (id) => pictures[id][zh ? 1 : 0];
const graphic = (id) =>
  `<svg viewBox="0 0 80 80" aria-hidden="true">${iconArt(id)}</svg>`;
const { cells, icon } = bonusBoard(914);
const locked = cells.indexOf(icon);
const order = pictures.map((_, i) => i).filter((i) => i !== icon);
const video = document.querySelector("video"),
  intro = video.closest("section");
const panel = $("rebuild"),
  start = $("begin"),
  skip = $("skip");
const target = /^#score\/([0-8])$/.exec(location.hash);
if (target) {
  $("goal").hidden = false;
  $("goal").textContent =
    L("Friend’s target: ", "好友目标：") + target[1] + "/8";
  $("language").hash = location.hash;
}
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#score/") || target) location.reload();
});
const picks = [];
let score = null,
  solution = false,
  timer;
const board = cells.map(() => document.createElement("button"));
board.forEach(
  (b, i) =>
    (b.onclick = () => {
      if (
        score !== null ||
        i === locked ||
        picks.includes(i) ||
        picks.length >= 8
      )
        return;
      firstInput();
      picks.push(i);
      render();
    }),
);
$("slots").append(...board);
function render() {
  const done = score !== null;
  board.forEach((b, i) => {
    const fixed = i === locked;
    const picked = fixed ? icon : order[picks.indexOf(i)];
    const shown = solution ? cells[i] : picked;
    const mark = fixed
      ? L("given", "已揭晓")
      : done
        ? picked === cells[i]
          ? "✓"
          : "✗"
        : "";
    b.innerHTML =
      (shown == null ? i + 1 : graphic(shown)) +
      (mark ? "<small>" + mark + "</small>" : "");
    b.setAttribute(
      "aria-label",
      [i + 1, shown == null ? "" : name(shown), mark].join(" "),
    );
    b.disabled = done || picked != null;
    b.className = fixed
      ? "given"
      : done
        ? picked === cells[i]
          ? "right"
          : "wrong"
        : "";
  });
  $("undo").hidden = done;
  $("undo").disabled = !picks.length;
  $("check").hidden = done || picks.length !== 8;
  $("solution").hidden = $("repeat").hidden = $("send").hidden = !done;
  $("object").replaceChildren();
  if (done) {
    const goal = target ? +target[1] : null;
    $("question").textContent =
      score +
      "/8" +
      (goal === null
        ? ""
        : score === goal
          ? L(" · Tie", " · 平局")
          : score > goal
            ? L(" · You win", " · 挑战成功")
            : L(" · Below target", " · 未达目标"));
    $("help").textContent = solution
      ? L(
          "Original positions · ✗ marks a missed square.",
          "原图位置 · ✗ 表示答错的格子。",
        )
      : L(
          "Your grid · ✓ marks a correct square.",
          "你的排列 · ✓ 表示答对的格子。",
        );
    $("solution").textContent = solution
      ? L("My grid", "我的排列")
      : L("Show solution", "查看答案");
  } else if (picks.length === 8) {
    $("question").textContent = L("All eight placed", "八格已填好");
    $("help").textContent = L(
      "Undo to change your last pick.",
      "可撤销上一步再选。",
    );
    $("check").focus({ preventScroll: true });
  } else {
    const id = order[picks.length];
    $("question").textContent = picks.length + 1 + "/8 · " + name(id);
    $("object").innerHTML = graphic(id);
    $("help").textContent = L(
      "Tap its original square or press 1–9.",
      "点击它原来的位置，或按 1–9。",
    );
  }
}
function answer() {
  if (intro.hidden) return;
  clearTimeout(timer);
  video.pause();
  $("still")?.remove();
  intro.hidden = true;
  panel.hidden = false;
  newRun();
  score = null;
  solution = false;
  picks.length = 0;
  $("sent").textContent = "";
  render();
  $("question").focus({ preventScroll: true });
  panel.scrollIntoView({ block: "nearest" });
}
$("undo").onclick = () => {
  if (score === null) {
    picks.pop();
    render();
  }
};
$("check").onclick = () => {
  if (picks.length !== 8 || score !== null) return;
  completeRun();
  score = picks.filter((slot, i) => cells[slot] === order[i]).length;
  render();
  $("question").focus({ preventScroll: true });
};
$("solution").onclick = () => {
  solution = !solution;
  render();
};
$("send").onclick = async () => {
  const url = location.origin + location.pathname + "#score/" + score;
  const text =
    L("Can you rebuild the grid? I got ", "五秒复原九宫格，我得了 ") +
    score +
    "/8";
  try {
    if (navigator.share) await navigator.share({ url, text });
    else {
      await navigator.clipboard.writeText(text + "\n" + url);
      $("sent").textContent = L("Copied", "已复制");
    }
    shared();
  } catch (e) {
    if (e.name !== "AbortError") $("sent").textContent = url;
  }
};
document.addEventListener("keydown", (e) => {
  if (
    panel.hidden ||
    score !== null ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.repeat
  )
    return;
  if (/^[1-9]$/.test(e.key)) board[+e.key - 1].click();
  if (e.key === "Backspace") {
    e.preventDefault();
    $("undo").click();
  }
});
function fallback() {
  if (intro.hidden || $("still")) return;
  video.hidden = true;
  start.hidden = true;
  const still = document.createElement("div");
  still.id = "still";
  still.innerHTML = boardArt(cells);
  video.before(still);
  $("notice").textContent = L(
    "Video unavailable · Study for five seconds",
    "视频不可用 · 看图五秒",
  );
  timer = setTimeout(answer, 5000);
}
async function play() {
  if (!navigator.onLine) return fallback();
  try {
    video.currentTime = 0;
    await video.play();
  } catch {
    fallback();
  }
}
start.hidden = skip.hidden = false;
start.onclick = play;
skip.onclick = answer;
video.onended = answer;
video.onerror = fallback;
video.onplaying = () => {
  start.hidden = true;
};
video.onpause = () => {
  start.hidden = false;
  start.textContent = L("Start again", "重新开始");
};
$("repeat").onclick = () => {
  panel.hidden = true;
  intro.hidden = false;
  video.hidden = false;
  $("notice").textContent = "";
  intro.scrollIntoView({ block: "nearest" });
  play();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && $("still")) answer();
});
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
