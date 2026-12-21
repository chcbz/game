// Loaded only on pages that offer a publisher preview.
const $ = (s) => document.querySelector(s);
const L = (en, cn) => (document.documentElement.lang === "zh-CN" ? cn : en);
const kit = $("#embed");
function preview() {
  if (!kit.open || kit.querySelector("iframe") || !navigator.onLine) return;
  const frame = kit
    .querySelector("template")
    .content.firstElementChild.cloneNode(true);
  kit.append(frame);
}
kit.ontoggle = preview;
window.addEventListener("online", preview);
const openKit = () => {
  if (location.hash === "#embed") kit.open = true;
};
openKit();
window.addEventListener("hashchange", openKit);
$("#copy-embed").onclick = async () => {
  const code = kit.querySelector("textarea");
  try {
    await navigator.clipboard.writeText(code.value);
    $("#embed-status").textContent = L("Copied", "已复制");
  } catch {
    code.focus();
    code.select();
    $("#embed-status").textContent = L(
      "Selected · copy manually",
      "已选中，请手动复制",
    );
  }
};
