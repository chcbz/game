import { newRun, firstInput, completeRun, shared } from "./play-counts.js";
import {
  tempos,
  chart as standard,
  validChart,
  invite,
  makeRun,
  barScores,
  practiceRun,
  loopInvite,
  strike,
  summary,
} from "./duet-rules.js";
import { controls } from "./keys.js";

const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang !== "en",
  L = (a, b) => (zh ? b : a);
const keys = controls(L, "chcbz-party-v1:keys");
$("keys").onclick = keys.open;
const pads = [...document.querySelectorAll(".lane")];
const tracks = pads.map((p) => p.querySelector(".track"));
const names = { L: L("Left", "左"), R: L("Right", "右"), B: L("Both", "合拍") };
const labels = {
  hit: L("Hit", "命中"),
  extra: L("Extra tap", "多按"),
  miss: L("Miss", "漏按"),
  early: L("Early", "提前"),
  late: L("Late", "延迟"),
  split: L("Out of sync", "没合上"),
};
const portable = typeof __DUET_FILE__ !== "undefined";
const fragment = portable ? document.body.dataset.challenge : location.hash;
const incoming = loopInvite(fragment);
const query = incoming || invite(fragment);
let chart = query?.notes ?? standard;
let bpm = query?.bpm ?? 100,
  goal = query?.goal ?? null,
  sound = false;
let run,
  zero,
  frame,
  active = false,
  audio,
  scored,
  notes,
  lit = [0, 0];
const welcome = $("guide").textContent;
const origin = portable
  ? $("online").href
  : location.origin + location.pathname;
const localHash = (fragment, lang = L("en", "zh")) =>
  portable ? "#" + lang + "/" + fragment.slice(1) : fragment;
function patternId(notes) {
  return notes.join("") === standard.join("")
    ? ""
    : "/" + notes.join("").toLowerCase();
}
const hash = (score = goal, notes = chart) =>
  "#duet/" + bpm + patternId(notes) + (score === null ? "" : "/" + score);
let draft = [...chart];
const cells = [...$("pattern").children];
function renderDraft() {
  cells.forEach((cell, i) => {
    const n = draft[i];
    cell.dataset.note = n;
    cell.lastElementChild.textContent = names[n];
    cell.setAttribute(
      "aria-label",
      L("Beat ", "第 ") + (i + 1) + L(": ", " 拍：") + names[n],
    );
  });
  const valid = validChart(draft);
  $("apply-pattern").disabled = $("send-pattern").disabled = !valid;
  if (!portable) {
    $("save-duet").disabled = !valid;
    $("save-status").textContent = "";
  }
  $("pattern-link").textContent = "";
  $("pattern-state").textContent = valid
    ? (patternId(draft) === patternId(chart)
        ? L("In play", "当前谱面")
        : L("Draft", "尚未应用")) +
      " · " +
      bpm +
      " BPM · " +
      names.B +
      " × " +
      draft.filter((n) => n === "B").length
    : L(
        "Use at least two of each: left, right and both.",
        "左、右、合各需至少两拍。",
      );
}
cells.forEach(
  (cell, i) =>
    (cell.onclick = () => {
      draft[i] = { L: "R", R: "B", B: "L" }[draft[i]];
      renderDraft();
    }),
);
$("edit-pattern").onclick = () => {
  $("compose").scrollIntoView();
  cells[0].focus({ preventScroll: true });
};
function applyPattern(notes) {
  chart = [...notes];
  draft = [...chart];
  selectTempo(bpm);
  $("duet").scrollIntoView();
  $("start-duet").focus({ preventScroll: true });
}
$("standard").onclick = () => applyPattern(standard);
$("apply-pattern").onclick = () => applyPattern(draft);
$("send-pattern").onclick = async () => {
  const url = origin + hash(null, draft);
  const text =
    L("Play my rhythm duet", "试试我的双人节奏谱") + " · " + bpm + " BPM";
  try {
    if (navigator.share) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(text + "\n" + url);
      $("pattern-link").textContent = L(
        "Pattern link copied",
        "谱面链接已复制",
      );
    }
    shared("coop");
  } catch (e) {
    if (e.name !== "AbortError") $("pattern-link").textContent = url;
  }
};
if (typeof __DUET_FILE__ === "undefined")
  $("save-duet").onclick = async () => {
    const target = hash(null, draft);
    if (!invite(target)) return;
    try {
      const response = await fetch("/duet-kit.txt");
      if (!response.ok) throw Error("Unavailable");
      const file = await response.text();
      const marker = 'data-start="auto"';
      if (!file.startsWith("<!doctype html>") || !file.includes(marker))
        throw Error("Invalid kit");
      const html = file.replace(
        marker,
        'data-start="' + L("en", "zh") + "/" + target.slice(1) + '"',
      );
      const url = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.download = "hugh-duet-" + target.split("/")[1] + "bpm.html";
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      $("save-status").textContent = L(
        "Download unavailable. Reconnect and try again.",
        "暂时无法下载，请联网重试。",
      );
    }
  };
