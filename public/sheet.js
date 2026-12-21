import qr from "./qr.js";

const esc = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

// Both the fixed PDF templates and a player's in-progress SVG use the engine's
// actual advancement order. An open slot refers to the match feeding it.
export function sheet({ rows, byes }, n, link, zh) {
  const L = (en, cn) => (zh ? cn : en);
  const ink = "#211e2c",
    amber = "#ffda58",
    mint = "#a1e0c3";
  const title = L(
    n + "-player single elimination bracket",
    n + " 人单败淘汰赛对阵表",
  );
  const label = (p) => "P" + (p + 1);
  const text = (x, y, t, size = 16, weight = 500) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}">${esc(String(t))}</text>`;
  const rule = (path, color = ink) =>
    `<path d="${path}" stroke="${color}" stroke-width="2" fill="none"/>`;
  const rect = (x, y, w, h, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;
  const chart = [];
  const winner = rows.at(-1).winner;
  const x0 = n > 4 ? 48 : 86,
    step = n > 4 ? 260 : 358,
    width = n > 4 ? 210 : 280;
  const cols = n > 4 ? 3 : 2;
  const lastX = x0 + step * (cols - 1);
  const games = new Map();
  // Later rounds substitute actual winners, so reconstruct edges by stage and
  // queue order rather than looking only for negative slots.
  for (const stage of [8, 4, 2]) {
    const current = rows.filter((r) => r.stage === stage);
    const prev = rows.filter((r) => r.stage === stage * 2);
    current.forEach((r, i) => {
      const offset = current.length * 2 - prev.length;
      const source = (j) => prev[2 * i + j - offset];
      games.set(r.number, [source(0), source(1)]);
    });
  }
  function draw(r, x, y) {
    const sources = games.get(r.number);
    const stage =
      r.stage === 2
        ? L("Final", "决赛")
        : r.stage === 4
          ? L("Semifinal", "半决赛")
          : L("Quarterfinal", "四分之一决赛");
    chart.push(
      text(x, y - 53, "#" + r.number + "  " + stage, 16, 750),
      rect(x, y - 43, width, 86, "white"),
    );
    chart.push(rule(`M${x} ${y}h${width}`, "#9c9aa1"));
    [r.a, r.b].forEach((p, i) => {
      const source = sources[i],
        mid = y + (i ? 21 : -21);
      if (source) {
        const cy = y + (i ? 1 : -1) * (r.stage === 2 ? 130 : 65);
        const start = x - step + width;
        chart.push(rule(`M${start} ${cy}H${x - 25}V${mid}H${x}`));
        draw(source, x - step, cy);
      }
      const slot = p < 0 ? "#" + -p : label(p);
      if (p >= 0 && r.winner === p)
        chart.push(rect(x + 6, mid - 15, 42, 30, mint));
      chart.push(text(x + 13, mid + 6, slot, 17, 750));
      chart.push(rule(`M${x + 55} ${mid + 11}H${x + width - 13}`, "#b0aeb3"));
    });
  }
  draw(rows.at(-1), lastX, 383);
  const goal = lastX + width + 52;
  chart.push(
    rule(`M${lastX + width} 383H${goal}`),
    rect(goal, 340, 1070 - goal, 86, amber),
    text(goal + 12, 369, L("Champion", "冠军"), 18, 750),
  );
  if (winner != null) chart.push(text(goal + 12, 405, label(winner), 22, 800));
  chart.push(rule(`M${goal + 57} 407H1055`));
  const matrix = qr(0, "M");
  matrix.addData(link);
  matrix.make();
  const size = matrix.getModuleCount();
  let blocks = "";
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (matrix.isDark(y, x)) blocks += `M${x} ${y}h1v1h-1Z`;
  const site = esc(link);
  const bye = byes.length ? byes.map(label).join(", ") : L("none", "无");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="790" viewBox="0 0 1120 790" font-family="DejaVu Sans, Noto Sans SC, sans-serif" fill="${ink}">
 <title>${title} | Hugh Games</title>
 <rect width="1120" height="790" fill="white"/>
 ${text(48, 64, title, 35, 800)}
 ${rect(868, 29, 202, 47, amber)}${text(893, 60, "Hugh Games", 23, 800)}
 ${text(49, 102, L(n - 1 + " matches   /   First-round byes: ", n - 1 + " 场   /   首轮轮空：") + bye, 19, 700)}
 ${rule("M48 113H1070")}
 ${chart.join("")}
 ${rule("M48 635H900")}
 ${text(48, 666, L("Write names beside P numbers. Move each winner to the line marked # with that match number.", "在 P 编号旁填写姓名或队名。每场胜者填入下一轮标有本场 # 场次号的位置。"), 16)}
 ${text(48, 696, L("A tie repeats the same match. Scan or click to play this draw from the start on one screen.", "平局由原双方加赛。扫码或点击链接可在同一屏幕上从头玩这份签表，不同步纸上结果。"), 16)}
 <a href="${site}"><g fill="#294879" text-decoration="underline">${text(48, 741, link, 19, 700)}</g>
 <svg x="922" y="613" width="148" height="148" viewBox="-4 -4 ${size + 8} ${size + 8}"><path fill="#000" d="${blocks}"/></svg></a>
 </svg>`;
}
