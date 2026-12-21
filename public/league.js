import { breakDeck, breakSlide } from "./break.js";
import {
  fixtures,
  standings,
  leagueRoute,
  leaguePath,
  tableHash,
  readTable,
} from "./round-robin.js";
import { start, share } from "./arena.js";
import { games } from "./catalog.js";
const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang === "zh-CN",
  L = (en, cn) => (zh ? cn : en);
const gameIds = document.body.dataset.deck.split(" ");
// Return fixtures swap sides, not games.
const gameId = (r) =>
  gameIds[((r - 1) % (size - 1 + (size % 2))) % gameIds.length];
const gameTitle = (r) => games.find((g) => g[0] === gameId(r))[zh ? 3 : 2];
const base =
  "https://game.chcbz.net/" + (zh ? "zh/" : "") + "team-building-games/";
const headers = L(
  ["Rank", "Team", "W", "D", "L", "Pts"],
  ["排名", "队伍", "胜", "平", "负", "积分"],
);
const store = new Map();
let size,
  legs = 1;
const key = (n, format) =>
  "hugh-league-v1:" + (format === 2 ? "double:" : "") + n;
function data(n, format = legs) {
  const id = key(n, format);
  if (!store.has(id)) {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(id));
    } catch {}
    store.set(
      id,
      fixtures(n, format).map((_, i) =>
        Array.isArray(saved) && [-1, 0, 1].includes(saved[i]) ? saved[i] : null,
      ),
    );
  }
  return store.get(id);
}
function save(n, format = legs) {
  try {
    localStorage.setItem(key(n, format), JSON.stringify(data(n, format)));
    $("league-status").textContent = L("Saved on this device", "已保存在本机");
  } catch {
    $("league-status").textContent = L(
      "Storage unavailable. Download CSV before leaving.",
      "无法保存到本机，离开前请下载 CSV。",
    );
  }
}
function result(f, side) {
  return side === -1
    ? L("Draw", "平局")
    : side === 0
      ? "P" + f.a
      : side === 1
        ? "P" + f.b
        : "";
}
const tableRows = () =>
  standings(size, data(size), legs).map((p) => [
    p.rank,
    "P" + p.id,
    p.w,
    p.d,
    p.l,
    p.pts,
  ]);
