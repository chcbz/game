import { sheet } from "./sheet.js";
import { newMatch } from "./engine.js";
import { drawCode } from "./qr-code.js";

// Reconstruct the draw from its public seed. First-round byes enter the next
// queue before the opening winners, exactly as in award(). Negative slots
// refer to earlier match numbers whose winners are not yet known.
export function plan(match) {
  const { queue, waiting } = newMatch("cup", match.score.length, match.seed);
  const rows = [];
  let slots = queue,
    next = waiting.slice();
  while (slots.length > 1) {
    const stage = slots.length + next.length * 2;
    for (let i = 0; i < slots.length; i += 2) {
      const number = rows.length + 1;
      const winner = match.advancers?.[number - 1];
      rows.push({ number, stage, a: slots[i], b: slots[i + 1], winner });
      next.push(winner ?? -number);
    }
    slots = next;
    next = [];
  }
  return { rows, byes: waiting };
}

export function renderBracket(host, match, link, L, expanded, share) {
  const { rows, byes } = plan(match);
  const label = L("Single elimination", "单败淘汰赛");
  const stage = (n) =>
    n === 2
      ? L("Final", "决赛")
      : n === 4
        ? L("Semifinal", "半决赛")
        : L("Quarterfinal", "四分之一决赛");
  const slot = (n) =>
    n < 0 ? L("Winner ", "胜者 ") + "#" + -n : L("P", "玩家 ") + (n + 1);
  const pair = (r) => slot(r.a) + " vs " + slot(r.b);
  const bye =
    L("First-round byes: ", "首轮轮空：") +
    (byes.map(slot).join(", ") || L("None", "无"));
  const summary =
    match.score.length +
    L(" players · ", " 人 · ") +
    rows.length +
    L(" matches", " 场");
  const current = rows.find((r) => r.winner == null);
  const heading =
    match.champ != null
      ? L("Champion: ", "冠军：") + slot(match.champ)
      : expanded
        ? summary
        : stage(current.stage) + " · #" + current.number;
  host.innerHTML = `<details class="bracket" ${expanded ? "open" : ""}>
    <summary>${L("Bracket", "对阵表")} · ${heading}</summary>
    <small>${bye}</small>
    <ol>${rows
      .map(
        (
          r,
        ) => `<li ${!expanded && r === current ? 'aria-current="step"' : ""}><span>#${r.number} · ${stage(r.stage)}</span>
         <b>${pair(r)}${r.winner != null ? " → " + slot(r.winner) : ""}</b></li>`,
      )
      .join("")}</ol>
    <button class="btn" id="cup-svg">${L("Print layout · SVG", "下载横版打印图 SVG")}</button>
    <button class="btn" id="cup-png">${L("Save bracket PNG", "下载对阵图")}</button>
    ${expanded ? `<button class="btn" id="cup-share">${L("Share this draw", "分享签表")}</button><output id="cup-link"></output>` : ""}
    <small>${L("Scan the image to restart this draw, not to sync results.", "扫码可从头玩同一签表，不同步战绩。")}</small></details>`;
  if (expanded)
    host.querySelector("#cup-share").onclick = () =>
      share(
        link,
        "Hugh Games · " + label + " · " + summary,
        host.querySelector("#cup-link"),
        true,
      );
  host.querySelector("#cup-svg").onclick = () => {
    const xml = sheet({ rows, byes }, match.score.length, link, L(false, true));
    const url = URL.createObjectURL(
      new Blob([xml], { type: "image/svg+xml;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "hugh-bracket-" + match.score.length + ".svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  host.querySelector("#cup-png").onclick = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext("2d");
    const ink = "#211e2c",
      sun = "#ffda58";
    const rect = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const text = (value, x, y, size, max = 960, color = ink) => {
      c.font = "bold " + size + "px sans-serif";
      c.fillStyle = color;
      c.fillText(value, x, y, max);
    };
    rect("#fffaf1", 0, 0, 1080, 1350);
    rect(ink, 0, 0, 1080, 188);
    text("Hugh Games  /  " + label, 54, 72, 45, 968, sun);
    text(summary, 54, 149, 52, 968, "white");
    text(bye, 54, 254, 36);
    rows.forEach((r, i) => {
      const y = 290 + i * 94;
      rect(
        !expanded && r === current ? sun : i % 2 ? "#fff" : "#a1e0c3",
        46,
        y,
        988,
        84,
      );
      text("#" + r.number + "  " + stage(r.stage), 64, y + 55, 30, 262);
      text(pair(r), 352, y + 55, 34, 450);
      text(
        r.winner != null ? "→ " + slot(r.winner) : "→ _____",
        824,
        y + 55,
        32,
        190,
      );
    });
    const code = document.createElement("canvas");
    code.width = code.height = 336;
    drawCode(code, link);
    c.drawImage(code, 702, 975);
    text(
      match.champ != null
        ? heading
        : L("Champion: __________", "冠军：__________"),
      54,
      1065,
      42,
      620,
    );
    text(
      L("Scan to play this draw →", "扫码挑战同一签表 →"),
      54,
      1180,
      38,
      620,
    );
    text("game.chcbz.net", 54, 1270, 35, 620);
    const a = document.createElement("a");
    a.download = "hugh-bracket-" + match.score.length + ".png";
    a.href = canvas.toDataURL();
    a.click();
  };
}