let bar = incoming?.bar ?? 0;
const bars = [...$("bars").children];
const speed = $("speed");
speed.value = String(bpm);
const barName = (i) => L("Bar " + (i + 1), "第 " + (i + 1) + " 小节");
function showBars() {
  $("loop-status").textContent = "";
  bars.forEach((button, i) => {
    button.setAttribute("aria-pressed", i === bar);
    button.lastElementChild.textContent = chart
      .slice(i * 4, i * 4 + 4)
      .map((n) => names[n])
      .join(" · ");
  });
}
bars.forEach(
  (button, i) =>
    (button.onclick = () => {
      bar = i;
      showBars();
    }),
);
speed.onchange = showBars;
$("find-loop").onclick = () => {
  $("practice").scrollIntoView();
  bars[bar].focus({ preventScroll: true });
};
$("loop").onclick = () => start(practiceRun(Number(speed.value), chart, bar));
const loopHash = () =>
  "#loop/" + (bar + 1) + "/" + speed.value + patternId(chart);
$("send-loop").onclick = async () => {
  const url = origin + loopHash();
  try {
    if (navigator.share)
      await navigator.share({
        text: barName(bar) + " · " + speed.value + " BPM × 4",
        url,
      });
    else {
      await navigator.clipboard.writeText(url);
      $("loop-status").textContent = L("Link copied", "已复制链接");
    }
    shared("coop");
  } catch (e) {
    if (e.name !== "AbortError") $("loop-status").textContent = url;
  }
};
const ticks = [...$("timeline").children];
function personalBest(hits) {
  const key = "hugh-duet-v1:" + bpm + patternId(chart);
  try {
    const raw = localStorage.getItem(key);
    const previous = /^(?:[0-9]|1[0-6])$/.test(raw) ? Number(raw) : -1;
    if (hits !== undefined && hits > previous) {
      localStorage.setItem(key, String(hits));
      return L("New best: ", "刷新纪录：") + hits + "/16";
    }
    if (previous >= 0)
      return L("Device best: ", "本机最佳：") + previous + "/16";
  } catch {}
  return "";
}
function reset() {
  showBars();
  $("weak").hidden = true;
  renderDraft();
  $("edit-pattern").textContent =
    (patternId(chart)
      ? L("Custom pattern · Edit", "自编谱 · 编辑")
      : L("Make a beat pattern", "自编节奏谱")) + " ↓";
  $("lanes").hidden = false;
  $("start-duet").textContent = L("Start duet", "开始合拍") + " ▶";
  for (const b of document.querySelectorAll("[data-bpm]"))
    b.setAttribute("aria-pressed", Number(b.dataset.bpm) === bpm);
  $("target").hidden = goal === null;
  $("target").textContent =
    L("Friend’s score: ", "好友成绩：") + goal + "/16 · " + bpm + " BPM";
  $("language").hash = localHash(hash(), L("zh", "en"));
  if (portable) $("online").hash = hash();
  $("score").textContent = "0 / 16";
  $("combo").textContent = "× 0";
  $("feedback").textContent = L("Tap at the line", "到线就按");
  $("guide").textContent = welcome;
  $("best").textContent = personalBest();
  $("notice").textContent = "";
  $("report").hidden = $("share-duet").hidden = true;
  $("next-duet").hidden = true;
  $("poster-box").replaceChildren();
  for (const t of ticks) t.className = "";
  for (const [i, track] of tracks.entries()) {
    track.replaceChildren();
    for (const offset of i ? [22, 84] : [52, 84]) {
      const n = document.createElement("i");
      n.style.top = offset + "%";
      n.style.transform = "translateY(-50%)";
      track.append(n);
    }
  }
}
function selectTempo(value) {
  bpm = value;
  speed.value = String(bpm);
  goal = null;
  history.replaceState(null, "", localHash(hash()));
  reset();
}
for (const b of document.querySelectorAll("[data-bpm]"))
  b.onclick = () => selectTempo(Number(b.dataset.bpm));