function update() {
  const records = data(size),
    done = records.filter((v) => v !== null).length;
  const ranks = tableRows();
  $("league-ranks").innerHTML = ranks
    .map(
      (row) =>
        (done && row[0] === 1 ? '<tr class="leader">' : "<tr>") +
        row.map((v) => "<td>" + v + "</td>").join("") +
        "</tr>",
    )
    .join("");
  $("league-progress").textContent =
    done +
    " / " +
    records.length +
    L(" matches", " 场") +
    (done === records.length
      ? L(" · First: ", " · 第一名：") +
        ranks
          .filter((row) => row[0] === 1)
          .map((row) => row[1])
          .join(" / ")
      : "");
  const pending = records.indexOf(null);
  const next = $("league-next");
  next.hidden = pending === -1;
  if (pending !== -1) {
    const row = $(leaguePath(size, legs).slice(1) + "/" + (pending + 1));
    next.textContent =
      L("Next unplayed · #", "下场未赛 · #") +
      (pending + 1) +
      " · " +
      row.querySelector("b").textContent +
      " ↓";
    next.onclick = () => {
      $("fixtures")
        .querySelector(".selected-match")
        ?.classList.remove("selected-match");
      row.classList.add("selected-match");
      row.scrollIntoView({ block: "center" });
      row.querySelector("button").focus({ preventScroll: true });
    };
  }
  $("league-card").disabled = $("clear-league").disabled = !done;
  $("fixtures")
    .querySelectorAll("select")
    .forEach((el, i) => {
      el.value = records[i] ?? "";
      el.parentElement.querySelector("button").disabled = records[i] !== null;
    });
}
function change(n, format, i, value) {
  data(n, format)[i] = value;
  save(n, format);
  if (n === size && format === legs) update();
}
function draw(n, format = 1) {
  legs = format;
  $("league-legs").value = String(legs);
  $("league-format").textContent =
    legs === 2
      ? L(
          "Return leg: same game, opposite sides.",
          "次循环：双方交换位置，游戏不变。",
        )
      : L("Each pair plays once.", "每两队交手一次。");
  size = n;
  $("league-size").value = n;
  $("league-status").textContent = "";
  $("league-link").textContent = "";
  if (leagueRoute(location.hash) || location.hash === "#league")
    $("language").hash = leagueRoute(location.hash)
      ? location.hash
      : leaguePath(n, legs);
  const list = fixtures(n, legs);
  let markup = "",
    index = 0;
  for (let r = 1; r <= list.at(-1).round; r++) {
    const group = list.filter((f) => f.round === r);
    const bye = Array.from({ length: n }, (_, i) => i + 1).find((p) =>
      group.every((f) => p !== f.a && p !== f.b),
    );
    markup += `<section><h3>${legs === 2 && r > n - 1 + (n % 2) ? L("Return · ", "次循环 · ") : ""}${L("Round ", "第 ") + r + L("", " 轮")} · ${gameTitle(r)}${bye ? L(" · Bye: P", " · 轮空 P") + bye : ""}</h3>`;
    for (const f of group) {
      const pair = "P" + f.a + " vs P" + f.b;
      markup += `<div id="${leaguePath(n, legs).slice(1)}/${++index}"><b>${pair}</b><select aria-label="${pair} · ${L("Result", "赛果")}"><option value="">${L("Pending", "未赛")}</option>${[0, 1, -1].map((s) => `<option value="${s}">${result(f, s) + (s === -1 ? "" : L(" wins", " 胜"))}</option>`).join("")}</select><button>${L("Play", "开赛")} ↗</button></div>`;
    }
    markup += "</section>";
  }
  $("fixtures").innerHTML = markup;
  $("fixtures")
    .querySelectorAll("select")
    .forEach((el, i) => {
      const f = list[i];
      el.onchange = () =>
        change(n, format, i, el.value === "" ? null : Number(el.value));
      el.parentElement.querySelector("button").onclick = () => {
        if (data(n, format)[i] !== null) return;
        start("duel", 2, crypto.getRandomValues(new Uint32Array(1))[0], {
          fixed: gameId(f.round),
          fixture: [f.a, f.b],
          record: (side) => change(n, format, i, side),
        });
      };
    });
  update();
}
$("league-head").innerHTML = headers
  .map((h) => "<th scope='col'>" + h + "</th>")
  .join("");
$("league-size").onchange = $("league-legs").onchange = () => {
  const n = +$("league-size").value,
    format = +$("league-legs").value;
  history.replaceState(null, "", leaguePath(n, format));
  draw(n, format);
};
$("clear-league").onclick = () => {
  if (!confirm(L("Clear this group’s results?", "清空这组赛果吗？"))) return;
  data(size).fill(null);
  save(size);
  update();
};
$("league-share").onclick = () =>
  share(
    base + leaguePath(size, legs),
    (legs === 2
      ? L("Double round robin · ", "双循环赛 · ")
      : L("Round robin · ", "单循环赛 · ")) +
      size +
      L(" players", " 人"),
    $("league-link"),
    true,
  );
