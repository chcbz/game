import { bindClip } from "./ten.js";
import { allowed, consent, count, frameGoal } from "./counts.js";
const $ = (id) => document.getElementById(id);
const L = (en, zh) => (document.documentElement.lang === "en" ? en : zh);
const clip = document.querySelector("video"),
  toggle = $("pause-toggle"),
  result = $("pause-score"),
  duel = $("duel");
clip.controls = false;
toggle.hidden = $("share").hidden = false;
let first = null,
  best = null,
  started = false,
  completed = false;
const goal = frameGoal(location.hash);
const mode = goal === null ? "duel" : "solo";
const share = $("share"),
  original = share.textContent;
function privacyLabel() {
  $("consent").textContent = allowed
    ? L("Turn off", "关闭统计")
    : L("Turn on", "开启统计");
}
$("privacy").hidden = false;
privacyLabel();
window.addEventListener("storage", privacyLabel);
$("consent").onclick = () => {
  consent(!allowed);
  privacyLabel();
  if (allowed) count("view");
};
window.addEventListener("hashchange", () => {
  if (frameGoal(location.hash) !== goal) location.reload();
});
const distance = (frame) => Math.abs(frame - 300);
const label = (frames) =>
  frames + L(frames === 1 ? " frame" : " frames", " 帧");
if (goal !== null) {
  $("language").hash = location.hash;
  $("local").hidden = false;
  $("instructions").textContent =
    goal === 0
      ? L("Match a perfect pause at 10.000.", "挑战零误差，停在 10.000 秒。")
      : L("Friend’s miss: ", "好友相差 ") +
        label(goal) +
        L(". Can you get closer?", "，你能更准吗？");
  toggle.textContent = L("Take the challenge", "接受挑战");
}
clip.addEventListener("playing", () => {
  if (started) return;
  if (completed) count("rematch", mode);
  count("start", mode);
  started = true;
});
bindClip({
  clip,
  toggle,
  result,
  L,
  starting() {
    $("link").textContent = "";
    if (first === null) {
      duel.textContent = "";
      best = null;
      share.textContent = original;
    }
  },
  scored(frame) {
    const miss = distance(frame);
    best = best === null ? miss : Math.min(best, miss);
    share.textContent = L("Share · ", "分享 · ") + label(best);
    if (goal !== null || first !== null) {
      count("complete", mode);
      completed = true;
      started = false;
    }
    if (goal !== null) {
      const outcome =
        miss === goal
          ? L("Draw", "平局")
          : miss < goal
            ? L("You win", "你赢了")
            : L("Friend wins", "好友获胜");
      duel.textContent = label(miss) + " · " + outcome;
      toggle.textContent = L("Retry target", "再次挑战");
    } else if (first === null) {
      first = miss;
      duel.textContent = "P1 · " + label(first);
      toggle.textContent = L("P2 · Play video", "玩家 2 · 播放视频");
    } else {
      const winner =
        first === miss
          ? L("Draw", "平局")
          : (first < miss ? "P1" : "P2") + L(" wins", " 获胜");
      duel.textContent =
        "P1 · " + label(first) + " / P2 · " + label(miss) + " · " + winner;
      toggle.textContent = L("New match", "再来一局");
      first = null;
    }
  },
});
document.addEventListener("keydown", (e) => {
  if (
    e.code !== "Space" ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    e.target.closest?.("a, #share, details")
  )
    return;
  e.preventDefault();
  if (!e.repeat) toggle.click();
});
share.onclick = async () => {
  const target = best ?? goal;
  const url =
    document.querySelector("link[rel=canonical]").href +
    (target === null ? "#shared" : "#frames/" + target);
  const text =
    target === null
      ? document.title
      : L("Pause at 10.000. My target: ", "暂停在 10.000 秒，挑战误差 ") +
        label(target) +
        " · Hugh Games";
  try {
    if (navigator.share)
      await navigator.share({ title: document.title, text, url });
    else {
      await navigator.clipboard.writeText(url);
      $("link").textContent = L("Copied!", "已复制！");
    }
    count("share", mode);
  } catch (e) {
    if (e.name !== "AbortError") $("link").textContent = url;
  }
};
