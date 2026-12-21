import { presetBadge, copyCode } from "./badges.js";
import { shortcode, frameCode, widgetConfig, widgets } from "./widget-code.js";
const $ = (id) => document.getElementById(id);
const lang = document.documentElement.lang.slice(0, 2);
const L = (en, cn) => (lang === "zh" ? cn : en);
const buttons = document.querySelectorAll("[data-widget]");
let kind;
function showBadge() {
  const data = presetBadge(
    kind,
    $("locale").value,
    kind === "cps" ? Number($("duration").value) : 5,
    Number($("difficulty").value),
  );
  const preview = $("md-preview");
  const image = preview.querySelector("img");
  preview.href = data.href;
  image.src = data.src;
  image.width = $("locale").value === "zh" ? 148 : 186;
  image.alt = data.title;
  preview.querySelector("span").textContent = data.label;
  $("md-code").value = data.markdown;
  $("md-status").textContent = "";
}
$("md-jump").onclick = () => $("difficulty").focus();
$("md-copy").onclick = () => copyCode($("md-code"), $("md-status"), L);
$("difficulty").onchange = () => render(true);
function render(update) {
  showBadge();
  const locale = $("locale").value,
    width = Number($("width").value);
  const seconds = kind === "cps" ? Number($("duration").value) : 5;
  const hash =
    "#" +
    [kind, locale, ...(kind === "cps" ? [seconds] : []), width].join("/") +
    ($("difficulty").value === "1" ? "" : "/badge/" + $("difficulty").value);
  const code = frameCode(kind, locale, seconds, width);
  if (update) history.replaceState(null, "", hash);
  $("language").hash = hash;
  $("time-option").hidden = kind !== "cps";
  for (const b of buttons)
    b.setAttribute("aria-pressed", b.dataset.widget === kind);
  $("wp-code").value = shortcode(kind, locale, seconds, width);
  $("wp-status").textContent = "";
  $("snippet").value = code.html;
  $("status").textContent = "";
  $("link-status").textContent = "";
  const stage = $("stage");
  stage.classList.toggle("narrow", width === 320);
  if (!navigator.onLine) {
    stage.textContent = L(
      "Connect to preview. You can still copy the code.",
      "联网后可试玩，当前仍能复制代码。",
    );
    return;
  }
  if (stage.querySelector("iframe")?.getAttribute("src") === code.path) return;
  const frame = document.createElement("iframe");
  frame.title = code.title;
  frame.setAttribute("sandbox", code.sandbox);
  frame.referrerPolicy = "no-referrer";
  frame.src = code.path;
  stage.replaceChildren(frame);
}
function restore() {
  const c = widgetConfig(location.hash) ?? {
    kind: "ten",
    lang,
    seconds: 5,
    width: 520,
  };
  kind = c.kind;
  $("locale").value = c.lang;
  $("duration").value = c.seconds;
  $("width").value = c.width;
  $("difficulty").value = c.level ?? 1;
  render(false);
}
for (const b of buttons)
  b.onclick = () => {
    kind = b.dataset.widget;
    render(true);
  };
for (const id of ["locale", "width", "duration"])
  $(id).onchange = () => render(true);
window.addEventListener("hashchange", restore);
window.addEventListener("online", () => render(false));
window.addEventListener("offline", () => render(false));
restore();
$("wp-jump").onclick = () => $("wp-code").focus();
$("copy").onclick = () => copyCode($("snippet"), $("status"), L);
$("wp-copy").onclick = () => copyCode($("wp-code"), $("wp-status"), L);
$("example").onclick = () => {
  const locale = $("locale").value;
  const code = frameCode(
    kind,
    locale,
    kind === "cps" ? Number($("duration").value) : 5,
    Number($("width").value),
  );
  const html = `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${code.title}</title><body><h1>${code.title}</h1>
<p>${locale === "zh" ? "请通过 HTTP 或 HTTPS 网站预览，直接打开本地文件可能无法加载游戏。" : "Serve this page over HTTP or HTTPS. Opening it as a local file may block the game."}</p>\n${code.html}\n<p><a rel="noreferrer" href="https://game.chcbz.net/${locale === "zh" ? "zh/" : ""}${widgets[kind][2]}/">${locale === "zh" ? "打开完整游戏" : "Open full game"} ↗</a></p></body></html>`;
  const a = document.createElement("a");
  a.download = "hugh-" + kind + "-" + locale + ".html";
  a.href = URL.createObjectURL(
    new Blob([html], { type: "text/html;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};

$("copy-link").onclick = async () => {
  const url = location.origin + location.pathname + $("language").hash;
  try {
    await navigator.clipboard.writeText(url);
    $("link-status").textContent = L("Setup link copied", "配置链接已复制");
  } catch {
    $("link-status").textContent = url;
  }
};
