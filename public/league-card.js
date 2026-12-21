import { drawCode } from "./qr-code.js";
import { fixtures, standings } from "./round-robin.js";

// Render the exact immutable snapshot encoded in the link, never the local draft.
export function paintTable(canvas, link, { n, legs, results }, L, headers) {
  const ranks = standings(n, results, legs);
  const pending = results.indexOf(null);
  const done = results.filter((v) => v !== null).length;
  const format =
    legs === 2
      ? L("Double round robin", "双循环赛")
      : L("Round robin", "单循环赛");
  const title = format + L(" standings", "积分榜");
  const progress =
    n +
    L(" teams", " 队") +
    "  ·  " +
    done +
    "/" +
    results.length +
    L(" matches", " 场");
  const next = fixtures(n, legs)[pending];
  const label = next
    ? L("Next unplayed", "下场未赛") + " · #" + (pending + 1)
    : L("First place", "第一名");
  const detail = next
    ? "P" + next.a + " vs P" + next.b
    : ranks
        .filter((p) => p.rank === 1)
        .map((p) => "P" + p.id)
        .join(" / ");
  const ink = "#211e2c",
    sun = "#ffda58",
    mint = "#a1e0c3",
    paper = "#fffaf1";
  const c = canvas.getContext("2d");
  function rect(color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function text(value, x, y, size, width, color = ink, center = false) {
    c.font = "bold " + size + "px system-ui,sans-serif";
    c.fillStyle = color;
    c.textAlign = center ? "center" : "left";
    c.fillText(value, x, y, width);
  }
  rect(paper, 0, 0, 1080, 1350);
  rect(ink, 0, 0, 1080, 215);
  text("Hugh Games", 50, 66, 42, 380, sun);
  text(progress, 490, 66, 37, 540, paper);
  text(title, 50, 163, 70, 980, paper);
  const drawRow = (row, y, heading, leading) => {
    rect(
      heading ? sun : leading ? mint : "#eae4ff",
      48,
      y,
      984,
      heading ? 68 : 75,
    );
    row.forEach((value, i) =>
      text(
        value,
        130 + 164 * i,
        y + (heading ? 47 : 53),
        heading ? 35 : 43,
        146,
        ink,
        true,
      ),
    );
  };
  drawRow(headers, 246, true);
  ranks.forEach(({ id, rank, w, d, l, pts }, i) =>
    drawRow([rank, "P" + id, w, d, l, pts], 326 + i * 81, false, rank === 1),
  );
  const y = 326 + ranks.length * 81;
  if (y < 870) {
    text(
      L(
        "Win 3   /   Draw 1   /   Loss 0",
        "胜 3 分   /   平 1 分   /   负 0 分",
      ),
      53,
      y + 68,
      39,
      975,
    );
    text(
      L("Equal points share a rank.", "同分并列，未赛不计分。"),
      53,
      y + 128,
      33,
      970,
    );
  }
  rect(ink, 0, 987, 1080, 363);
  text(label, 50, 1065, 39, 610, sun);
  text(detail, 50, 1140, 54, 610, paper);
  text(
    L("Scan to view or continue", "扫码查看或续赛") + " →",
    50,
    1240,
    41,
    620,
    paper,
  );
  text("game.chcbz.net", 50, 1301, 34, 610, mint);
  const qr = document.createElement("canvas");
  qr.width = qr.height = 336;
  drawCode(qr, link);
  c.drawImage(qr, 700, 1000);
  const summary = title + " · " + progress + " · " + label + " · " + detail;
  canvas.setAttribute("aria-label", summary);
  return { title, summary, ranks };
}
