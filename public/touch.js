import { square, rounds, session } from "./touch-rules.js";
const $ = (id) => document.getElementById(id);
const L = (a, b) => (document.documentElement.lang === "en" ? a : b);
const pad = $("surface"),
  cells = [...pad.children],
  markers = new Map();
let state, sync, timer;
function message(text) {
  if ($("hint").textContent !== text) $("hint").textContent = text;
}
function render() {
  const active = new Set(state.points.values());
  const target = sync && !state.waiting ? rounds[state.round] : null;
  cells.forEach((cell, i) => {
    const side = target?.indexOf(i) ?? -1;
    const visited = sync
      ? rounds.slice(0, state.round).some((pair) => pair.includes(i))
      : state.visited.has(i);
    const mark = side === 0 ? "A" : side === 1 ? "B" : visited ? "✓" : "";
    if (cell.textContent !== mark) cell.textContent = mark;
    cell.classList.toggle("left", side === 0);
    cell.classList.toggle("right", side === 1);
    cell.classList.toggle("visited", visited);
    cell.classList.toggle("held", active.has(i));
  });
  $("now").textContent = [...state.points.values()].filter(
    (i) => i !== null,
  ).length;
  $("peak").textContent = state.peak;
  $("progress").textContent = sync
    ? L("Pairs ", "完成 ") + state.round + "/" + rounds.length
    : L("Grid ", "覆盖 ") + state.visited.size + "/" + cells.length;
  const holding = sync && state.ready;
  pad.classList.toggle("holding", holding);
  if (!holding) {
    clearTimeout(timer);
    timer = null;
  } else if (!timer) {
    timer = setTimeout(() => {
      timer = null;
      if (!document.hidden && state.advance()) render();
    }, 500);
  }
  if (sync) {
    message(
      state.round === rounds.length
        ? L(
            "5/5! Try a rhythm duet below.",
            "五组全部通过！试试下方的双人合拍。",
          )
        : state.waiting
          ? L("Lift both fingers for the next pair.", "全部松开，准备下一组。")
          : holding
            ? L("Hold…", "保持…")
            : L(
                "Hold A and B together for 0.5 s with two fingers.",
                "两根手指分别按住 A 和 B，保持半秒。",
              ),
    );
  } else
    message(
      state.visited.size === cells.length
        ? L(
            "All 24 squares reached. Try Two fingers.",
            "已触达全部 24 格，试试双人同按。",
          )
        : L(
            "Add fingers one at a time or slide slowly across the grid.",
            "逐根增加手指，或缓慢划过全部格子。",
          ),
    );
}
function clear() {
  for (const dot of markers.values()) dot.remove();
  markers.clear();
  state.clear();
  render();
}
function reset() {
  sync = location.hash === "#sync";
  state = session();
  $("free").setAttribute("aria-pressed", !sync);
  $("sync").setAttribute("aria-pressed", sync);
  $("language").hash = sync
    ? "#sync"
    : location.hash === "#screen"
      ? "#screen"
      : "";
  $("copied").textContent = "";
  clear();
}
for (const mode of ["free", "sync"])
  $(mode).onclick = () => {
    history.replaceState(
      null,
      "",
      location.pathname + (mode === "sync" ? "#sync" : ""),
    );
    reset();
    $("test").scrollIntoView({ block: "nearest" });
  };
$("reset").onclick = reset;
function locate(e, first) {
  const dot = markers.get(e.pointerId);
  if (!dot) return;
  const rect = pad.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width,
    y = (e.clientY - rect.top) / rect.height;
  const index = square(x, y);
  dot.hidden = index === null;
  dot.style.left = x * 100 + "%";
  dot.style.top = y * 100 + "%";
  if (!first && state.points.get(e.pointerId) === index) return;
  if (first) state.down(e.pointerId, index);
  else state.move(e.pointerId, index);
  render();
}
pad.onpointerdown = (e) => {
  if (e.pointerType !== "touch") {
    message(
      L(
        "Use fingers on a touchscreen. Mouse and pen do not count.",
        "请用手指触摸屏幕，鼠标和触控笔不计入。",
      ),
    );
    return;
  }
  const dot = document.createElement("i");
  dot.setAttribute("aria-hidden", "true");
  const used = new Set([...markers.values()].map((d) => d.textContent));
  let n = 1;
  while (used.has(String(n))) n++;
  dot.textContent = n;
  markers.set(e.pointerId, dot);
  pad.append(dot);
  pad.setPointerCapture(e.pointerId);
  locate(e, true);
};
pad.onpointermove = (e) => locate(e, false);
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    (e) => {
      if (!markers.has(e.pointerId)) return;
      markers.get(e.pointerId).remove();
      markers.delete(e.pointerId);
      state.up(e.pointerId);
      render();
    };
