import { allowed, consent, count } from "./counts.js";
import { readPull, schedule, showPull, total } from "./pull.js";
import { controls } from "./keys.js";
import { games, modes } from "./catalog.js";
import {
  newMatch,
  round,
  bot,
  press,
  advance,
  result,
  deviceBest,
  award,
  lit,
  dot,
  beatAt,
  signalTime,
  recordDaily,
  readDailyTarget,
  compareDaily,
  dailyStreak,
} from "./engine.js";
const $ = (s) => document.querySelector(s),
  panel = $("#panel");
const zh = document.documentElement.lang === "zh-CN",
  L = (en, cn) => (zh ? cn : en);
// A portal hosts the game inside an arbitrary subdirectory. Never share a CDN URL.
const portable = document.body.hasAttribute("data-portable");
const publicPage = portable
  ? "https://game.chcbz.net" + document.body.dataset.portable
  : location.origin + location.pathname;
const gameHref = (id) =>
  portable
    ? document.body.hasAttribute("data-pocket")
      ? "#" + (zh ? "zh-" : "en-") + id
      : (zh ? "zh-" : "en-") + id + ".html"
    : (zh ? "/zh" : "") + "/play/" + id + "/";
const deck = document.body.dataset.deck
  ? document.body.dataset.deck.split(" ")
  : undefined;
const fixed = document.body.dataset.game;
const modeName = (m) => modes[m][zh ? 1 : 0];
const title = (id) => games.find((g) => g[0] === id)[zh ? 3 : 2];
const day = () => new Date().toISOString().slice(0, 10);
const dailySeed = () => Number(day().replaceAll("-", ""));
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const solo = () => ["solo", "daily"].includes(m.mode);
const player = (i) =>
  m.preset?.fixture
    ? "P" + m.preset.fixture[i]
    : solo() && i === 1
      ? m.pull
        ? L("Pace", "节奏")
        : "CPU"
      : L("Player ", "玩家 ") + (i + 1);
let m,
  r,
  raf,
  origin,
  actions,
  live = false;
const dataKey = portable
  ? "hugh-games-portal-v1:" + new URL(".", import.meta.url).pathname
  : "chcbz-party-v1";
const keys = controls(L, dataKey + ":keys");
if ($("#test-keys")) {
  $("#test-keys").onclick = keys.open;
  const testKeys = () => {
    if (location.hash !== "#keys" || panel.open || $("#finder")?.open) return;
    history.replaceState(null, "", location.pathname + location.search);
    keys.open();
  };
  window.addEventListener("hashchange", testKeys);
  testKeys();
}
let data = { fav: [], recent: [], played: 0, days: [], dailyWins: 0 };
try {
  Object.assign(data, JSON.parse(localStorage.getItem(dataKey)));
} catch {}
data.best ??= {};
const bestLabel = (id) =>
  title(id) +
  " · " +
  data.best[id] +
  (id === "tug" ? L(" taps", " 次") : " ms");