$("sound").onclick = () => {
  sound = !sound;
  $("sound").setAttribute("aria-pressed", sound);
  $("sound").textContent = sound
    ? L("Sound on", "声音开")
    : L("Sound off", "声音关");
};
function soundtrack() {
  audio = new AudioContext();
  const start = audio.currentTime + (zero - performance.now()) / 1000;
  const melody = [0, 4, 7, 12, 9, 7, 4, 2, 5, 9, 12, 16, 14, 11, 7, 12];
  function note(when, hz, level, length) {
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    tone.connect(gain).connect(audio.destination);
    tone.start(when);
    tone.stop(when + length);
  }
  for (let i = -4; i < chart.length; i++) {
    const when = Math.max(audio.currentTime, start + (i * run.step) / 1000);
    note(when, i < 0 ? 440 : 1100, 0.06, 0.07);
    if (i < 0) continue;
    const pitch = run.bar === undefined ? i : run.bar * 4 + (i % 4);
    const hz = 261.63 * 2 ** (melody[pitch] / 12);
    note(when, hz, 0.11, 0.24);
    if (run.notes[i] === "B") note(when, hz / 2, 0.12, 0.24);
  }
}
function mode(on) {
  active = on;
  $("practice").hidden = $("pattern-bar").hidden = $("compose").hidden = on;
  $("duet").classList.toggle("running", on);
  $("settings").hidden = $("start-duet").hidden = $("target").hidden = on;
  $("stop-duet").hidden = !on;
  pads.forEach((p) => {
    p.disabled = !on;
    p.classList.remove("lit");
  });
  if (!on) {
    $("target").hidden = goal === null;
    cancelAnimationFrame(frame);
    audio?.close().catch(() => {});
    audio = null;
    for (const t of tracks) t.replaceChildren();
  }
}
function press(i, time) {
  if (active && strike(run, i, time - zero)) {
    lit[i] = performance.now() + 95;
    if (run.bar === undefined) firstInput("coop");
  }
}
pads.forEach((p, i) => {
  p.onpointerdown = (e) => {
    e.preventDefault();
    press(i, e.timeStamp);
  };
  p.oncontextmenu = (e) => e.preventDefault();
  p.onclick = (e) => {
    if (e.detail === 0) press(i, e.timeStamp);
  };
});
window.addEventListener("keydown", (e) => {
  if (!active || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  if (e.code === "Escape") return cancel();
  const i = keys.side(e.code);
  if (i >= 0) {
    e.preventDefault();
    press(i, e.timeStamp);
  }
});
function cancel() {
  if (!active) return;
  mode(false);
  reset();
  $("guide").textContent = L(
    "Interrupted · Restart when ready.",
    "本场中断，准备好可重新开始。",
  );
}
$("stop-duet").onclick = cancel;
window.addEventListener("blur", cancel);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancel();
});
window.addEventListener("hashchange", () => location.reload());
function tick() {
  if (!active) return;
  const now = performance.now(),
    beat = (now - zero) / run.step;
  const height = tracks[0].clientHeight;
  for (const [n, index] of notes) {
    const d = index - beat;
    n.hidden = d > 3.2 || d < -0.48;
    if (!n.hidden)
      n.style.transform = "translateY(" + ((1 - d / 3) * height - 12) + "px)";
  }
  pads.forEach((p, i) => p.classList.toggle("lit", now < lit[i]));
  const count = Math.min(chart.length, Math.max(0, Math.floor(beat + 0.5)));
  if (!count)
    $("feedback").textContent =
      beat < 0 ? L("Ready ", "准备 ") + Math.ceil(-beat) : L("Go!", "开始！");
  if (count > scored) {
    const result = summary(run, count);
    for (let i = scored; i < count; i++)
      ticks[i].className = result.marks[i] === "hit" ? "hit" : "missed";
    scored = count;
    if (run.bar !== undefined && count % 4 === 0 && count < 16)
      $("guide").textContent =
        barName(run.bar) +
        " · " +
        speed.value +
        " BPM · " +
        L("Loop ", "第 ") +
        (count / 4 + 1) +
        L(" / 4", " / 4 遍");
    $("score").textContent = result.hits + " / 16";
    $("combo").textContent = "× " + result.combo;
    $("feedback").textContent = labels[result.marks[count - 1]];
    if (count === chart.length) return finish(result);
  }
  frame = requestAnimationFrame(tick);
}
$("start-duet").onclick = () => start(makeRun(bpm, chart));
function start(nextRun) {
  reset();
  mode(true);
  newRun();
  run = nextRun;
  if (run.bar !== undefined)
    $("guide").textContent =
      barName(run.bar) +
      " × 4 · " +
      speed.value +
      " BPM · " +
      L("Practice", "练习");
  scored = 0;
  notes = [];
  lit = [0, 0];
  for (const [i, track] of tracks.entries()) {
    track.replaceChildren();
    run.notes.forEach((kind, index) => {
      if (kind !== "B" && kind !== (i ? "R" : "L")) return;
      const n = document.createElement("i");
      track.append(n);
      notes.push([n, index]);
    });
  }
  $("duet").scrollIntoView({ block: "start" });
  zero = performance.now() + run.step * 4;
  if (sound)
    try {
      soundtrack();
    } catch {
      $("notice").textContent = L(
        "Audio unavailable · Follow the notes",
        "声音不可用，请跟随音符",
      );
    }
  tick();
}
function finish({ hits, best, duos, marks }) {
  mode(false);
  reset();
  if (!run.taps.some((row) => row.some((t) => t !== null))) {
    $("guide").textContent = L(
      "No notes played. Tap the lanes or use the keys shown.",
      "没有检测到按键，请点击轨道或按提示键。",
    );
    return;
  }
  const drill = run.bar !== undefined;
  if (!drill) completeRun("coop");
  $("lanes").hidden = true;
  const verdict = drill
    ? L("Practice", "练习")
    : goal === null
      ? hits === 16
        ? L("Perfect!", "满分！")
        : L("Team score", "合作得分")
      : hits > goal
        ? L("Target beaten", "超过目标")
        : hits === goal
          ? L("Tie", "平局")
          : L("Below target", "未达目标");
  $("score").textContent = hits + " / 16";
  $("combo").textContent = "× " + best;
  $("feedback").textContent = verdict;
  marks.forEach(
    (mark, i) => (ticks[i].className = mark === "hit" ? "hit" : "missed"),
  );
  $("report").hidden = false;
  $("share-duet").hidden = drill;
  $("start-duet").textContent = L("Play again", "再来一次");
  $("result").textContent = verdict + " · " + hits + "/16";
  const stats =
    L("Double notes ", "合拍 ") +
    duos +
    "/" +
    run.notes.filter((n) => n === "B").length +
    " · " +
    L("Best streak ", "最长连击 ") +
    best;
  $("guide").textContent = stats;
  const bothPlayed = [0, 1].every((i) =>
    run.taps.some((row) => row[i] !== null),
  );
  if (!drill)
    $("best").textContent = personalBest(bothPlayed ? hits : undefined);
  const direction = hits >= 14 ? 1 : hits < 10 ? -1 : 0;
  const next = tempos[tempos.indexOf(bpm) + direction];
  if (!drill && direction && next) {
    const button = $("next-duet");
    button.hidden = false;
    button.textContent =
      (direction > 0 ? L("Try ", "挑战 ") : L("Full game · ", "完整挑战 · ")) +
      next +
      " BPM ▶";
    button.onclick = () => {
      selectTempo(next);
      $("start-duet").click();
    };
  }
  const results = barScores(marks);
  const weakest = results.indexOf(Math.min(...results));
  if (drill) {
    $("best").textContent = "";
    $("stats").textContent =
      barName(run.bar) +
      " · " +
      speed.value +
      " BPM · " +
      results.map((score) => score + "/4").join(" → ");
    $("start-duet").textContent =
      L("Full game", "完整挑战") + " · " + bpm + " BPM";
    $("weak").hidden = false;
    $("weak").textContent = L("Repeat practice", "再练四遍") + " ▶";
    $("weak").onclick = () => {
      bar = run.bar;
      speed.value = String(Math.round(60000 / run.step));
      $("loop").click();
    };
  } else {
    $("stats").textContent = bpm + " BPM · " + stats;
    if (hits < 16) {
      bar = weakest;
      speed.value = String(tempos[Math.max(0, tempos.indexOf(bpm) - 1)]);
      showBars();
      $("weak").hidden = false;
      const practiceSpeed = speed.value;
      $("weak").textContent =
        L("Practice ", "练习 ") +
        barName(bar) +
        " · " +
        results[bar] +
        "/4 · " +
        practiceSpeed +
        " BPM ▶";
      $("weak").onclick = () => {
        bar = weakest;
        speed.value = practiceSpeed;
        $("loop").click();
      };
    }
  }
  const first = marks.findIndex((m) => m !== "hit");
  const tip = {
    split: L("Count down together before a double.", "合拍前一起数拍。"),
    extra: L(
      "Let your partner play their solo notes.",
      "对方单独出音符时记得停手。",
    ),
    early: L(
      "Wait for the center of the note to touch the line.",
      "等音符中心到白线再按。",
    ),
    late: L("Try tapping a little sooner.", "下一局试试早一点按。"),
    miss: L(
      "Follow one lane each. Try 80 BPM first.",
      "每人盯一条轨道，可以先试 80 BPM。",
    ),
  };
  $("coach").textContent =
    first < 0
      ? L("Try another tempo or switch sides.", "换个速度或交换位置再试试。")
      : L("Beat ", "第 ") +
        (first + 1) +
        L(": ", " 拍：") +
        labels[marks[first]] +
        " · " +
        tip[marks[first]];
  $("beats").innerHTML = marks
    .map(
      (mark, i) =>
        `<tr><td>${i + 1}</td><td>${names[run.notes[i]]}</td>${run.taps[i].map((t) => `<td>${t === null ? "—" : Math.round(t)}</td>`).join("")}<td>${labels[mark]}</td></tr>`,
    )
    .join("");
  if (drill) {
    $("duet").scrollIntoView({ block: "start" });
    return;
  }
  const url = origin + hash(hits);
  const title = patternId(chart)
    ? L("Custom duet", "自编双人合拍")
    : L("Rhythm duet", "双人合拍");
  $("share-duet").onclick = async () => {
    const text = title + " · " + bpm + " BPM · " + hits + "/16";
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(text + "\n" + url);
        $("notice").textContent = L("Copied", "已复制");
      }
      shared("coop");
    } catch (e) {
      if (e.name !== "AbortError") $("notice").textContent = url;
    }
  };
  const holder = document.createElement("p"),
    anchor = document.createElement("span");
  holder.append(anchor);
  $("poster-box").append(holder);
  import("./score-card.js")
    .then(({ offerCard }) =>
      offerCard(anchor, url, L, {
        title,
        score: hits + "/16",
        file: "duet",
        detail: bpm + " BPM · " + stats,
        prompt: L("Play as a team", "两人一起挑战"),
      }),
    )
    .catch(() => {
      anchor.textContent = url;
    });
  $("duet").scrollIntoView({ block: "start" });
}
reset();
if (incoming) {
  $("language").hash = localHash(loopHash(), L("zh", "en"));
  $("find-loop").click();
}
$("start-duet").disabled = false;
if (typeof __DUET_FILE__ === "undefined" && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
