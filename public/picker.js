import { games } from "./catalog.js";
import { readDraw, drawState, maskOf, selection, wheelSVG } from "./wheel.js";
const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang.startsWith("zh"),
  L = (a, b) => (zh ? b : a);
const checks = [...document.querySelectorAll("#pool input")];
const game = (id) => games.find((g) => g[0] === id);
const name = (id) => game(id)[zh ? 3 : 2];
const disc = $("disc");
const choose = () => checks.filter((b) => b.checked).map((b) => b.value);
const presets = {
  all: checks.map((b) => b.value),
  clear: [],
  reflex: ["flash", "reverse", "guard", "odd", "match"],
  timing: ["clock", "beat", "stop", "bank"],
};
let current = null,
  animation;
function setList(ids) {
  for (const b of checks) b.checked = ids.includes(b.value);
}
function clearOutput() {
  $("draw-code").hidden = true;
  $("message").textContent = "";
}
function paint(ids, angle) {
  disc.innerHTML = wheelSVG(ids, zh);
  disc.style.transform = "rotate(" + angle + "deg)";
}
function show(draw) {
  current = draw;
  const list = choose();
  const hash =
    draw?.hash ??
    (list.length === checks.length ? "" : "#pool/" + maskOf(list));
  history.replaceState(null, "", location.pathname + location.search + hash);
  $("language").hash = hash;
  $("pool").disabled = false;
  $("size").textContent = list.length;
  $("launch").hidden = $("send-draw").hidden = !draw;
  clearOutput();
  $("drawn").textContent = draw ? draw.picked.map(name).join(" → ") : "";
  $("spin").disabled = list.length < 2 || draw?.step === list.length;
  $("reset").disabled = !draw;
  $("spin").textContent = !draw
    ? L("Spin the wheel", "转动转盘")
    : draw.step === list.length
      ? L("All picked", "本轮已抽完")
      : L("Spin again", "再转一次");
  if (!draw) {
    paint(list, 0);
    $("pick-title").textContent = L("What should we play?", "这局玩什么？");
    $("pick-rule").textContent =
      list.length < 2
        ? L("Choose at least two games.", "请至少选择两款游戏。")
        : L(
            list.length + " games · No repeats",
            list.length + " 款游戏 · 不重复",
          );
    return;
  }
  paint(draw.sectors, draw.angle);
  $("pick-title").textContent =
    draw.step + " / " + list.length + " · " + name(draw.winner);
  $("pick-rule").textContent = game(draw.winner)[zh ? 5 : 4];
  for (const mode of ["duel", "solo"])
    $(mode).href =
      L("/", "/zh/") +
      "play/" +
      draw.winner +
      "/#v1/" +
      mode +
      "/2/" +
      draw.seed;
}
function restore() {
  animation?.cancel();
  animation = null;
  const draw = readDraw(location.hash);
  const pool = /^#pool\/(0|[1-9]\d{0,3})$/.exec(location.hash);
  setList(
    draw
      ? selection(draw.mask)
      : pool && +pool[1] < 4096
        ? selection(+pool[1])
        : presets.all,
  );
  show(draw);
}
$("spin").onclick = async () => {
  const mask = maskOf(choose());
  const draw = drawState(
    mask,
    current?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0],
    (current?.step || 0) + 1,
  );
  if (!draw || animation) return;
  $("custom").open = false;
  $("spin").disabled = $("reset").disabled = $("pool").disabled = true;
  $("launch").hidden = $("send-draw").hidden = true;
  clearOutput();
  $("pick-title").textContent = L("Picking…", "抽取中…");
  $("pick-rule").textContent = "";
  paint(draw.sectors, 0);
  if (disc.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const spin = disc.animate(
      [
        { transform: "rotate(0deg)" },
        { transform: "rotate(" + (1440 + draw.angle) + "deg)" },
      ],
      { duration: 1700, easing: "cubic-bezier(.15,.62,.2,1)" },
    );
    animation = spin;
    try {
      await spin.finished;
    } catch {
      return;
    }
    if (animation !== spin) return;
    animation = null;
  }
  show(draw);
  $("launch").scrollIntoView({ block: "nearest" });
};
$("pool").onchange = () => show(null);
for (const b of document.querySelectorAll("[data-set]"))
  b.onclick = () => {
    setList(presets[b.dataset.set]);
    show(null);
  };
$("reset").onclick = () => show(null);
$("send-draw").onclick = async () => {
  const draw = current;
  const url = location.origin + location.pathname + draw.hash;
  const text =
    name(draw.winner) +
    L(" · Play my draw", " · 来玩我抽到的游戏") +
    " · Hugh Games";
  $("message").textContent = url;
  import("./qr-code.js")
    .then(({ drawCode }) => {
      if (current !== draw) return;
      drawCode($("draw-code"), url);
      $("draw-code").hidden = false;
      $("draw-code").scrollIntoView({ block: "nearest" });
    })
    .catch(() => {});
  try {
    if (navigator.share)
      await navigator.share({ title: "Hugh Games", text, url });
    else {
      await navigator.clipboard.writeText(url);
      if (current === draw)
        $("message").textContent = L("Link copied", "链接已复制");
    }
  } catch {} // The URL stays selectable if native sharing is cancelled or unavailable.
};
window.addEventListener("hashchange", restore);
restore();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
