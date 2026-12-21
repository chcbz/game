import { bindClip } from "./ten.js";
const $ = (id) => document.getElementById(id);
const L = (en, zh) => (document.documentElement.lang === "en" ? en : zh);
const clip = document.querySelector("video"),
  toggle = $("pause-toggle"),
  result = $("pause-score"),
  duel = $("duel");
clip.controls = false;
toggle.hidden = $("share").hidden = false;
let first = null;
const distance = (frame) => Math.abs(frame - 300);
const label = (frames) =>
  frames + L(frames === 1 ? " frame" : " frames", " 帧");
bindClip({
  clip,
  toggle,
  result,
  L,
  starting() {
    if (first === null) duel.textContent = "";
  },
  scored(frame) {
    const miss = distance(frame);
    if (first === null) {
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
    e.target.closest?.("a, #share")
  )
    return;
  e.preventDefault();
  if (!e.repeat) toggle.click();
});
$("share").onclick = async () => {
  const url = document.querySelector("link[rel=canonical]").href;
  try {
    if (navigator.share)
      return await navigator.share({ title: document.title, url });
    await navigator.clipboard.writeText(url);
    $("link").textContent = L("Copied!", "已复制！");
  } catch (e) {
    if (e.name !== "AbortError") $("link").textContent = url;
  }
};
