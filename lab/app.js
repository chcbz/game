import { installTest } from "../public/reaction.js";
const zh =
  location.hash === "#zh" ||
  (location.hash !== "#en" && navigator.language.startsWith("zh"));
const L = (en, cn) => (zh ? cn : en);
const $ = (s) => document.querySelector(s);
document.documentElement.lang = L("en", "zh-CN");
document.body.replaceChildren($(L("#en", "#zh")).content.cloneNode(true));
document.title = $("h1").textContent + " · Hugh Games";
window.addEventListener("hashchange", () => location.reload());
const panel = $("#panel");
panel.onclose = () => {
  if (!panel.open) panel.replaceChildren();
};
function box(html) {
  panel.innerHTML = `<button class="exit" aria-label="${L("Close", "关闭")}">×</button><section class="room">${html}</section>`;
  $(".exit").onclick = () => panel.close();
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
async function share(url, text, field) {
  try {
    if (navigator.share)
      await navigator.share({ title: "Hugh Games", text, url });
    else {
      await navigator.clipboard.writeText(text + "\n" + url);
      field.textContent = L("Copied", "已复制");
    }
  } catch (e) {
    if (e.name !== "AbortError") field.textContent = text + " " + url;
  }
}
const btn = (id, label, c = "dark") =>
  `<button class="btn ${c}" id="${id}">${label}</button>`;
const noop = () => {};
installTest({
  $,
  box,
  btn,
  L,
  count: noop,
  save: noop,
  share,
  data: {},
  standalone: true,
  publicPage: $("#online").href.split("#")[0],
});
