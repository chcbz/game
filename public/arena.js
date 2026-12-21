import { games, modes } from "./catalog.js";
import {
  newMatch,
  round,
  bot,
  press,
  advance,
  result,
  award,
  lit,
  dot,
} from "./engine.js";
const $ = (s) => document.querySelector(s),
  panel = $("#panel");
const zh = document.documentElement.lang === "zh-CN",
  L = (en, cn) => (zh ? cn : en);
const fixed = document.body.dataset.game;
const modeName = (m) => modes[m][zh ? 1 : 0];
const title = (id) => games.find((g) => g[0] === id)[zh ? 3 : 2];
const day = () => new Date().toISOString().slice(0, 10);
const dailySeed = () => Number(day().replaceAll("-", ""));
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const solo = () => ["solo", "daily"].includes(m.mode);
const player = (i) =>
  solo() && i === 1 ? "CPU" : L("Player ", "玩家 ") + (i + 1);
let m,
  r,
  raf,
  origin,
  actions,
  live = false;
const dataKey = "chcbz-party-v1";
let data = { fav: [], recent: [], played: 0, days: [], dailyWins: 0 };
try {
  Object.assign(data, JSON.parse(localStorage.getItem(dataKey)));
} catch {}
function save() {
  try {
    localStorage.setItem(dataKey, JSON.stringify(data));
  } catch {}
}
function refresh() {
  let visible = 0;
  document.querySelectorAll("[data-card]").forEach((card) => {
    const yes = data.fav.includes(card.dataset.card),
      f = card.querySelector("button");
    f.textContent = yes ? "♥" : "♡";
    f.setAttribute("aria-pressed", yes);
    card.hidden = $("#filter").getAttribute("aria-pressed") === "true" && !yes;
    if (!card.hidden) visible++;
  });
  $("#empty").hidden = visible > 0;
}
document.querySelectorAll(".fav").forEach(
  (f) =>
    (f.onclick = () => {
      const id = f.parentElement.dataset.card;
      data.fav = data.fav.includes(id)
        ? data.fav.filter((x) => x !== id)
        : [id, ...data.fav];
      save();
      refresh();
    }),
);
$("#filter").onclick = (e) => {
  const f = e.currentTarget;
  f.setAttribute("aria-pressed", f.getAttribute("aria-pressed") !== "true");
  refresh();
};
refresh();
const btn = (id, t, c = "dark") =>
  `<button class="btn ${c}" id="${id}">${t}</button>`;
