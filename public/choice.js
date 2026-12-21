import { newRun, firstInput, completeRun, shared } from "./play-counts.js";
import {
  keys,
  trials,
  readChallenge,
  judge,
  compare,
  score,
  labOrder,
  pool,
  labCSV,
} from "./choice-rules.js";
const $ = (id) => document.getElementById(id);
const L = (en, zh) =>
  document.documentElement.lang.startsWith("zh") ? zh : en;
const offlineFile = location.protocol === "file:";
const publicPage = offlineFile
  ? "https://game.chcbz.net/" + L("", "zh/") + "choice-reaction-time-test/"
  : location.origin + location.pathname;
const language = $("language").href;
const modes = document.querySelectorAll("[data-size]");
const orders = document.querySelectorAll("[data-first]");
let lab = null;
const labels = {
  early: L("Too soon", "抢跑"),
  late: L("Time up", "超时"),
  wrong: L("Wrong key", "按错"),
  hit: L("Correct", "正确"),
};
let size,
  target,
  rows,
  phase = "idle",
  timer,
  frame,
  expected,
  onset;
const tiles = () => [...$("tiles").children];
function format(s) {
  return s.correct + "/" + trials + (s.correct ? " · " + s.median + " ms" : "");
}
function configure() {
  lab = null;
  rows = [];
  $("orders").hidden = false;
  $("lab").hidden = true;
  $("report").replaceChildren();
  prepare();
}
function prepare() {
  stop();
  ({ size, target } = readChallenge(location.hash) ?? {
    size: 2,
    target: null,
  });
  if (lab) {
    size = lab.order[lab.blocks.length];
    target = null;
    $("block").textContent =
      L("Block ", "第 ") +
      (lab.blocks.length + 1) +
      L(" of 4 · ", " / 4 局 · ") +
      keys(size);
  }
  $("block").hidden = !lab;
  $("tiles").classList.toggle("fixed", Boolean(lab) && size === 2);
  $("language").href =
    language +
    (lab || location.hash === "#experiment"
      ? "#experiment"
      : target
        ? location.hash
        : "#choice/" + size);
  for (const b of modes)
    b.setAttribute("aria-pressed", +b.dataset.size === size);
  $("target").hidden = !target;
  if (target)
    $("target").textContent = L("Beat: ", "挑战目标：") + format(target);
  $("tiles").replaceChildren(
    ...Array.from(keys(size), (key) => {
      const button = document.createElement("button");
      button.disabled = true;
      button.textContent = key;
      button.append(document.createElement("b"));
      button.onpointerdown = (e) => {
        if (e.button === 0 && e.isPrimary) {
          e.preventDefault();
          answer(key);
        }
      };
      button.onclick = (e) => {
        if (e.detail === 0) answer(key);
      };
      return button;
    }),
  );
  $("results").hidden = true;
  $("begin").textContent = L("Start test", "开始挑战");
  $("cue").textContent = L("Wait for GO", "等 GO 亮起再按");
  resetSteps();
}
function resetSteps() {
  $("steps").replaceChildren(
    ...Array.from({ length: trials }, () => document.createElement("i")),
  );
}
function clearTiles() {
  for (const tile of tiles()) {
    tile.className = "";
    tile.lastChild.textContent = "";
  }
}
function stop() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  phase = "idle";
  for (const b of modes) b.disabled = Boolean(lab);
  for (const b of orders) b.disabled = false;
  $("end-lab").disabled = false;
  for (const tile of tiles()) tile.disabled = true;
  clearTiles();
  $("begin").hidden = false;
  $("stop").hidden = true;
}
function interrupt() {
  if (phase === "idle") return;
  stop();
  $("cue").textContent = L("Interrupted · Start again", "本局中断，请重新开始");
}
function wait() {
  clearTiles();
  phase = "wait";
  expected = null;
  $("cue").textContent =
    rows.length + 1 + "/" + trials + L(" · Wait…", " · 等待…");
  timer = setTimeout(
    () => {
      frame = requestAnimationFrame(() => {
        const tile = tiles()[Math.floor(Math.random() * size)];
        expected = tile.firstChild.data;
        tile.className = "lit";
        tile.lastChild.textContent = "GO";
        $("cue").textContent =
          rows.length + 1 + "/" + trials + " · " + expected;
        onset = performance.now();
        phase = "go";
        timer = setTimeout(() => answer(null), 2000);
      });
    },
    550 + Math.random() * 1050,
  );
}
function answer(key) {
  if (phase !== "wait" && phase !== "go") return;
  if (key !== null && !lab) firstInput();
  const row = judge(expected, key, performance.now() - onset);
  phase = "feedback";
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  const hit = row.status === "hit";
  $("steps").children[rows.length].className = hit ? "hit" : "miss";
  rows.push({ ...row, key, expected });
  clearTiles();
  for (const tile of tiles())
    if (tile.firstChild.data === key) tile.className = hit ? "hit" : "miss";
  $("cue").textContent =
    labels[row.status] + (hit ? " · " + row.ms + " ms" : "");
  timer = setTimeout(rows.length === trials ? finish : wait, 480);
}
const last = {};
function comparison() {
  const a = last[2],
    b = last[4];
  if (!a || !b)
    return L("Try the other mode to compare.", "再玩另一种模式，对比两局。");
  if (!a.correct || !b.correct)
    return L(
      "Both runs need at least one hit to compare times.",
      "两局都至少答对一次才能比较用时。",
    );
  if (a.correct !== b.correct)
    return L(
      "Accuracy differs. Match the hit count before comparing speed.",
      "两局答对次数不同，先尽量达到相同正确率再比较速度。",
    );
  const delta = b.median - a.median;
  return (
    L("4-key minus 2-key median: ", "四选一减去二选一的中位数：") +
    (delta > 0 ? "+" : "") +
    delta +
    " ms"
  );
}
function finish() {
  completeRun();
  stop();
  const s = score(rows);
  if (lab) {
    lab.blocks.push({ size, rows });
    $("cue").textContent = format(s);
    $("begin").hidden = true;
    showLab();
    $("report").scrollIntoView({ block: "start" });
    return;
  }
  last[size] = s;
  const detail = size + L(" choices · Median", " 选一 · 中位数");
  const verdict = target
    ? [
        L("Below target", "未达目标"),
        L("Tie", "平局"),
        L("Target beaten", "挑战成功"),
      ][compare(s, target) + 1]
    : "";
  $("cue").textContent = format(s) + (verdict ? " · " + verdict : "");
  $("begin").textContent = L("Play again", "再来一局");
  const output = $("results");
  output.hidden = false;
  output.innerHTML = `<strong>${L("Accuracy", "正确率")} ${Math.round((100 * s.correct) / trials)}% · ${L("Median", "中位数")} ${s.correct ? s.median + " ms" : "—"}</strong>
 <details><summary>${L("View all 12 trials", "查看 12 次记录")}</summary><ol>${rows.map((r) => "<li>" + (r.expected ?? "—") + " → " + (r.key ?? "—") + " · " + (r.status === "hit" ? r.ms + " ms" : labels[r.status]) + "</li>").join("")}</ol></details>
 <div id="compare"><b>${L("Last run per mode · resets on reload", "每种模式最近一局 · 刷新清空")}</b>
 <div>${L("2 keys", "二选一")} · ${last[2] ? format(last[2]) : "—"}</div>
 <div>${L("4 keys", "四选一")} · ${last[4] ? format(last[4]) : "—"}</div>
 <p id="delta">${comparison()}</p>
 <button id="switch" class="btn">${size === 2 ? L("Play 4 keys", "改玩四选一") : L("Play 2 keys", "改玩二选一")}</button></div>
 <p><button class="btn" id="copy">${L("Copy challenge", "复制挑战链接")}</button><output id="invite"></output></p>`;
  const link =
    publicPage + "#choice/" + size + "/" + s.correct + "/" + s.median;
  $("switch").onclick = () => {
    document.querySelector('[data-size="' + (6 - size) + '"]').click();
    $("begin").click();
  };
  const invite = $("invite");
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(link);
      shared();
      invite.textContent = L("Copied", "已复制");
    } catch {
      invite.textContent = link;
    }
  };
  import("./score-card.js").then(({ offerCard }) =>
    offerCard(invite, link, L, {
      file: "choice",
      title: L("Choice reaction", "选择反应时"),
      score: format(s),
      detail: s.correct ? detail : size + L(" choices", " 选一"),
      prompt: L("Can you beat me?", "你能超过我吗？"),
    }),
  );
}
$("begin").onclick = () => {
  if (phase !== "idle" || $("begin").hidden) return;
  for (const b of orders) b.disabled = true;
  $("end-lab").disabled = true;
  newRun();
  rows = [];
  resetSteps();
  $("results").hidden = true;
  $("results").replaceChildren();
  $("begin").hidden = true;
  $("stop").hidden = false;
  for (const b of modes) b.disabled = true;
  for (const tile of tiles()) tile.disabled = false;
  $("board").scrollIntoView({ block: "nearest" });
  wait();
};
$("begin").disabled = false;
$("stop").onclick = interrupt;
for (const b of modes)
  b.onclick = () => {
    history.replaceState(null, "", "#choice/" + b.dataset.size);
    configure();
  };
