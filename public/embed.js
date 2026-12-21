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
const duration = $("#embed-duration");
if (duration) {
  const template = kit.querySelector("template").content.firstElementChild;
  const path = template.getAttribute("src");
  const field = kit.querySelector("textarea");
  const original = field.defaultValue;
  duration.onchange = () => {
    const selected = duration.value;
    if (!["1", "5", "10", "30", "60"].includes(selected)) return;
    const src = path + (selected === "5" ? "" : "/" + selected);
    field.value = original.replace(path, src);
    template.setAttribute("src", src);
    $("#embed-status").textContent = "";
    kit.querySelector("iframe")?.remove();
    preview();
  };
  duration.onchange();
}
