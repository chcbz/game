import { boards, boardArt, pictures, iconArt } from "./picture-rules.js";
import qr from "./qr.js";

// The downloaded PDF and the in-browser generator use identical boards and prompts.
export function memorySheets(seed, zh) {
  const L = (en, cn) => (zh ? cn : en);
  const set = boards(seed);
  const url =
    "https://game.chcbz.net/" +
    L("", "zh/") +
    "visual-memory-test/#pic/" +
    seed;
  const code = qr(0, "M");
  code.addData(url);
  code.make();
  const replay = `<a class="ms-replay" href="${url}">${code.createSvgTag(3, 12)}
    <div><strong>${L("Replay this set online", "扫码重玩同一组题")}</strong>
    <br>${L("Scan after round 3. Choose New puzzle for a fresh set.", "三轮结束后扫码重玩。点「换一组」可生成新题。")}
    <br>${url}</div></a>`;
  const round = (i) => L("Round " + (i + 1), "第 " + (i + 1) + " 轮");
  const sheet = (i, title, content) => `<section class="ms-page">
    <div class="ms-top"><b>Hugh Games</b><span>${L("Picture memory", "看图记忆")} · #${seed}</span><b>${i + 1} / 5</b></div>
    <div class="ms-title">${title}</div>${content}</section>`;
  const display = set
    .map(({ cells }, i) =>
      sheet(
        i,
        round(i) + " · " + L("Remember all nine", "记住九个位置"),
        `<div class="ms-board">${boardArt(cells)}</div>
     <div class="ms-note"><b>${L("5 seconds", "看图 5 秒")}</b>${L("Cover this page before looking at the questions.", "遮住本页后，再看本轮问题。")}</div>`,
      ),
    )
    .join("");
  const rows = (key) =>
    set
      .map(
        ({ cells, asks }, i) => `<div class="ms-row"><b>${round(i)}</b>
    ${asks
      .map(
        (
          id,
        ) => `<div class="ms-item"><svg viewBox="0 0 80 80">${iconArt(id)}</svg>
    <span>${pictures[id][zh ? 1 : 0]}</span><b>${key ? cells.indexOf(id) + 1 : ""}</b></div>`,
      )
      .join("")}</div>`,
      )
      .join("");
  const slots = `<div class="ms-slots">${Array.from({ length: 9 }, (_, i) => `<b>${i + 1}</b>`).join("")}</div>`;
  const student = sheet(
    3,
    L("Where was each picture?", "图案原来在哪一格？"),
    `<div class="ms-guide">${slots}<div>${L("Keep this sheet face down until the board is hidden. Write the original position (1–9) under each picture. Cover later rows with a blank sheet.", "看图时把答题纸反扣。图板收起后，在每个图案下填入原来的位置编号（1–9）。用白纸遮住未开始的题目。")}<br><br><b>${L("Name", "姓名")} ____________________</b></div></div>
    ${rows(false)}<div class="ms-note"><b>${L("Score", "得分")} ____ / 9</b>${L("One point per correct position.", "每个位置答对得 1 分。")}</div>${replay}`,
  );
  const key = sheet(
    4,
    L("Answer key · For the host", "主持人用 · 参考答案"),
    `<div class="ms-guide">${slots}<div>${L("Print single-sided. Keep pages 1–3 and this key. Give each player a copy of page 4 and a blank cover sheet. No phones needed.", "单面打印。主持人保留第 1–3 页图板和本页答案。每人发一张第 4 页答题纸和一张白纸，无需手机。")}</div></div>
    ${rows(true)}<div class="ms-instructions">${L("Show one board for five seconds, then hide it. Reveal only the matching row on page 4. Allow time to write, cover the sheet and repeat. Check all nine answers at the end. Highest score wins; equal scores tie.", "每次展示一张图板，5 秒后收起。让大家只露出答题纸上对应的一行。写完后盖住答题纸，再展示下一张。三轮结束一起核对，满分 9 分，得分高者胜，同分并列。")}</div>${replay}`,
  );
  return display + student + key;
}