document.addEventListener("keydown", (e) => {
  if (phase === "idle" || e.repeat || e.ctrlKey || e.altKey || e.metaKey)
    return;
  if (e.key === "Escape") return interrupt();
  const key = e.key.toUpperCase();
  if (key.length === 1 && keys(size).includes(key)) {
    e.preventDefault();
    answer(key);
  }
});
function startBlock() {
  $("advance").hidden = true;
  prepare();
  $("begin").click();
}
function showLab() {
  const blocks = lab.blocks;
  const report = $("report");
  const list = document.createElement("ol");
  for (const b of blocks) {
    const li = document.createElement("li");
    li.textContent = keys(b.size) + " · " + format(score(b.rows));
    list.append(li);
  }
  report.replaceChildren(list);
  $("csv").hidden = !blocks.length;
  const next = $("advance");
  next.hidden = blocks.length === 4;
  if (blocks.length < 4) {
    next.textContent =
      L("Next block · ", "下一局 · ") + keys(lab.order[blocks.length]);
    if (!blocks.length)
      report.textContent = L(
        "Complete a block above to see results.",
        "完成上方一局后查看成绩。",
      );
    return;
  }
  const two = pool(blocks, 2),
    four = pool(blocks, 4);
  for (const [n, s] of [
    [2, two],
    [4, four],
  ]) {
    const line = document.createElement("div");
    line.textContent =
      n +
      L(" keys · ", " 选一 · ") +
      s.correct +
      "/" +
      2 * trials +
      L(" · Median ", " · 中位数 ") +
      (s.correct ? s.median + " ms" : "—");
    report.append(line);
  }
  const diff = document.createElement("p");
  diff.id = "difference";
  if (!two.correct || !four.correct)
    diff.textContent = L(
      "No comparison: a mode had no hits.",
      "有一种模式没有答对，无法比较。",
    );
  else {
    const d = four.median - two.median;
    diff.textContent =
      L("4-key minus 2-key median: ", "四选一减二选一：") +
      four.median +
      " − " +
      two.median +
      " = " +
      (d > 0 ? "+" : "") +
      d +
      " ms. " +
      (two.correct !== four.correct
        ? L(
            "Accuracy differs. Compare hit counts before drawing conclusions.",
            "两种模式的正确率不同，请结合答对次数解读。",
          )
        : d === 0
          ? L("Equal medians.", "两种模式中位数相同。")
          : d > 0
            ? L("Four choices were slower.", "四选一更慢。")
            : L("Four choices were faster.", "四选一更快。"));
  }
  report.append(diff);
}
for (const b of orders)
  b.onclick = () => {
    if (phase !== "idle" || lab) return;
    history.replaceState(null, "", "#experiment");
    lab = { order: labOrder(+b.dataset.first), blocks: [] };
    $("orders").hidden = true;
    $("lab").hidden = false;
    showLab();
    startBlock();
  };
$("advance").onclick = startBlock;
$("end-lab").onclick = configure;
$("csv").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([labCSV(lab.blocks)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "hugh-choice-" + lab.order.join("") + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$("copy-lab").onclick = async () => {
  const url = publicPage + "#experiment";
  try {
    await navigator.clipboard.writeText(url);
    $("link-state").textContent = L("Copied", "已复制");
  } catch {
    $("link-state").textContent = url;
  }
};
window.addEventListener("blur", interrupt);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) interrupt();
});
window.addEventListener("hashchange", configure);
configure();
if (!offlineFile && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