function stop() {
  live = false;
  cancelAnimationFrame(raf);
}
function box(html) {
  stop();
  panel.className = "";
  panel.innerHTML = `<button class="exit" aria-label="${L("Close", "关闭")}">×</button><section class="room">${html}</section>`;
  $(".exit").onclick = () => panel.close();
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
panel.onclose = () => {
  stop();
  panel.replaceChildren();
};
$("#stats").onclick = () => {
  const d = new Date();
  if (!data.days.includes(day())) d.setUTCDate(d.getUTCDate() - 1);
  let streak = 0;
  while (data.days.includes(d.toISOString().slice(0, 10))) {
    streak++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  box(
    `<h2>${L("My stats", "我的记录")}</h2><p>${L("Completed matches", "已完成比赛")} · ${data.played}</p><p>${L("Daily wins (days)", "每日挑战获胜天数")} · ${data.dailyWins}</p><p>${L("Daily streak", "连续挑战天数")} · ${streak}</p><h3>${L("Recently played", "最近玩过")}</h3>${data.recent.map((id) => `<a class="recent" href="${zh ? "/zh" : ""}/play/${id}/">${title(id)} ↗</a>`).join("") || "—"}`,
  );
};
document
  .querySelectorAll("[data-mode]")
  .forEach((b) => (b.onclick = () => setup(b.dataset.mode)));
function setup(mode) {
  if (mode === "cup" || mode === "relay") {
    box(
      `<h2>${modeName(mode)}</h2><p>${modes[mode][zh ? 3 : 2]}</p><label>${L("Players", "参与人数")} <select id="size">${[3, 4, 5, 6, 7, 8].map((n) => "<option>" + n + "</option>").join("")}</select></label><p>${btn("begin", L("Draw & play", "开始比赛"))}</p>`,
    );
    $("#begin").onclick = () => start(mode, +$("#size").value, randomSeed());
  } else start(mode, 2, mode === "daily" ? dailySeed() : randomSeed());
}
function start(mode, n, seed) {
  m = newMatch(mode, n, seed);
  ready();
}
const score = () =>
  m.queue
    .slice(0, 2)
    .map((i) => player(i) + " · " + m.score[i])
    .join("　:　");
function ready() {
  r = round(m, fixed);
  const g = games.find((g) => g[0] === r.id);
  const waiting = m.queue.slice(2).concat(m.waiting);
  box(`<small>${modeName(m.mode)} / ${L("Round", "回合")} ${m.turn + 1}</small>
 <h2>${g[1]} ${title(r.id)}</h2><p>${g[zh ? 5 : 4]}</p>
 ${m.mode === "relay" ? "<strong>" + L("Wins needed: ", "夺冠所需胜场：") + Math.max(3, m.score.length - 1) + "</strong>" : ""}
 <div class="pair">${m.queue
   .slice(0, 2)
   .map(
     (i, j) =>
       `<b>${player(i)} · ${m.score[i]}<br>${j ? (solo() ? "CPU" : "L") : "A"}</b>`,
   )
   .join("")}</div>
 <p>${solo() ? L("Tap orange or press A.", "按橙色区域或 A 键。") : L("Orange: A · Purple: L. Tap your own pad on mobile.", "橙方按 A，紫方按 L。手机点击各自色块。")}</p>
 ${waiting.length ? `<small>${L("Waiting", "等候中")} · ${waiting.map(player).join(" / ")}</small>` : ""}
 <p>${btn("start", L("Start round", "开始回合"))}</p>`);
  $("#start").onclick = play;
}
function play() {
  panel.className = "playing";
  panel.innerHTML = `<button class="exit" aria-label="${L("Pause", "暂停")}">Ⅱ</button>
 <button class="pad p0"><span></span><b></b><em></em></button>
 <div class="axis"><small></small><div class="bar"><i></i></div></div>
 <button class="pad p1"><span></span><b></b><em></em></button>`;
  $(".exit").onclick = pause;
  const pads = [...panel.querySelectorAll(".pad")];
  pads.forEach((pad, i) => {
    pad.disabled = i === 1 && solo();
    if (r.id === "stop") pad.querySelector("b").className = "track";
    pad.querySelector("span").textContent =
      player(m.queue[i]) + " / " + (i ? (solo() ? "CPU" : "L") : "A");
    pad.onpointerdown = (e) => {
      e.preventDefault();
      input(i);
    };
    pad.oncontextmenu = (e) => e.preventDefault();
    pad.onclick = (e) => {
      if (e.detail === 0) input(i);
    };
  });
  $(".axis small").textContent = title(r.id) + "  /  " + score();
  actions = solo() ? bot(r, m.seed + m.turn) : [];
  origin = performance.now() + 1800;
  live = true;
  function tick() {
    if (!live) return;
    const t = performance.now() - origin;
    update(t);
    if (!live) return;
    $(".bar i").style.transform =
      "scaleX(" + (1 - Math.max(t, 0) / r.duration) + ")";
    pads.forEach((pad, i) => {
      const [signal, stat] = view(t, r.p[i]);
      const b = pad.querySelector("b"),
        em = pad.querySelector("em");
      if (b.textContent !== String(signal)) b.textContent = signal;
      if (em.textContent !== String(stat)) em.textContent = stat;
    });
    raf = requestAnimationFrame(tick);
  }
  tick();
}
function view(t, p) {
  const wait = L("Wait", "等待"),
    tap = L("Tap", "点击");
  if (t < 0) return [Math.ceil(-t / 600), title(r.id)];
  const slot = Math.floor(t / 700),
    v = r.values[slot];
  switch (r.id) {
    case "flash":
    case "reverse":
      return [
        t < r.cue
          ? r.id === "flash"
            ? "···"
            : "GO"
          : r.id === "flash"
            ? "GO"
            : "STOP",
        r.id === "flash"
          ? L("Tap on GO", "GO 时抢按")
          : L("Tap on STOP", "STOP 时抢按"),
      ];
    case "tug":
      return [
        p.points,
        L("Pull!", "连点拉绳！") +
          "  " +
          (r.p[0].points - r.p[1].points > 0
            ? "A"
            : r.p[0].points === r.p[1].points
              ? "="
              : "L") +
          " +" +
          Math.abs(r.p[0].points - r.p[1].points),
      ];
    case "dash":
      return [p.points, "/ 20 · " + tap];
    case "echo":
      return t < r.count * 420
        ? [t % 420 < 210 ? "✹" : "·", L("Count", "记次数")]
        : ["GO", String(p.points)];
    case "bank":
      return [
        p.tap !== null ? "✓ " + p.points : t < r.cue ? Math.floor(t) : "×",
        L("Bank before burst", "爆掉前锁定"),
      ];
    case "stop": {
      const x = Math.round(dot(p.tap ?? t) / 5),
        y = Math.round(r.target / 5);
      return [
        Array.from({ length: 21 }, (_, i) =>
          i === x ? "●" : i === y ? "◎" : "·",
        ).join(""),
        p.tap !== null ? "✓" : L("Stop on ◎", "停在 ◎"),
      ];
    }
    case "clock":
      return [p.tap != null ? "✓" : "GO", r.time + " s"];
    case "beat": {
      const i = Math.floor(Math.abs((t % 600) - 300) / 40);
      return ["●" + "·".repeat(2 * i) + "●", p.points + " / 8"];
    }
    case "match":
      return [
        ["◆", "●", "▲", "■"][v % 4] +
          " " +
          ["◆", "●", "▲", "■"][(v + (lit(r, slot) ? 0 : 1)) % 4],
        slot + 1 + "/8 · " + p.points,
      ];
    case "odd":
      return [v, slot + 1 + "/8 · " + p.points];
    case "guard":
      return [
        lit(r, r.tick) ? "▲" : "●",
        (p.shield ? "▲" : "●") +
          " " +
          "━".repeat(Math.ceil((1000 - (t % 1000)) / 125)) +
          " " +
          p.points,
      ];
  }
}
function update(t) {
  while (actions.length && actions[0] <= t) press(r, 1, actions.shift());
  advance(r, Math.min(t, r.duration));
  if (r.end != null || r.done || t >= r.duration) finish();
}
function input(i) {
  if (!live || (i === 1 && solo())) return;
  let t = performance.now() - origin;
  update(t);
  if (!live || t < 0) return;
  press(r, i, t);
  update(t);
}
document.addEventListener("keydown", (e) => {
  if (!live || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (["KeyA", "KeyL"].includes(e.code)) {
    e.preventDefault();
    input(e.code === "KeyA" ? 0 : 1);
  }
});
function pause() {
  if (!live) return;
  box(
    `<h2>${L("Paused", "已暂停")}</h2><p>${L("Restart this round with the same rules.", "本局将从倒数重新开始。")}</p>${btn("resume", L("Retry round", "重开本局"))}`,
  );
  $("#resume").onclick = ready;
}
panel.oncancel = (e) => {
  if (live) {
    e.preventDefault();
    pause();
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function finish() {
  stop();
  const side = result(r),
    victor =
      side < 0
        ? L("Draw", "平局")
        : player(m.queue[side]) + L(" wins", " 获胜");
  const detail =
    r.id === "clock"
      ? r.p.map((p) => (p.tap == null ? "—" : Math.abs(p.points) + " ms"))
      : r.p.map((p) => p.points);
  award(m, side);
  data.recent = [r.id, ...data.recent.filter((x) => x !== r.id)].slice(0, 6);
  if (m.champ != null) {
    data.played++;
    if (m.mode === "daily" && m.seed === dailySeed()) {
      if (!data.days.includes(day())) data.days.push(day());
      if (m.champ === 0 && data.lastDailyWin !== day()) {
        data.dailyWins++;
        data.lastDailyWin = day();
      }
    }
  }
  save();
  const over = m.champ != null;
  const heading = over
    ? "♛ " + player(m.champ) + L(" wins!", " 夺冠！")
    : victor;
  box(`<small>${title(r.id)} · ${r.id === "clock" ? L("Timing error", "时间误差") : L("Round", "本局")} ${detail.join(" : ")} ${r.id === "echo" ? " / " + r.count : ""}</small>
 <h2>${heading}</h2><div class="stand">${m.score.map((s, i) => `<span>${player(i)} <b>${s}</b></span>`).join("")}</div>
 <p>${btn("next", over ? L("New match", "再来一场") : L("Next round", "下一回合"))}</p>
 ${over ? btn("share", L("Share challenge", "分享挑战"), "") + btn("poster", L("Score card", "下载战绩卡"), "") + "<p><output></output></p>" : ""}`);
  $("#next").onclick = () => (over ? setup(m.mode) : ready());
  if (!over) return;
  const link =
    location.origin +
    location.pathname +
    "#v1/" +
    m.mode +
    "/" +
    m.score.length +
    "/" +
    m.seed;
  $("#share").onclick = async () => {
    try {
      if (navigator.share)
        await navigator.share({
          title: "Hugh Games",
          text: heading,
          url: link,
        });
      else {
        await navigator.clipboard.writeText(link);
        $("output").textContent = L("Link copied", "挑战链接已复制");
      }
    } catch {
      const field = $("output");
      if (field) field.textContent = link;
    }
  };
  $("#poster").onclick = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 1080;
    const c = canvas.getContext("2d");
    c.fillStyle = "#ffda58";
    c.fillRect(0, 0, 960, 1080);
    c.fillStyle = "#211e2c";
    c.font = "bold 44px sans-serif";
    c.fillText("Hugh Games / Party Arena", 64, 105);
    c.font = "bold 78px sans-serif";
    c.fillText(heading, 64, 230, 830);
    c.font = "bold 40px sans-serif";
    c.fillText(
      modeName(m.mode) + "  /  " + m.turn + " " + L("rounds", "回合"),
      64,
      322,
    );
    m.score.forEach((s, i) =>
      c.fillText(player(i) + "   —   " + s, 64, 415 + i * 68),
    );
    c.font = "30px monospace";
    c.fillText(link, 64, 1010, 835);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "party-arena.png";
    a.click();
  };
}
const invite = location.hash.match(
  /^#v1\/(duel|solo|daily|relay|cup)\/([2-8])\/(\d{1,10})$/,
);
if (invite) {
  const [, mode, n, seed] = invite;
  if (
    (["cup", "relay"].includes(mode) ? +n >= 3 : +n === 2) &&
    +seed <= 4294967295 &&
    (!fixed || ["duel", "solo"].includes(mode))
  ) {
    $("#language").href += location.hash;
    box(
      `<h2>${L("Challenge", "好友挑战")}</h2><p>${modeName(mode)} · ${fixed ? title(fixed) : "#" + seed}</p>${btn("join", L("Play this match", "挑战同一场"))}`,
    );
    $("#join").onclick = () => start(mode, +n, +seed);
  }
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
