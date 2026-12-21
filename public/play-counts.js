// One instance per document. No game state, answers, chart or URL enters the API.
import { allowed, consent, count } from "./counts.js";
const L = (en, zh) => (document.documentElement.lang === "en" ? en : zh);
const details = document.createElement("details");
details.id = "privacy";
details.className = "info";
details.innerHTML = `<summary>${L("Anonymous counts", "匿名统计")}</summary>
<p>${L("Optional site-wide counts of views, plays, finishes, replays and shares by day, language, page, mode and source category. No IDs, IPs, scores, patterns or full URLs in counts. Kept for up to five weeks. Browser privacy signals override your choice on this device.", "自愿开启全站统计，按天、语言、页面、玩法和来源类别统计浏览、开局、完赛、重玩和分享，最多保留五周。不保存标识、IP、成绩、谱面或完整网址。本机浏览器隐私设置优先。")}</p>
<button id="consent" class="btn"></button>`;
document.querySelector("main").append(details);
const button = details.querySelector("button");
function label() {
  button.textContent = allowed
    ? L("Turn off", "关闭统计")
    : L("Turn on", "开启统计");
}
button.onclick = () => {
  consent(!allowed);
  refresh();
  if (allowed) count("view");
};
label();
function refresh() {
  label();
  if (!allowed) {
    playing = false;
    finished.clear();
  }
}
window.addEventListener("storage", refresh);

let playing = false;
const finished = new Set();
export function newRun() {
  playing = false;
}
export function firstInput(mode = "solo") {
  if (playing || !allowed) return;
  playing = true;
  if (finished.delete(mode)) count("rematch", mode);
  count("start", mode);
}
export function completeRun(mode = "solo") {
  if (!playing) return;
  playing = false;
  if (!allowed) return;
  finished.add(mode);
  count("complete", mode);
}
export function shared(mode = "solo") {
  count("share", mode);
}