function save() {
  try {
    localStorage.setItem(dataKey, JSON.stringify(data));
  } catch {}
}
function refresh() {
  let visible = 0;
  document.querySelectorAll("[data-card]").forEach((card) => {
    const yes = data.fav.includes(card.dataset.card),
      f = card.querySelector(".fav");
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
if (data.fav.length) refresh();
const btn = (id, t, c = "dark") =>
  `<button class="btn ${c}" id="${id}">${t}</button>`;
let audio;
function unlock() {
  if (!data.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}
function tone(hz) {
  if (!data.sound || audio?.state !== "running") return;
  const osc = audio.createOscillator(),
    amp = audio.createGain(),
    now = audio.currentTime;
  osc.frequency.value = hz;
  amp.gain.setValueAtTime(0.08, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  osc.connect(amp).connect(audio.destination);
  osc.start();
  osc.stop(now + 0.1);
}
function audioLabel() {
  $("#audio").textContent = data.sound
    ? L("Sound: on", "音效：开")
    : L("Sound: off", "音效：关");
  $("#audio").setAttribute("aria-pressed", !!data.sound);
}
audioLabel();
$("#audio").onclick = () => {
  data.sound = !data.sound;
  save();
  unlock();
  audioLabel();
  tone(550);
};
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
  // The previous close event can arrive after the dialog is opened again.
  if (panel.open) return;
  stop();
  panel.replaceChildren();
};
const dailyPage =
  "https://game.chcbz.net" + (zh ? "/zh/" : "/") + "daily-challenge/";
if ($("#invite-today"))
  $("#invite-today").onclick = () =>
    share(
      dailyPage + "#v1/daily/2/" + dailySeed(),
      L(
        "Play the same daily challenge against the CPU · ",
        "来挑战同一组人机对决 · ",
      ) +
        day() +
        " UTC · Hugh Games",
      $("#daily-link"),
      true,
    );
let refreshWeek;
if ($("#week"))
  import("./daily.js").then(({ mountWeek }) => {
    refreshWeek = mountWeek({
      $,
      data,
      L,
      day,
      title,
      start,
      share,
      dailyPage,
    });
  });
$("#stats").onclick = () => {
  const streak = dailyStreak(data.days, day());
  const records = ["flash", "reverse", "clock", "tug"]
    .filter((id) => Number.isFinite(data.best[id]))
    .map(
      (id) => `<a class="recent" href="${gameHref(id)}">${bestLabel(id)} ↗</a>`,
    )
    .join("");
  box(
    `<h2>${L("My stats", "我的记录")}</h2><p>${L("Completed matches", "已完成比赛")} · ${data.played}</p><p>${L("Daily wins (days)", "每日挑战获胜天数")} · ${data.dailyWins}</p><p>${L("Daily streak", "连续挑战天数")} · ${streak}</p>
    ${!portable ? `<a class="recent" href="${zh ? "/zh" : ""}/daily-challenge/">${L("Daily games · last 7 days", "每日挑战 · 近 7 天")} ↗</a>` : ""}
    ${Number.isFinite(data.soundMedian) ? `<a class="recent" href="${zh ? "/zh" : ""}/reaction-time-test/#sound">${L("Sound · Best median", "听觉 · 最佳中位数")} · ${data.soundMedian} ms ↗</a>` : ""}
    ${Number.isFinite(data.reactionMedian) ? `<a class="recent" href="${zh ? "/zh" : ""}/reaction-time-test/">${L("Visual · Best median", "视觉 · 最佳中位数")} · ${data.reactionMedian} ms ↗</a>` : ""}
    ${records ? `<h3>${L("Best on this device", "本机最佳")}</h3>${records}` : ""}
    <h3>${L("Recently played", "最近玩过")}</h3>${data.recent.map((id) => `<a class="recent" href="${gameHref(id)}">${title(id)} ↗</a>`).join("") || "—"}`,
  );
};
document
  .querySelectorAll("[data-mode]")
  .forEach((b) => (b.onclick = () => setup(b.dataset.mode)));
function quickStart(id, mode) {
  if (!games.some(([key]) => key === id) || !["duel", "solo"].includes(mode))
    return;
  start(mode, 2, randomSeed(), {
    quick: true,
    fixed: id,
    page: new URL(gameHref(id), location.origin).href,
    name: title(id),
  });
}
document.querySelectorAll("[data-quick]").forEach((button) => {
  button.onclick = () =>
    quickStart(
      button.closest("[data-card]").dataset.card,
      button.dataset.quick,
    );
  button.disabled = false;
});
if (!portable)
  $("#privacy").onclick = () => {
    box(
      `<h2>${L("Anonymous counts", "匿名统计")}</h2><p>${L("Optional: help us improve by counting page views, starts, finishes and shares by day, language, page, game, mode and source category. No IDs, IP addresses, scores or full URLs are saved in these counts. We keep up to five weeks on this server. Your choice stays on this device. Browser privacy signals take priority.", "可自愿开启本站统计，按天、语言、页面、玩法、模式和来源类别计数访问、开局、完赛和分享等操作。统计日志不保存身份标识、IP、成绩或完整网址，最多保留五周。偏好仅保存在本机，浏览器禁止追踪设置优先。")}</p>${btn("consent", allowed ? L("Turn off", "关闭统计") : L("Turn on", "开启统计"))}`,
    );
    $("#consent").onclick = () => {
      consent(!allowed);
      if (allowed) count("view");
      panel.close();
      privacyLabel();
    };
  };
function privacyLabel() {
  $("#privacy").textContent = allowed
    ? L("Counts: on", "统计：开")
    : L("Counts: off", "统计：关");
}
if (!portable) {
  privacyLabel();
  window.addEventListener("storage", () => {
    privacyLabel();
    const toggle = $("#consent");
    if (toggle)
      toggle.textContent = allowed
        ? L("Turn off", "关闭统计")
        : L("Turn on", "开启统计");
  });
  const finder = $("#finder");
  let loading, pendingSearch;
  const openFinder = async () => {
    if (panel.open || finder.open) return;
    const query = $("#query");
    query.value = "";
    pendingSearch = null;
    // Keep the first Enter if the search module is still in flight.
    if (!loading)
      query.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          pendingSearch = query.value;
        }
      };
    finder.showModal();
    loading ??= import("./find.js").then(({ initFinder }) =>
      initFinder({ games, gameHref, zh, data, finder }),
    );
    try {
      const show = await loading;
      if (finder.open) {
        show();
        if (pendingSearch && pendingSearch === query.value)
          $("#find-list a")?.click();
        pendingSearch = null;
      }
    } catch {
      loading = null;
      finder.close();
      $("#games").scrollIntoView();
    }
  };
  $("#find").onclick = openFinder;
  finder.querySelector("#close-finder").onclick = () => finder.close();
  document.addEventListener("keydown", (e) => {
    if (
      e.key !== "/" ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      panel.open ||
      $("#key-dialog") ||
      finder.open ||
      e.target.matches("input,textarea,select,[contenteditable]")
    )
      return;
    e.preventDefault();
    openFinder();
  });
}
if ($("#measure"))
  import("./reaction.js").then(({ installTest }) => {
    installTest({ $, box, btn, L, count, share, data, save });
    $("#measure").disabled = false;
  });
if ($("#ten"))
  import("./ten.js").then(({ installTen }) =>
    installTen({ $, box, btn, L, count, share, data, save }),
  );
if ($("#cps"))
  import("./cps.js").then(({ installCps }) =>
    installCps({ $, box, btn, L, count, share, data, save, keys }),
  );
export async function share(link, text, field, includeText = false) {
  const copy = includeText ? text + "\n" + link : link;
  try {
    if (navigator.share)
      await navigator.share({ title: "Hugh Games", text, url: link });
    else {
      await navigator.clipboard.writeText(copy);
      field.textContent = L("Copied", "已复制");
    }
    count("share");
  } catch (e) {
    if (e.name !== "AbortError") field.textContent = copy;
  }
}
$("#send").onclick = () =>
  share(publicPage + "#shared", document.title, $("#copied"));
function editCup(match, organizeCup) {
  box('<div id="organizer"></div>');
  organizeCup({
    host: $("#organizer"),
    match,
    page: publicPage,
    L,
    share,
    play(snapshot) {
      m = snapshot;
      count("setup", "cup", fixed || "none");
      ready();
    },
  });
}
function showBracket(match, expanded = false) {
  const host = $("#cup-plan");
  if (!host) return;
  const link =
    (match.preset?.page ?? publicPage) +
    "#v1/cup/" +
    match.score.length +
    "/" +
    match.seed;
  import("./bracket.js")
    .then(({ renderBracket, organizeCup }) => {
      if (host.isConnected)
        renderBracket(
          host,
          match,
          link,
          L,
          expanded,
          share,
          portable ? null : (snapshot) => editCup(snapshot, organizeCup),
        );
    })
    .catch(() => {
      host.textContent = L(
        "Bracket unavailable. The game still works.",
        "对阵图暂不可用，仍可正常开赛。",
      );
    });
}
for (const button of document.querySelectorAll("[data-draw]"))
  button.onclick = () => setup("cup", button.dataset.draw);
function setup(mode, initialSize) {
  if (mode === "cup" || mode === "relay") {
    box(
      `<h2>${modeName(mode)}</h2><p>${modes[mode][zh ? 3 : 2]}</p><label>${L("Players", "参与人数")} <select id="size">${[3, 4, 5, 6, 7, 8].map((n) => "<option>" + n + "</option>").join("")}</select></label><p>${btn("begin", mode === "cup" ? L("Play this draw", "按此签表开赛") : L("Draw & play", "开始比赛"))}${mode === "cup" ? btn("redraw", L("Redraw", "重新抽签"), "") : ""}</p>${mode === "cup" ? '<div id="cup-plan"></div>' : ""}`,
    );
    if (mode === "cup") {
      const size = $("#size");
      if (initialSize) size.value = initialSize;
      let seed;
      function draw() {
        seed = randomSeed();
        const next = document.createElement("div");
        next.id = "cup-plan";
        $("#cup-plan").replaceWith(next);
        showBracket(newMatch(mode, +size.value, seed), true);
      }
      draw();
      size.onchange = draw;
      $("#redraw").onclick = draw;
      $("#begin").onclick = () => start(mode, +size.value, seed);
    } else
      $("#begin").onclick = () => start(mode, +$("#size").value, randomSeed());
  } else start(mode, 2, mode === "daily" ? dailySeed() : randomSeed());
}
// Pocket imports carry a validated page preset only for the active match.
export function start(mode, n, seed, preset) {
  m = newMatch(mode, n, seed);
  m.preset = preset;
  m.pull = preset?.pull;
  count("setup", mode, preset?.fixed || fixed || "none");
  ready();
}
const score = () =>
  m.queue
    .slice(0, 2)
    .map((i) => player(i) + " · " + m.score[i])
    .join("　:　");
const currentRound = () =>
  round(m, m.preset?.fixed ?? fixed, m.preset?.deck ?? deck);
function startPull(bins) {
  start("solo", 2, 0, { fixed: "tug", pull: bins });
}
function targetLabel(target) {
  return L("Friend vs CPU · ", "好友对电脑 · ") + target.join(":");
}
function dailyComparison(match) {
  if (match.mode !== "daily" || match.champ == null || !match.started)
    return "";
  const target = match.preset?.target;
  const streak = match.seed === dailySeed() ? dailyStreak(data.days, day()) : 0;
  const summary = streak
    ? `<p>${L("Daily streak: ", "连续挑战：")}${streak}${L(streak === 1 ? " day" : " days", " 天")}</p>`
    : "";
  if (!target) return summary;
  const diff = compareDaily(match.score, target);
  const verdict =
    diff === 0
      ? L("Same score!", "与好友打平！")
      : diff > 0
        ? L("You beat the target!", "超过好友！")
        : L("Friend leads", "好友领先");
  return (
    `<div id="daily-comparison"><strong>${verdict}</strong><br>${targetLabel(target)}<br>${L("You vs CPU · ", "你对电脑 · ")}${match.score.join(":")}</div>` +
    summary
  );
}
function ready() {
  r = currentRound();
  const g = games.find((g) => g[0] === r.id);
  const waiting = m.queue.slice(2).concat(m.waiting);
  box(`<small>${modeName(m.mode)}${m.mode === "daily" ? " · #" + m.seed + (m.seed !== dailySeed() ? L(" · Practice", " · 练习") : "") : ""} / ${L("Round", "回合")} ${m.turn + 1}</small>
 ${m.preset?.target ? `<p>${targetLabel(m.preset.target)}</p>` : ""}
 <h2>${g[1]} ${title(r.id)}</h2><p>${g[zh ? 5 : 4]}</p>
 ${m.mode === "relay" ? "<strong>" + L("Wins needed: ", "夺冠所需胜场：") + Math.max(3, m.score.length - 1) + "</strong>" : ""}
 <div class="pair">${m.queue
   .slice(0, 2)
   .map(
     (i, j) =>
       `<b>${player(i)} · ${m.score[i]}<br>${j && solo() ? L("Automatic", "自动操作") : `<span data-key-side="${j}">${keys.name(j)}</span>`}</b>`,
   )
   .join("")}</div>
 <p>${solo() ? L("Tap orange or press its key.", "点橙色区域或按对应键。") : L("Tap your pad or press its key.", "点击各自色块或按对应键。")}</p>
 <button id="change-keys">${L("Test or change keys", "测试或更换按键")}</button>
 ${waiting.length ? `<small>${L("Waiting", "等候中")} · ${waiting.map(player).join(" / ")}</small>` : ""}
 <p>${btn("start", L("Start round", "开始回合"))}</p>
 ${m.mode === "cup" ? '<div id="cup-plan"></div>' : ""}`);
  if (m.preset?.fixture)
    $(".room small").textContent = L(
      "Round robin · One game",
      "单循环赛 · 一局定胜负",
    );
  if (m.pull) {
    $(".room small").textContent = L("5 s · Pace challenge", "5 秒 · 节奏挑战");
    $(".room p").textContent =
      L("Beat ", "超过 ") +
      total(m.pull) +
      L(
        " taps. Purple replays each second evenly: ",
        " 次即胜。紫方按每秒次数匀速回放：",
      ) +
      m.pull.join(" / ");
  }
  if (m.mode === "cup") showBracket(m);
  $("#change-keys").onclick = keys.open;
  $("#start").onclick = play;
}
function play() {
  unlock();
  panel.className = "playing";
  panel.dataset.rule = r.id;
  let lastCue = -4;
  panel.innerHTML = `<button class="exit" aria-label="${L("Pause", "暂停")}">Ⅱ</button>
 <button class="pad p0"><span></span><b></b><div class="meter" aria-hidden="true"><i></i><u></u></div><em></em></button>
 <div class="axis"><small></small><div class="bar"><i></i></div></div>
 <button class="pad p1"><span></span><b></b><div class="meter" aria-hidden="true"><i></i><u></u></div><em></em></button>`;
  $(".exit").onclick = pause;
  const pads = [...panel.querySelectorAll(".pad")];
  pads.forEach((pad, i) => {
    pad.disabled = i === 1 && solo();

    pad.querySelector("span").textContent =
      i && solo() ? player(1) : player(m.queue[i]) + " / " + keys.name(i);
    pad.onpointerdown = (e) => {
      e.preventDefault();
      input(i, e.timeStamp);
    };
    pad.oncontextmenu = (e) => e.preventDefault();
    pad.onclick = (e) => {
      if (e.detail === 0) input(i, e.timeStamp);
    };
  });
  $(".axis small").textContent = title(r.id) + "  /  " + score();
  actions = m.pull ? schedule(m.pull) : solo() ? bot(r, m.seed + m.turn) : [];
  origin = performance.now() + 1800;
  live = true;
  function tick() {
    if (!live) return;
    const t = signalTime(r, origin, performance.now(), true);
    update(t);
    if (!live) return;
    const cue = t < 0 ? Math.floor(t / 600) : 0;
    if (cue !== lastCue) {
      tone(cue < 0 ? 290 : 540);
      lastCue = cue;
    }
    $(".bar i").style.transform =
      "scaleX(" + (1 - Math.max(t, 0) / r.duration) + ")";
    pads.forEach((pad, i) => {
      const [signal, stat] = view(t, r.p[i]);
      const meter = pad.querySelector(".meter"),
        p = r.p[i];
      meter.hidden = t < 0;
      if (t >= 0 && ["stop", "beat", "dash", "tug"].includes(r.id)) {
        const x =
          r.id === "stop"
            ? dot(p.tap ?? t)
            : r.id === "beat"
              ? beatAt(t).left
              : r.id === "dash"
                ? 5 * p.points
                : 50 +
                  Math.max(
                    -48,
                    Math.min(48, (p.points - r.p[1 - i].points) * 4),
                  );
        meter.firstChild.style.left = x + "%";
        meter.lastChild.style.left =
          (r.id === "stop"
            ? r.target
            : r.id === "beat"
              ? 100 - x
              : r.id === "dash"
                ? 100
                : 50) + "%";
      }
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
      if (p.tap != null) return ["✓", L("Locked", "已记录")];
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
            ? keys.name(0)
            : r.p[0].points === r.p[1].points
              ? "="
              : solo()
                ? player(1)
                : keys.name(1)) +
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
    case "clock":
      return [
        p.tap != null && !(solo() && p === r.p[1]) ? "✓" : "GO",
        r.time + " s",
      ];
    case "stop": {
      return [
        p.tap == null ? "◎" : p.points,
        p.tap == null ? L("Stop on the ring", "停在目标圈") : "✓",
      ];
    }
    case "beat": {
      const beat = beatAt(t);
      const label =
        p.slot !== beat.slot
          ? L("Tap at the center", "两点相遇时按下")
          : p.lastBeat.hit
            ? L("Hit +1", "命中 +1")
            : p.lastBeat.offset < 0
              ? L("Early −1", "偏早 −1")
              : L("Late −1", "偏晚 −1");
      return [p.points, beat.slot + 1 + "/8 · " + label];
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
function input(i, stamp) {
  if (!live || (i === 1 && solo())) return;
  const t = signalTime(
    r,
    origin,
    r.shownAt == null ? performance.now() : stamp,
  );
  update(t);
  if (!live || t < 0) return;
  const p = r.p[i],
    before = p.points,
    shield = p.shield,
    tap = p.tap;
  press(r, i, t);
  if (p.points !== before || p.shield !== shield || p.tap !== tap) {
    if (!m.started) {
      count("start", m.mode, r.id);
      m.started = r.id;
    }
    const pad = $(".p" + i);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      pad.animate(
        [
          { boxShadow: "inset 0 0 0 9px #fff9" },
          { boxShadow: "inset 0 0 0 0 transparent" },
        ],
        { duration: 130 },
      );
    tone(p.points < before && r.id !== "clock" ? 150 : i ? 490 : 390);
  }
  update(t);
}
document.addEventListener("keydown", (e) => {
  if (!live || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  const side = keys.side(e.code);
  if (side !== -1) {
    e.preventDefault();
    input(side, e.timeStamp);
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
  const pullNames = r.id === "tug" ? m.queue.slice(0, 2).map(player) : null;
  if (m.pull) {
    const diff = r.p[0].points - r.p[1].points;
    if (m.started) count("complete", "solo", "tug");
    box(`<small>${L("5 s · Pace challenge", "5 秒 · 节奏挑战")}</small>
      <h2>${diff === 0 ? L("Draw", "平局") : diff > 0 ? L("You win!", "挑战成功！") : L("Pace wins", "未超过目标")}</h2>
      <p>${r.p[0].points} : ${r.p[1].points} · ${L("Gap: ", "相差 ") + Math.abs(diff) + L(" taps", " 次")}</p>
      ${btn("pull-retry", L("Race again", "再比一次"))}`);
    showPull({
      anchor: $("#pull-retry"),
      round: r,
      names: pullNames,
      solo: true,
      L,
      share,
      zh,
    });
    const bins = m.pull;
    $("#pull-retry").onclick = () => {
      count("rematch", "solo", "tug");
      startPull(bins);
    };
    return;
  }
  const reaction = r.id === "flash" || r.id === "reverse";
  const split =
    reaction && r.p.every((p) => p.tap != null && p.tap >= r.cue)
      ? Math.abs(
          Math.round(r.p[0].tap - r.cue) - Math.round(r.p[1].tap - r.cue),
        )
      : null;
  const gap = split == null ? "" : L("Gap: ", "相差 ") + split + " ms";
  const detail = reaction
    ? r.p.map((p) =>
        p.tap == null
          ? "—"
          : p.tap < r.cue
            ? L("Early", "抢跑")
            : Math.round(p.tap - r.cue) + " ms",
      )
    : r.id === "clock"
      ? r.p.map((p) => (p.tap == null ? "—" : Math.abs(p.points) + " ms"))
      : r.id === "beat"
        ? r.p.map(
            (p) =>
              p.points +
              L(" pts", " 分") +
              " (" +
              (p.hits || 0) +
              L("/8 hits", "/8 命中") +
              ")",
          )
        : r.p.map((p) => p.points);
  const times = reaction
    ? detail.map((time, i) => player(m.queue[i]) + " · " + time)
    : [];
  if (m.preset?.fixture) {
    if (m.started) {
      m.preset.record(side);
      count("complete", "duel", r.id);
    }
    box(
      `<small>${title(r.id)} · ${detail.join(" : ")}</small><h2>${m.started ? victor : L("No input · not scored", "无人操作，不计分")}</h2><p>${btn("to-league", L("Back to schedule", "返回赛程"))}</p>`,
    );
    $("#to-league").onclick = () => panel.close();
    return;
  }
  const record = deviceBest(r, solo(), data.best);
  award(m, side);
  data.recent = [r.id, ...data.recent.filter((x) => x !== r.id)].slice(0, 6);
  if (m.champ != null && m.started) {
    count("complete", m.mode, m.started);
    data.played++;
    recordDaily(data, m, day());
    if (m.mode === "daily") refreshWeek?.();
  }
  save();
  const over = m.champ != null;
  tone(over ? 880 : 660);
  const heading = over
    ? "♛ " + player(m.champ) + L(" wins!", " 夺冠！")
    : victor;
  box(`<small>${title(r.id)} · ${r.id === "clock" ? L("Timing error", "时间误差") : L("Round", "本局")} ${reaction ? m.turn : detail.join(" : ")} ${r.id === "echo" ? " / " + r.count : ""}</small>
 <h2>${heading}</h2>
 ${reaction ? `<div class="pair reaction-times">${times.map((t) => `<b>${t}</b>`).join("")}</div><strong id="reaction-gap">${gap}</strong>` : ""}
 ${dailyComparison(m)}
 ${over && !m.started ? `<p>${L("No player input — match not counted in stats.", "没有玩家操作，本场不计入战绩。")}</p>` : ""}
 ${record ? `<strong>★ ${L("New device best", "刷新本机纪录")} · ${bestLabel(r.id)}</strong>` : ""}
 <div class="stand">${m.score.map((s, i) => `<span>${player(i)} · <b>${s}</b></span>`).join("")}</div>
 ${!over ? "<p>" + L("Up next: ", "下一局：") + title(currentRound().id) + (m.score.length > 2 ? " · " + m.queue.slice(0, 2).map(player).join(" / ") : "") + "</p>" : ""}
 <p>${btn("next", over ? (m.preset && !m.preset.quick ? L("Replay link", "重玩此挑战") : L("New match", "再来一场")) : L("Next round", "下一回合"))}</p>
 ${m.mode === "cup" ? '<div id="cup-plan"></div>' : ""}
 ${over ? btn("share", L("Share challenge", "分享挑战"), "") + btn("poster", L("Score card", "下载战绩卡"), "") + '<p><output id="share-result"></output></p>' : ""}`);
  if (m.mode === "cup") showBracket(m);
  $("#next").onclick = () => {
    if (over) {
      count("rematch", m.mode, r.id);
      if (m.preset?.quick) quickStart(r.id, m.mode);
      else if (m.preset) start(m.mode, m.score.length, m.seed, m.preset);
      else if (m.mode === "daily") start("daily", 2, m.seed);
      else setup(m.mode);
    } else ready();
  };
  if (pullNames)
    showPull({
      anchor: $("#next").parentElement,
      round: r,
      names: pullNames,
      solo: solo(),
      L,
      share,
      zh,
    });
  if (!over) return;
  if (m.preset?.quick && m.started) {
    const ids = [...document.querySelectorAll("[data-card]:not([hidden])")].map(
      (card) => card.dataset.card,
    );
    const next = ids[(ids.indexOf(r.id) + 1) % ids.length];
    if (next && next !== r.id) {
      $("#next").insertAdjacentHTML(
        "afterend",
        btn("switch-game", L("Try ", "换一个 · ") + title(next), ""),
      );
      $("#switch-game").onclick = () => quickStart(next, m.mode);
    }
  }
  const isDaily = m.mode === "daily";
  if (isDaily && m.seed !== dailySeed()) {
    $("#next").insertAdjacentHTML(
      "afterend",
      btn("return-today", L("Play today", "挑战今天"), ""),
    );
    $("#return-today").onclick = () => setup("daily");
  }
  const plainLink =
    (m.preset?.page ?? (isDaily ? dailyPage : publicPage)) +
    "#v1/" +
    m.mode +
    "/" +
    m.score.length +
    "/" +
    m.seed;
  let link = plainLink;
  const name = isDaily
    ? modeName("daily") + " #" + m.seed
    : (m.preset?.name ?? (fixed ? title(fixed) : $("h1").textContent));
  $("#share").onclick = () =>
    share(
      link,
      isDaily
        ? name +
            " · " +
            L("Me vs CPU ", "我和电脑 ") +
            m.score.join(":") +
            L(" · Your turn!", " · 轮到你了！")
        : name + " · " + heading + L(" Can you beat that?", " 你能赢吗？"),
      $("#share-result"),
      isDaily,
    );
  const code = document.createElement("canvas");
  code.width = code.height = 336;
  code.id = "challenge-code";
  const prompt = L("Scan to replay this match", "扫码挑战同一场");
  code.setAttribute("aria-label", prompt);
  const output = $("#share-result");
  const scoreLink = plainLink + "/" + m.score.join("-");
  let draw;
  if (
    isDaily &&
    m.started &&
    plainLink.includes("/daily-challenge/#v1/") &&
    readDailyTarget(new URL(scoreLink).hash)
  ) {
    const label = document.createElement("label");
    label.id = "daily-include";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    label.append(
      toggle,
      L("Include my score in link & QR · ", "链接和二维码带上我的比分 · ") +
        m.score.join(":"),
    );
    $("#share").before(label);
    toggle.onchange = () => {
      link = toggle.checked ? scoreLink : plainLink;
      output.textContent = "";
      draw?.(code, link);
    };
  }
  const poster = $("#poster");
  poster.disabled = true;
  const replay =
    split != null && m.mode === "duel" && (m.preset?.fixed ?? fixed) === r.id
      ? {
          L,
          code,
          name,
          gap,
          cue: r.id === "flash" ? "GO" : "STOP",
          scores: r.p.map((p) => Math.round(p.tap - r.cue)),
        }
      : null;
  import("./qr-code.js")
    .then(({ drawCode }) => {
      draw = drawCode;
      drawCode(code, link);
      output.after(code, prompt);
      if (replay)
        import("./clip.js")
          .then(({ offerClip }) => offerClip(replay, poster))
          .catch(() => {});
    })
    .catch(() => {
      // Offline with an older cache: keep the text link and download available.
    })
    .finally(() => {
      poster.disabled = false;
    });
  $("#poster").onclick = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 1080;
    const c = canvas.getContext("2d");
    c.fillStyle = "#ffda58";
    c.fillRect(0, 0, 960, 1080);
    c.fillStyle = "#211e2c";
    c.font = "bold 44px sans-serif";
    c.fillText("Hugh Games / " + name, 64, 105, 832);
    c.font = "bold 78px sans-serif";
    c.fillText(heading, 64, 230, 830);
    c.font = "bold 40px sans-serif";
    c.fillText(
      modeName(m.mode) + "  /  " + m.turn + " " + L("rounds", "回合"),
      64,
      322,
    );
    m.score.forEach((s, i) =>
      c.fillText(player(i) + "   —   " + s, 64, 415 + i * 68, 410),
    );
    if (reaction && m.mode === "duel") {
      c.font = "bold 32px sans-serif";
      [
        L("Last round", "最后一局") + " · " + title(r.id),
        ...times,
        gap,
      ].forEach((line, i) => c.fillText(line, 64, 595 + 60 * i, 455));
    }
    if (pullNames && m.mode === "duel") {
      c.font = "bold 32px sans-serif";
      c.fillText(L("Last round · 5 s", "最后一局 · 5 秒"), 64, 595, 455);
      r.p.forEach((p, i) =>
        c.fillText(
          pullNames[i] +
            " · " +
            p.points +
            L(" taps", " 次") +
            " · " +
            (p.points / 5).toFixed(1) +
            " CPS",
          64,
          655 + i * 60,
          455,
        ),
      );
    }
    if (code.isConnected) {
      c.drawImage(code, 550, 432);
      c.font = "bold 28px sans-serif";
      c.textAlign = "center";
      c.fillText(prompt, 718, 815, 360);
      c.textAlign = "left";
    }
    c.font = "30px monospace";
    c.fillText(link, 64, 1010, 835);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "party-arena.png";
    a.click();
  };
}
if (!portable && fixed === "tug") {
  function openPull() {
    const bins = readPull(location.hash);
    if (!bins || panel.open) return;
    history.replaceState(null, "", location.pathname + location.search);
    startPull(bins);
  }
  window.addEventListener("hashchange", openPull);
  openPull();
}
function openMatchInvite() {
  if (panel.open) return;
  if (
    !portable &&
    location.hash.startsWith("#cup/") &&
    $('[data-mode="cup"]')
  ) {
    const hash = location.hash;
    import("./bracket.js").then(({ readCup, organizeCup }) => {
      if (panel.open || location.hash !== hash) return;
      const snapshot = readCup(hash);
      if (!snapshot) {
        box(
          "<h2>" +
            L("Invalid bracket", "无效的对阵进度") +
            "</h2><p>" +
            L(
              "Check the full link or draw a new bracket.",
              "请检查链接是否完整或重新抽签。",
            ) +
            "</p>",
        );
        return;
      }
      $("#language").hash = hash;
      editCup(snapshot, organizeCup);
    });
    return;
  }
  const dailyTarget = $("#week") && readDailyTarget(location.hash);
  const invite = location.hash.match(
    /^#v1\/(duel|solo|daily|relay|cup)\/([2-8])\/(\d{1,10})$/,
  );
  if (invite || dailyTarget) {
    const [, mode, n, seed] = invite || [
      location.hash,
      "daily",
      "2",
      dailyTarget.seed,
    ];
    if (
      (["cup", "relay"].includes(mode) ? +n >= 3 : +n === 2) &&
      +seed <= 4294967295 &&
      document.querySelector(`[data-mode="${mode}"]`)
    ) {
      $("#language").hash = location.hash;
      const practice = mode === "daily" && +seed !== dailySeed();
      box(
        `<h2>${mode === "daily" ? (practice ? L("Daily practice", "每日挑战练习") : L("Today’s challenge", "今日挑战")) : L("Challenge", "好友挑战")}</h2><p>${modeName(mode)} · ${fixed ? title(fixed) : "#" + seed}</p>${dailyTarget ? `<div id="daily-target"><strong>${targetLabel(dailyTarget.target)}</strong><p>${L("Play the same CPU. The higher point difference wins, even if you both lose. Unverified score.", "挑战相同的电脑对手，按净胜局比较。双方都输时，少输者胜。比分未经验证。")}</p></div>` : ""}${practice ? "<p>" + L("Practice only. This won’t change your streak.", "本场仅供练习，不影响连续挑战记录。") + "</p>" : ""}${btn("join", L("Play this match", "挑战同一场"))}`,
      );
      $("#join").onclick = () =>
        start(mode, +n, +seed, dailyTarget || undefined);
    }
  }
}
openMatchInvite();
if ($("#week")) window.addEventListener("hashchange", openMatchInvite);
else if (!portable)
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#cup/")) openMatchInvite();
  });
if (!portable && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
if ($("#saved")) {
  const saved = $("#saved"),
    install = $("#install");
  const unavailable = L(
    "Not saved yet · try reloading online",
    "尚未保存 · 请联网刷新",
  );
  async function checkOffline() {
    if (!("serviceWorker" in navigator)) {
      saved.textContent = L(
        "Offline storage unavailable",
        "当前浏览器不支持离线缓存",
      );
      return;
    }
    const timeout = setTimeout(() => {
      saved.textContent = unavailable;
    }, 15000);
    const reg = await navigator.serviceWorker.ready;
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => {
      clearTimeout(timeout);
      saved.textContent = e.data
        ? L("✓ Ready offline", "✓ 已可离线玩")
        : unavailable;
      channel.port1.close();
    };
    reg.active.postMessage("check-offline", [channel.port2]);
  }
  checkOffline().catch(() => {
    saved.textContent = unavailable;
  });
  let offer;
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone)
    install.hidden = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
  });
  window.addEventListener("appinstalled", () => {
    install.hidden = true;
  });
  install.onclick = async () => {
    if (offer) {
      const current = offer;
      offer = null;
      try {
        await current.prompt();
        return;
      } catch {}
    }
    box(`<h2>${L("Keep Hugh Games handy", "把游戏放到主屏幕")}</h2>
      <p>${L("iPhone or iPad: open in Safari, tap Share, then Add to Home Screen.", "iPhone 或 iPad：用 Safari 打开，轻点分享，选择「添加到主屏幕」。")}</p>
      <p>${L("In Chrome, look for Install or Add to Home screen in the menu. If unavailable, bookmark this page.", "Chrome：在菜单中选择「安装」或「添加到主屏幕」。如果没有这些选项，可以收藏本页。")}</p>
      <p>${L("Open the shortcut online once, then check this page for offline readiness.", "首次从主屏幕打开时先保持联网，再回本页确认离线状态。")}</p>`);
  };
}
