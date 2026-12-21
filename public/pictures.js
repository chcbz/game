import { recall } from "./recall.js";
import { newRun, firstInput, completeRun, shared } from "./play-counts.js";
import {
  boards,
  invitation,
  evaluate,
  duelResult,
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
import { today, daySeed, showDays } from "./memory-days.js";
let hits, fromCard;
let seed, goal, set, index, total, stage, picks, interval;
const board = () => set[index];
let pair, player, turns, scores, roundResult;
const playerName = (n) => L("P", "玩家 ") + (n + 1);
const duelScore = () => scores.join(" : ");
function restart() {
  newRun();
  hits = "";
  total = index = player = 0;
  turns = [];
  scores = [0, 0];
  roundResult = null;
}
function setupMode(two, fresh = false) {
  const n = fresh ? crypto.getRandomValues(new Uint32Array(1))[0] : seed;
  history.replaceState(null, "", (two ? "#pair/" : "#pic/") + n);
  load();
}
$("again-pair").onclick = () => setupMode(true, true);
$("pair-mode").onclick = () => {
  if (!pair) setupMode(true);
};
$("solo-mode").onclick = () => {
  if (pair) setupMode(false);
};
function show(next, task, action) {
  clearInterval(interval);
  stage = next;
  $("play-daily").hidden = !(fromCard && next === "review" && index === 0);
  $("memory-days").hidden = !["ready", "done"].includes(next);
  if (!$("memory-days").hidden)
    showDays({
      $,
      L,
      path,
      shared,
      entry:
        !pair && !fromCard && seed === daySeed(today()) && next === "done"
          ? hits
          : null,
    });
  $("memory-video").pause();
  $("video").hidden = !["ready", "done"].includes(next);
  $("print-set").hidden = !["ready", "done"].includes(next);
  $("print-set").textContent = L("Print set #", "打印当前题组 #") + seed;
  $("sheet-note").textContent = "";
  $("sheet-pages")?.remove();
  $("pair").hidden = next !== "ready";
  $("points").hidden = true;
  $("points").replaceChildren();
  $("score-kit").hidden = next !== "done";
  $("score-kit").open = false;
  $("card-body").replaceChildren();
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
  if (pair) {
    $("progress").textContent =
      L("Round ", "第 ") +
      (index + 1) +
      L("/3 · ", "/3 轮 · ") +
      (next === "review" || next === "done" ? duelScore() : playerName(player));
  }
  $("task").textContent = task;
  $("prompt").textContent = "";
  $("go").textContent = action;
  $("go").disabled = false;
  $("go").hidden = !action;
  $("undo").hidden = next !== "answer";
  $("sharing").hidden = $("fresh").hidden = !["done", "ready"].includes(next);
  $("fresh").disabled = false;
  $("poster").hidden = pair;
  $("clip-actions")?.remove();
  if (!pair && !$("sharing").hidden) {
    const host = document.createElement("span");
    host.id = "clip-actions";
    host.setAttribute("aria-live", "polite");
    $("poster").after(host);
    import("./memory-clip.js")
      .then(({ offerMemoryClip }) =>
        offerMemoryClip({ seed, zh, path, L, host }),
      )
      .catch(() => host.remove());
  }
  $("again-pair").hidden = pair || next !== "done";
  $("send").textContent = pair
    ? L("Share 2P set", "分享双人题组")
    : L("Share puzzle", "分享题目");
  $("note").textContent = "";
}
function load() {
  const first = recall(location.hash);
  const invite = first ? { ...first, scan: true } : invitation(location.hash);
  fromCard = Boolean(invite?.scan);
  const day = daySeed(today());
  seed = invite?.seed ?? day;
  goal = invite?.goal ?? null;
  set = boards(seed);
  pair = location.hash === "#pair" || Boolean(invite?.pair);
  restart();
  $("pair-mode").setAttribute("aria-pressed", String(pair));
  $("solo-mode").setAttribute("aria-pressed", String(!pair));
  $("language").href =
    language +
    (invite || pair || ["#worksheet", "#video"].includes(location.hash)
      ? location.hash
      : "");
  if (invite?.scan) {
    answer();
    if (first) {
      // A link preselects a square, not a scored answer or a counted start.
      picks.push(first.slot - 1);
      promptPick();
    }
    $("progress").textContent =
      L("From card #", "挑战卡 #") +
      seed +
      (first ? " · " + label(board().asks[0]) + " → " + first.slot : "");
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
  if (pair) {
    $("task").textContent = L(
      "Two players · One screen",
      "双人轮流 · 一部手机",
    );
    $("go").textContent = L("P1 start · 5s", "玩家 1 开始 · 5 秒");
    $("prompt").textContent = L(
      "P2 looks away until the board is covered.",
      "玩家 2 先移开视线，等遮住答案再接手。",
    );
    $("memory").scrollIntoView({ block: "nearest" });
  }
  $("grid").innerHTML = boardArt(boards(seed === 17 ? 18 : 17)[0].cells);
}
function render() {
  const check = stage === "review" || stage === "done";
  const study = stage === "study";
  const marks = check && !pair ? evaluate(board(), picks) : [];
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
      if (pair && check) {
        const pos = roundResult.marks[0].findIndex((m) => m.slot === i);
        if (pos !== -1) {
          const hits = roundResult.marks.filter((row) => row[pos].hit).length;
          b.className = ["miss", "split", "both"][hits];
        }
      } else if (mark) b.className = mark.hit ? "hit" : "miss";
      else if (!check && pos !== -1) b.className = "picked";
      b.onclick = () => pick(i);
      return b;
    }),
  );
}
function study() {
  picks = [];
  show(
    "study",
    L("Remember · 5", "记位置 · 5"),
    pair ? "" : L("Hide now", "提前翻面"),
  );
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
  $("go").textContent = pair ? L("Lock in", "提交") : L("Check", "确认");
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
  firstInput(pair ? "duel" : "solo");
  picks.push(slot);
  promptPick();
}
function duelCheck() {
  turns[player] = picks.slice();
  if (!turns[1 - player]) {
    player = 1 - player;
    picks = [];
    show(
      "pass",
      L("Pass to ", "交给") + playerName(player),
      L("Ready · 5s", "准备好了 · 5 秒"),
    );
    $("prompt").textContent = L(
      "First answers hidden. Take your own five seconds.",
      "已遮住上一位的答案，接手后再开始看图。",
    );
    $("grid").replaceChildren(
      ...board().cells.map(() => {
        const b = document.createElement("button");
        b.className = "covered";
        b.textContent = "?";
        b.disabled = true;
        return b;
      }),
    );
    return;
  }
  roundResult = duelResult(board(), turns);
  scores = scores.map((score, i) => score + roundResult.points[i]);
  const final = index === 2;
  const winner =
    scores[0] === scores[1]
      ? L("Draw", "平局")
      : playerName(scores[0] > scores[1] ? 0 : 1) + L(" wins", " 获胜");
  show(
    final ? "done" : "review",
    final ? winner : L("Round results", "本轮双方成绩"),
    final
      ? L("Replay · P1", "重玩 · 玩家 1")
      : playerName(1 - (index % 2)) + L(" next · 5s", " 先手 · 5 秒"),
  );
  $("prompt").textContent = final
    ? L("Final score · ", "总比分 · ") + duelScore()
    : L(
        "Next player starts. The other looks away.",
        "下一位先手，另一人请移开视线。",
      );
  const points = $("points");
  points.hidden = false;
  const header = document.createElement("b");
  header.textContent =
    L("This round · ", "本轮 · ") + roundResult.points.join(" : ");
  points.append(header);
  roundResult.marks[0].forEach(({ icon, slot }, j) => {
    const row = document.createElement("div");
    for (const text of [
      label(icon) + " → " + (slot + 1),
      ...roundResult.marks.map(
        (marks, i) => playerName(i) + (marks[j].hit ? " ✓" : " ✗"),
      ),
    ]) {
      const item = document.createElement("span");
      item.textContent = text;
      row.append(item);
    }
    points.append(row);
  });
  render();
  if (final) scoreKit();
}
function scoreKit() {
  completeRun(pair ? "duel" : "solo");
  const anchor = document.createElement("span");
  const wrapper = document.createElement("p");
  wrapper.append(anchor);
  $("card-body").append(wrapper);
  const target = pair ? Math.max(...scores) : total;
  const link = path + "#pic/" + seed + "/" + target;
  const result = {
    file: "memory",
    title: L("Picture memory", "看图记忆挑战"),
    score: pair ? duelScore() : total + " / 9",
    detail: pair
      ? L("P1 vs P2 · Solo target ", "玩家 1 对玩家 2 · 单人目标 ") +
        target +
        "/9"
      : L("3 rounds · 5 seconds each", "三轮挑战 · 每轮 5 秒"),
    prompt: L("Try the same set", "来挑战同一组题"),
  };
  anchor.textContent = pair
    ? L("Scan to take on the top score solo.", "扫码单人挑战本场最高分。")
    : L("Scan to try my score.", "扫码挑战我的分数。");
  import("./score-card.js")
    .then(({ offerCard }) => offerCard(anchor, link, L, result))
    .catch(() => {
      if (anchor.isConnected) anchor.textContent = link;
    });
}
function check() {
  if (pair) return duelCheck();
  const marks = evaluate(board(), picks);
  hits += marks.map((m) => (m.hit ? "1" : "0")).join("");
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
  if (done) scoreKit();
}
$("go").onclick = () => {
  if (stage === "study") answer();
  else if (stage === "answer") {
    if (picks.length === board().asks.length) check();
  } else {
    if (stage === "review") {
      index++;
      turns = [];
      roundResult = null;
      player = index % 2;
    } else if (stage !== "pass") restart();
    study();
  }
};
$("undo").onclick = () => {
  if (stage !== "answer") return;
  picks.pop();
  if (!picks.length && recall(location.hash))
    $("progress").textContent = L("From card #", "挑战卡 #") + seed;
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
$("video-answer").hidden = false;
$("video-answer").onclick = () => {
  $("memory-video").pause();
  if (location.hash === "#card/914") load();
  else location.hash = "#card/914";
};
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
$("fresh").onclick = () => setupMode(pair, true);
$("send").onclick = async () => {
  const url = pair
    ? path + "#pair/" + seed
    : path + "#pic/" + seed + (stage === "done" ? "/" + total : "");
  try {
    const mode = pair ? "duel" : "solo";
    if (navigator.share) await navigator.share({ title: document.title, url });
    else {
      await navigator.clipboard.writeText(url);
      $("note").textContent = L("Link copied", "链接已复制");
    }
    shared(mode);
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
$("print-set").onclick = async () => {
  const current = seed;
  try {
    const { memorySheets } = await import("./memory-sheet.js");
    if (current !== seed || $("print-set").hidden) return;
    $("sheet-pages")?.remove();
    const host = document.createElement("div");
    host.id = "sheet-pages";
    host.innerHTML = memorySheets(current, zh);
    document.body.append(host);
    window.print();
  } catch {
    $("sheet-pages")?.remove();
    $("sheet-note").textContent = L(
      "Printing unavailable. Download the sample PDF instead.",
      "无法打印，请下载示例 PDF。",
    );
  }
};
window.addEventListener("afterprint", () => $("sheet-pages")?.remove());
$("copy-memory-feed").hidden = false;
$("copy-memory-feed").onclick = async () => {
  const url = $("memory-feed").href;
  try {
    await navigator.clipboard.writeText(url);
    $("feed-result").textContent = L("RSS link copied", "已复制订阅地址");
  } catch {
    $("feed-result").textContent = url;
  }
};
window.addEventListener("hashchange", load);
document.addEventListener("visibilitychange", () => {
  if (
    !document.hidden &&
    stage === "ready" &&
    !location.hash &&
    seed !== daySeed(today())
  )
    load();
});
load();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