$("league-csv").onclick = () => {
  const rows = [
    [
      L("Round", "轮次"),
      L("Game", "游戏"),
      L("Orange", "橙方"),
      L("Purple", "紫方"),
      L("Winner", "胜者"),
    ],
    ...fixtures(size, legs).map((f, i) => [
      f.round,
      gameTitle(f.round),
      "P" + f.a,
      "P" + f.b,
      result(f, data(size)[i]),
    ]),
    [],
    headers,
    ...tableRows(),
    [],
    ["Hugh Games", base + leaguePath(size, legs)],
  ];
  const csv = rows
    .map((row) =>
      row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download =
    "hugh-" + (legs === 2 ? "double-" : "") + "round-robin-" + size + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
function invite() {
  document
    .querySelector("#fixtures .selected-match")
    ?.classList.remove("selected-match");
  const route =
    location.hash === "#league"
      ? { n: size || 5, legs }
      : leagueRoute(location.hash);
  if (route) {
    draw(route.n, route.legs);
    const fixture = $(location.hash.slice(1));
    if (fixture && fixture !== $("league")) {
      fixture.classList.add("selected-match");
      fixture.scrollIntoView({ block: "center" });
    } else $("league").scrollIntoView();
  } else {
    if (!size) draw(5);
    if ($("language").hash.startsWith("#league")) $("language").hash = "";
  }
}
invite();
window.addEventListener("hashchange", invite);

let setNumber = 513;
const play = $("break-play"),
  fresh = $("break-new"),
  send = $("break-send");
const panel = $("panel");
function selectSet(seed) {
  setNumber = seed;
  play.textContent = L("Present set ", "放映第 ") + seed + L("", " 套");
  $("break-link").textContent = "";
}
function showBreak() {
  const deck = breakDeck(setNumber, zh);
  let i = 0;
  panel.className = "projector";
  panel.innerHTML = `<div id="break-stage" aria-live="polite"></div><div id="break-controls">
 <button id="back-slide">${L("Back", "上一页")}</button>
 <button id="next-slide"></button>
 <button id="exit-slides">${L("Close", "关闭")}</button></div>`;
  const back = $("back-slide"),
    next = $("next-slide");
  function show(index) {
    i = index;
    $("break-stage").innerHTML = breakSlide(deck[i], i, zh);
    const link = $("break-stage").querySelector("a");
    if (link)
      import("./qr-code.js")
        .then(({ drawCode }) => {
          if (!link.isConnected) return;
          const code = document.createElement("canvas");
          code.width = code.height = 336;
          code.setAttribute("aria-hidden", "true");
          drawCode(code, link.href);
          link.prepend(code);
        })
        .catch(() => {}); // The playable link also works without the QR module.
    back.disabled = !i;
    next.textContent = i === 7 ? L("Restart", "重新开始") : L("Next", "下一页");
  }
  back.onclick = () => show(i - 1);
  next.onclick = () => show((i + 1) % 8);
  $("exit-slides").onclick = () => panel.close();
  panel.onkeydown = (e) => {
    if (
      !panel.classList.contains("projector") ||
      !["ArrowLeft", "ArrowRight"].includes(e.key)
    )
      return;
    e.preventDefault();
    if (!e.repeat) (e.key === "ArrowLeft" ? back : next).click();
  };
  panel.addEventListener(
    "close",
    () => {
      panel.onkeydown = null;
      panel.classList.remove("projector");
    },
    { once: true },
  );
  show(0);
  panel.showModal();
  next.focus();
}
function syncBreak() {
  const seed = /^#break\/([1-9]\d{0,5})$/.exec(location.hash);
  if (seed || location.hash === "#break") {
    selectSet(seed ? Number(seed[1]) : 513);
    $("language").hash = location.hash;
    $("break").scrollIntoView();
  } else if ($("language").hash.startsWith("#break")) $("language").hash = "";
}
play.onclick = showBreak;
fresh.onclick = () => {
  const seed = setNumber + 1 + Math.floor(Math.random() * 999998);
  const hash = "#break/" + (((seed - 1) % 999999) + 1);
  history.replaceState(null, "", hash);
  syncBreak();
  showBreak();
};
send.onclick = () =>
  share(
    base + "#break/" + setNumber,
    L("Team brain break", "团队破冰三连赛") + " · " + setNumber,
    $("break-link"),
    true,
  );
play.disabled = fresh.disabled = send.disabled = false;
selectSet(513);
syncBreak();
window.addEventListener("hashchange", syncBreak);

// Shared standings are read-only until an explicit import. In particular,
// merely opening a link must not overwrite the recipient's local competition.
const preview = document.createElement("dialog");
preview.id = "standings-preview";
preview.setAttribute("aria-labelledby", "snapshot-title");
document.body.append(preview);
preview.onclose = () => {
  if (!preview.open) preview.replaceChildren();
};
let request = 0;
async function showTable(hash, incoming) {
  const snapshot = readTable(hash);
  const ticket = ++request;
  if (!snapshot) {
    $("league-status").textContent = L(
      "Incomplete or invalid table. Check the full link.",
      "积分链接无效或不完整，请检查链接。",
    );
    $("league").scrollIntoView();
    return;
  }
  const { n, legs: format, results } = snapshot;
  const url = base + hash;
  try {
    const { paintTable } = await import("./league-card.js");
    if (
      ticket !== request ||
      panel.open ||
      (incoming && location.hash !== hash)
    )
      return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    canvas.id = "standings-png";
    canvas.setAttribute("role", "img");
    const { title, summary, ranks } = paintTable(
      canvas,
      url,
      snapshot,
      L,
      headers,
    );
    const next = results.indexOf(null);
    preview.innerHTML = `<button class="exit" aria-label="${L("Close", "关闭")}">×</button>
    <h2 id="snapshot-title">${title}</h2>
    <div id="table-controls">
    ${incoming ? `<button class="btn dark" id="adopt-table">${next < 0 ? L("Save results", "保存赛果") : L("Save & continue", "保存并续赛")}</button>` : ""}
    <button class="btn" id="send-table">${L("Share link", "分享链接")}</button>
    <button class="btn" id="download-table">${L("Save PNG", "下载图片")} ↓</button></div>
    <output id="table-copy"></output>
    <small>${L("Snapshot, not live. The link and QR contain team numbers and results. Opening a link does not change your scores.", "进度不实时同步。链接和二维码含队伍编号与赛果，仅打开不会修改本机成绩。")}</small>
    <details><summary>${L("Rankings & match results", "查看排名与逐场赛果")}</summary>
    <table class="draw-table"><thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead>
    <tbody>${ranks.map((p) => "<tr>" + [p.rank, "P" + p.id, p.w, p.d, p.l, p.pts].map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("")}</tbody></table>
    <ol>${fixtures(n, format)
      .map(
        (f, i) =>
          "<li>P" +
          f.a +
          " vs P" +
          f.b +
          " · " +
          (result(f, results[i]) || L("Pending", "未赛")) +
          "</li>",
      )
      .join("")}</ol></details>`;
    preview.querySelector(".exit").onclick = () => preview.close();
    $("table-controls").before(canvas);
    $("send-table").onclick = () => share(url, summary, $("table-copy"), true);
    $("download-table").onclick = () => {
      const a = document.createElement("a");
      a.href = canvas.toDataURL();
      a.download = "hugh-standings-" + n + "-" + format + ".png";
      a.click();
    };
    if (incoming)
      $("adopt-table").onclick = () => {
        if (
          !confirm(
            L(
              "Replace this device’s results for this team count and format with the shared table?",
              "用这份积分榜替换本机相同队数和赛制的赛果？",
            ),
          )
        )
          return;
        store.set(key(n, format), [...results]);
        history.replaceState(null, "", leaguePath(n, format));
        draw(n, format);
        save(n, format);
        preview.close();
        $("standings").scrollIntoView({ block: "start" });
      };
    if (!preview.open) preview.showModal();
    preview.scrollTop = 0;
  } catch {
    $("league-status").textContent =
      L(
        "Image unavailable. Copy the standings link: ",
        "图片生成失败，可复制积分链接：",
      ) + url;
    $("league").scrollIntoView();
  }
}
$("league-card").onclick = () =>
  showTable(tableHash(size, legs, data(size)), false);
function openTable() {
  if (preview.open) preview.close();
  if (location.hash.startsWith("#table/")) {
    if (readTable(location.hash)) $("language").hash = location.hash;
    showTable(location.hash, true);
  } else if ($("language").hash.startsWith("#table/")) $("language").hash = "";
}
window.addEventListener("hashchange", openTable);
document.querySelector('#league a[href^="#table/"]').onclick = (e) => {
  if (!e.ctrlKey && !e.metaKey && e.currentTarget.hash === location.hash)
    openTable();
};
openTable();
