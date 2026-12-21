import {
  boards,
  invitation,
  evaluate,
  pictures,
  iconArt,
  boardArt,
} from "./picture-rules.js";
const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang.startsWith("zh");
const L = (en, cn) => (zh ? cn : en);
const language = $("language").href;
const path = location.origin + location.pathname;
const label = (id) => pictures[id][zh ? 1 : 0];
const icon = (id) =>
  `<svg viewBox="0 0 80 80" aria-hidden="true">${iconArt(id)}</svg>`;
let seed, goal, set, index, total, stage, picks, interval;
const board = () => set[index];
function show(next, task, action) {
  clearInterval(interval);
  stage = next;
  $("sample").open = false;
  $("sample").hidden = !["ready", "done"].includes(next);
  $("memory").classList.toggle("ready", next === "ready");
  $("lookup").hidden = next !== "ready";
  $("lookup").open = false;
  $("error").textContent = "";
  $("progress").textContent =
    L("Round ", "第 ") +
    (index + 1) +
    L(" / 3 · ", " / 3 轮 · ") +
    total +
    " / 9";
  $("task").textContent = task;
  $("prompt").textContent = "";
  $("go").textContent = action;
  $("go").disabled = false;
  $("go").hidden = !action;
  $("undo").hidden = next !== "answer";
  $("sharing").hidden = $("fresh").hidden = !["done", "ready"].includes(next);
  $("fresh").disabled = false;
  $("note").textContent = "";
}
function load() {
  const invite = invitation(location.hash);
  const day = Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
  seed = invite?.seed ?? day;
  goal = invite?.goal ?? null;
  set = boards(seed);
  total = index = 0;
  $("language").href = language + (invite ? location.hash : "");
  if (invite?.scan) {
    answer();
    $("progress").textContent = L("From card #", "挑战卡 #") + seed;
    $("memory").scrollIntoView({ block: "nearest" });
    return;
  }
  show(
    "ready",
    invite
      ? L("Same pictures · #", "同一组图 · #") + seed
      : L("Today’s pictures", "每日看图挑战"),
    L("Start · 5s", "开始 · 5 秒"),
  );
  $("progress").textContent = L(
    "Preview · Example only",
    "示例图 · 开始后换题",
  );
  $("prompt").textContent =
    goal === null
      ? L("The pictures change when you start.", "记住开局后的新图片。")
      : L("Friend’s target: ", "好友目标：") + goal + "/9";
  $("grid").innerHTML = boardArt(boards(seed === 17 ? 18 : 17)[0].cells);
}
function render() {
  const check = stage === "review" || stage === "done";
  const study = stage === "study";
  const marks = check ? evaluate(board(), picks) : [];
  $("grid").replaceChildren(
    ...board().cells.map((id, i) => {
      const b = document.createElement("button");
      const pos = picks.indexOf(i);
      const image = study || check ? id : pos < 0 ? null : board().asks[pos];
      b.innerHTML = image === null ? String(i + 1) : icon(image);
      b.setAttribute(
        "aria-label",
        String(i + 1) + (image === null ? "" : " · " + label(image)),
      );
      b.disabled =
        stage !== "answer" ||
        pos !== -1 ||
        picks.length === board().asks.length;
      const mark = marks.find((m) => m.slot === i);
      if (mark) b.className = mark.hit ? "hit" : "miss";
      else if (!check && pos !== -1) b.className = "picked";
      b.onclick = () => pick(i);
      return b;
    }),
  );
}
function study() {
  picks = [];
  show("study", L("Remember · 5", "记位置 · 5"), L("Hide now", "提前翻面"));
  render();
  $("memory").scrollIntoView({ block: "start" });
  const end = performance.now() + 5000;
  interval = setInterval(() => {
    const left = Math.ceil((end - performance.now()) / 1000);
    if (left <= 0) answer();
    else $("task").textContent = L("Remember · ", "记位置 · ") + left;
  }, 100);
}
function answer() {
  picks = [];
  show("answer", "", "");
  promptPick();
}
function promptPick() {
  const id = board().asks[picks.length];
  const ready = id === undefined;
  $("task").textContent = ready
    ? L("Check your picks", "确认你的选择")
    : L("Where was it?", "它刚才在哪？");
  $("prompt").innerHTML = ready
    ? picks
        .map((slot, i) => label(board().asks[i]) + " → " + (slot + 1))
        .join(" · ")
    : icon(id) +
      " " +
      label(id) +
      " · " +
      (picks.length + 1) +
      "/" +
      board().asks.length;
  $("go").hidden = !ready;
  $("go").textContent = L("Check", "确认");
  $("undo").disabled = !picks.length;
  render();
}
function pick(slot) {
  if (
    stage !== "answer" ||
    picks.includes(slot) ||
    picks.length === board().asks.length
  )
    return;
  picks.push(slot);
  promptPick();
}
function check() {
  const marks = evaluate(board(), picks);
  total += marks.filter((m) => m.hit).length;
  const done = index === 2;
  const verdict =
    goal === null
      ? ""
      : total === goal
        ? L(" · Tie", " · 平局")
        : total > goal
          ? L(" · You win", " · 挑战成功")
          : L(" · Below target", " · 未达目标");
  show(
    done ? "done" : "review",
    done ? total + "/9" + verdict : L("Correct positions", "正确位置"),
    done ? L("Replay", "重玩本题") : L("Next · 5s", "下一轮 · 5 秒"),
  );
  $("prompt").textContent = marks
    .map(
      ({ icon, slot, hit }) =>
        (hit ? "✓ " : "✗ ") + label(icon) + " → " + (slot + 1),
    )
    .join(" · ");
  render();
}
$("go").onclick = () => {
  if (stage === "study") answer();
  else if (stage === "answer") {
    if (picks.length === board().asks.length) check();
  } else {
    if (stage === "review") index++;
    else index = total = 0;
    study();
  }
};
$("undo").onclick = () => {
  if (stage !== "answer") return;
  picks.pop();
  promptPick();
};
window.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || stage !== "answer")
    return;
  if (/^[1-9]$/.test(e.key)) pick(+e.key - 1);
  if (e.key === "Backspace") {
    e.preventDefault();
    $("undo").click();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && stage === "study") answer();
});
$("sample-play").onclick = () => {
  if (location.hash === "#card/513") load();
  else location.hash = "#card/513";
};
$("join").onclick = () => {
  const number = $("number").value.trim().replace(/^#/, "");
  if (!/^\d+$/.test(number) || !invitation("#card/" + number)) {
    $("error").textContent = L(
      "Check the printed number.",
      "请核对卡片上的数字。",
    );
    return;
  }
  location.hash = "#card/" + number;
};
$("number").onkeydown = (e) => {
  if (e.key === "Enter") $("join").click();
};
$("fresh").onclick = () => {
  history.replaceState(
    null,
    "",
    "#pic/" + crypto.getRandomValues(new Uint32Array(1))[0],
  );
  load();
};
$("send").onclick = async () => {
  const url = path + "#pic/" + seed + (stage === "done" ? "/" + total : "");
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    $("note").textContent = L("Link copied", "链接已复制");
  } catch (e) {
    if (e.name !== "AbortError") $("note").textContent = url;
  }
};
$("poster").onclick = async () => {
  const current = seed;
  try {
    const { makeCard } = await import("./picture-card.js");
    const canvas = makeCard(current, zh, path + "#card/" + current);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "hugh-memory-" + (zh ? "zh" : "en") + "-" + current + ".png";
    a.click();
    $("note").textContent = L(
      "Study the card before scanning.",
      "看图 5 秒后再扫码。",
    );
  } catch {
    $("note").textContent = L(
      "Card unavailable. Try the puzzle link.",
      "暂时无法保存图片，请分享题目链接。",
    );
  }
};
window.addEventListener("hashchange", load);
load();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
