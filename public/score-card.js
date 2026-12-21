import { badge, copyCode } from "./badges.js";
import { drawCode } from "./qr-code.js";

// The same target as the text invitation; no local records or trial history.
export function offerCard(anchor, link, L, result) {
  if (!anchor.isConnected) return;
  const code = document.createElement("canvas");
  code.width = code.height = 336;
  const scan = L("Scan to challenge", "扫码挑战");
  code.setAttribute("aria-label", scan);
  code.id = "challenge-code";
  drawCode(code, link);
  const download = document.createElement("button");
  download.id = "solo-card";
  download.className = "btn";
  download.textContent = L("Download score card", "下载成绩卡");
  // Do not let the final rapid taps of a test start a download.
  download.disabled = true;
  setTimeout(() => {
    download.disabled = false;
  }, 500);
  anchor.parentElement.after(download, code, scan);
  download.onclick = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext("2d");
    const ink = "#211e2c",
      sun = "#ffda58";
    const rect = (fill, x, y, w, h, r = 0) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    };
    function line(text, x, y, size, color = ink, max = 920) {
      c.fillStyle = color;
      c.font = "900 " + size + "px sans-serif";
      c.fillText(text, x, y, max);
    }
    rect(sun, 0, 0, 1080, 1350);
    line("Hugh Games", 72, 125, 66);
    // Finish-line flag
    for (let i = 0; i < 12; i++)
      if ((i + Math.floor(i / 4)) % 2 === 0)
        rect(ink, 894 + (i % 4) * 28, 55 + Math.floor(i / 4) * 28, 28, 28);
    rect(ink, 60, 194, 960, 610, 46);
    line(result.title, 114, 316, 64, sun);
    line(result.score, 104, 562, 174, "white", 865);
    line(result.detail, 114, 712, 54, "white", 850);
    line(result.prompt, 76, 968, 58, ink, 530);
    line(scan + " →", 76, 1085, 48, ink, 510);
    c.drawImage(code, 668, 866);
    line(new URL(link).host, 76, 1256, 42);
    const a = document.createElement("a");
    a.download = "hugh-" + result.file + ".png";
    a.href = canvas.toDataURL();
    a.click();
  };
  if (result.file === "battle" || location.protocol === "file:") return;
  const details = document.createElement("details");
  details.id = "score-markdown";
  const summary = document.createElement("summary");
  summary.textContent = "GitHub README · Markdown";
  const note = document.createElement("p");
  note.textContent = L(
    "Publishing this code shows this score and challenge link. Nothing is posted automatically.",
    "发布这段代码会展示本轮成绩和挑战链接。不会自动发布。",
  );
  const field = document.createElement("textarea");
  field.id = "score-code";
  field.readOnly = true;
  field.rows = 4;
  field.setAttribute("aria-label", "Markdown");
  field.value = badge(
    result.file,
    document.documentElement.lang.slice(0, 2),
    new URL(link).hash,
    result.score + " · " + result.detail,
  ).markdown;
  const button = document.createElement("button");
  button.id = "score-copy";
  button.className = "btn";
  button.textContent = L("Copy Markdown", "复制 Markdown");
  const status = document.createElement("output");
  button.onclick = () => copyCode(field, status, L);
  details.append(summary, note, field, button, status);
  code.parentElement.append(details);
}