pad.oncontextmenu = (e) => e.preventDefault();
$("copy").onclick = async () => {
  const url = location.origin + location.pathname + (sync ? "#sync" : "");
  try {
    await navigator.clipboard.writeText(url);
    $("copied").textContent = L("Link copied", "链接已复制");
  } catch {
    $("copied").textContent = url;
  }
};
window.addEventListener("blur", clear);
window.addEventListener("resize", clear);
document.addEventListener("visibilitychange", clear);
window.addEventListener("hashchange", reset);
reset();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});

// The scan is independent of the two-player game. No pointer trails or
// inferred lines: only mark positions actually delivered by the browser.
const scanner = $("scanner"),
  zones = $("zones"),
  tools = $("scan-tools");
const touched = new Set();
let width,
  height,
  cols,
  lines,
  entered = false;
function count() {
  $("coverage").textContent = touched.size + "/96";
}
function setup(resized = false) {
  width = zones.clientWidth;
  height = zones.clientHeight;
  cols = width > height ? 12 : 8;
  lines = 96 / cols;
  touched.clear();
  zones.classList.toggle("wide", cols === 12);
  zones.replaceChildren(
    ...Array.from({ length: 96 }, () => document.createElement("i")),
  );
  count();
  $("tip").textContent = resized
    ? L("Size changed · Start again", "尺寸变化，请重新划动")
    : L("Trace slowly · Tap gaps", "慢慢划过，点按暗格");
}
function measure() {
  if (
    scanner.open &&
    (zones.clientWidth !== width || zones.clientHeight !== height)
  )
    setup(touched.size > 0);
}
if (window.ResizeObserver) new ResizeObserver(measure).observe(zones);
else window.addEventListener("resize", measure);
function trace(e) {
  if (e.pointerType !== "touch") {
    $("tip").textContent = L("Touch with a finger", "请用手指触摸");
    return;
  }
  measure();
  const rect = zones.getBoundingClientRect();
  for (const sample of [...(e.getCoalescedEvents?.() || []), e]) {
    const pos = square(
      (sample.clientX - rect.left) / rect.width,
      (sample.clientY - rect.top) / rect.height,
      cols,
      lines,
    );
    if (pos === null || touched.has(pos)) continue;
    touched.add(pos);
    zones.children[pos].textContent = "✓";
    count();
    $("tip").textContent =
      touched.size === 96
        ? L("All reached · Tap Done", "已全部触达，点结束")
        : L("Move bar to reach edges", "移栏可测边缘");
  }
}
zones.onpointerdown = zones.onpointermove = trace;
zones.oncontextmenu = (e) => e.preventDefault();
$("swap").onclick = () => tools.classList.toggle("top");
$("wipe").onclick = () => setup();
$("finish").onclick = () => scanner.close();
$("scan").disabled = false;
$("scan").onclick = async () => {
  clear();
  $("review").hidden = true;
  tools.classList.remove("top");
  // The most recently opened top-layer element paints last. Request fullscreen
  // first, otherwise the document can cover the dialog despite hit tests passing.
  $("scan").disabled = true;
  try {
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      await document.documentElement.requestFullscreen();
      entered = true;
    }
  } catch {
    entered = false;
  }
  $("scan").disabled = false;
  scanner.showModal();
  setup();
};
scanner.onclose = () => {
  if (entered && document.fullscreenElement === document.documentElement)
    document.exitFullscreen().catch(() => {});
  entered = false;
  $("review").hidden = false;
  $("total").textContent =
    L("Reached ", "已触达 ") +
    touched.size +
    "/96 · " +
    L("Retest: ", "待复测：") +
    (96 - touched.size);
  $("map").classList.toggle("wide", cols === 12);
  $("map").replaceChildren(
    ...Array.from(zones.children, (el) => el.cloneNode(true)),
  );
};
$("next-pair").onclick = () => $("sync").click();
$("copy-scan").onclick = async () => {
  const url = location.origin + location.pathname + "#screen";
  try {
    await navigator.clipboard.writeText(url);
    $("scan-link").textContent = L("Link copied", "已复制链接");
  } catch {
    $("scan-link").textContent = url;
  }
};
