import { share } from "./arena.js";
const $ = (s) => document.querySelector(s);
const zh = document.documentElement.lang.startsWith("zh");
const L = (en, cn) => (zh ? cn : en);
const buttons = [...document.querySelectorAll("#answers button")];
const image = $("#quiz img");
// The caption carries all clues even when playing offline without the image.
image.onerror = () => {
  image.hidden = true;
};
if (image.complete && !image.naturalWidth) image.hidden = true;
const language = $("#language");
function sync() {
  if (location.hash === "#quiz") language.hash = "#quiz";
  else if (language.hash === "#quiz") language.hash = "";
}
sync();
window.addEventListener("hashchange", sync);
for (const button of buttons) {
  button.disabled = false;
  button.onclick = () => {
    for (const b of buttons)
      b.setAttribute("aria-pressed", String(b === button));
    const right = button.dataset.correct === "true";
    $("#quiz-feedback").textContent = right
      ? L("Correct!", "答对了！")
      : L("Not quite. Try again.", "还差一点，再试试。");
    $("#why").open = true;
  };
}
$("#quiz-play").disabled = $("#quiz-send").disabled = false;
$("#quiz-play").onclick = () => $('[data-mode="solo"]').click();
$("#quiz-send").onclick = () =>
  share(
    location.origin + location.pathname + "#quiz",
    $("#quiz figcaption").textContent +
      L(" ", "") +
      $("#quiz-title").textContent +
      " · Hugh Games",
    $("#quiz-link"),
    true,
  );

// Only the public puzzle goes on the card. Never copy selections or feedback.
const card = $("#quiz-card");
function ready() {
  card.hidden = !image.naturalWidth;
}
image.addEventListener("load", ready);
ready();
card.onclick = async () => {
  try {
    const { drawCode } = await import("./qr-code.js");
    const code = document.createElement("canvas");
    code.width = code.height = 336;
    const link = location.origin + location.pathname + "#quiz";
    drawCode(code, link);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext("2d");
    const ink = "#211e2c",
      sun = "#ffda58",
      paper = "#fffaf1";
    function box(x, y, w, h, color) {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, 26);
      c.fill();
    }
    function line(text, x, y, size, max, color = ink) {
      c.font = "800 " + size + "px sans-serif";
      c.fillStyle = color;
      c.fillText(text, x, y, max);
    }
    c.fillStyle = paper;
    c.fillRect(0, 0, 1080, 1350);
    line("Hugh Games", 54, 91, 61, 495);
    line($("h1").textContent, 593, 86, 46, 432);
    box(48, 141, 984, 522, ink);
    c.save();
    box(54, 147, 972, 510, ink);
    c.clip();
    c.drawImage(image, 54, 147, 972, 510);
    c.restore();
    const q = $("#quiz-title").textContent;
    const words = zh ? Array.from(q) : q.split(" ");
    const lines = [""];
    c.font = "800 56px sans-serif";
    for (const w of words) {
      const current = lines.at(-1);
      const candidate = current + (current && !zh ? " " : "") + w;
      if (c.measureText(candidate).width > 970) lines.push(w);
      else lines[lines.length - 1] = candidate;
    }
    const spacing = Math.min(68, 200 / lines.length);
    lines.forEach((s, i) =>
      line(s, 54, 704 + spacing * (i + 0.6), spacing * 0.81, 970),
    );
    buttons.forEach((button, i) => {
      const y = 940 + 123 * i;
      box(54, y, 556, 102, sun);
      line((i ? "B   " : "A   ") + button.textContent, 84, y + 66, 43, 498);
    });
    line(L("Scan to answer →", "扫码答题 →"), 54, 1244, 45, 520);
    line(location.host, 54, 1300, 34, 554);
    c.drawImage(code, 690, 945);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "hugh-quiz-" + document.body.dataset.game + ".png";
    a.click();
  } catch {
    $("#quiz-link").textContent =
      L("Card unavailable. Share this link: ", "无法生成图片，请分享链接：") +
      location.origin +
      location.pathname +
      "#quiz";
  }
};
