import { pictures, boards } from "./picture-rules.js";
import { drawCode } from "./qr-code.js";

export function makeCard(seed, zh, link) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d");
  const ink = "#211e2c";
  const box = (x, y, w, h, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const text = (str, x, y, font, w) => {
    c.fillStyle = ink;
    c.font = "900 " + font + "px system-ui,sans-serif";
    c.fillText(str, x, y, w);
  };
  box(0, 0, 1080, 1350, 0, "#b9a6ff");
  box(16, 16, 1048, 1318, 40, "#fffaf1");
  box(34, 34, 1012, 1282, 32, "#b9a6ff");
  text("Hugh Games", 80, 109, 48, 455);
  text((zh ? "站内搜 #" : "Search #") + seed, 520, 104, 40, 480);
  text(
    zh ? "给你 5 秒，记住位置！" : "5 seconds. Remember all 9!",
    76,
    210,
    78,
    925,
  );
  boards(seed)[0].cells.forEach((id, i) => {
    const x = 154 + 260 * (i % 3),
      y = 251 + 260 * Math.floor(i / 3);
    box(x, y, 248, 250, 38, ink);
    box(x + 6, y + 6, 236, 230, 33, "#fffaf1");
    paintPicture(c, id, x + 26, y + 22, 2.45);
  });
  box(70, 1060, 935, 226, 22, "#ffda58");
  text(zh ? "扫码答题 →" : "Scan to play →", 105, 1157, 68, 580);
  text("game.chcbz.net", 108, 1238, 48, 555);
  const qr = document.createElement("canvas");
  qr.width = qr.height = 258;
  drawCode(qr, link);
  c.drawImage(qr, 728, 1039);
  return canvas;
}

export function paintPicture(c, id, x, y, scale) {
  const ink = "#211e2c";
  const [, , color, shape, detail] = pictures[id];
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = 4.5;
  c.fillStyle = color;
  c.strokeStyle = ink;
  c.fill(new Path2D(shape));
  c.stroke(new Path2D(shape));
  c.stroke(new Path2D(detail));
  c.restore();
}
