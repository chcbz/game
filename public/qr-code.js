import qr from "./qr.js";

export function drawCode(code, link) {
  const matrix = qr(0, "M");
  matrix.addData(link);
  matrix.make();
  const n = matrix.getModuleCount();
  const unit = Math.floor(code.width / (n + 8));
  const margin = Math.floor((code.width - n * unit) / 2);
  const ctx = code.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, code.width, code.height);
  ctx.fillStyle = "#211e2c";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (matrix.isDark(y, x))
        ctx.fillRect(margin + x * unit, margin + y * unit, unit, unit);
}
