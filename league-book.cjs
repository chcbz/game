// Optional release tool, not loaded by the game or the static build.
const Excel = require("exceljs");
const assert = require("node:assert/strict");
const double = process.argv.includes("--double");
const legs = double ? 2 : 1;
const check = process.argv.includes("--check");
const ink = "FF211C32",
  sun = "FFFFDC61",
  mint = "FFD5FAE7",
  white = "FFFFFFFF";
function paint(c, bg, fg = ink, bold = false, size = 11) {
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
  c.font = { name: "Calibri", size, bold, color: { argb: fg } };
  c.alignment = { horizontal: "center", vertical: "middle", shrinkToFit: true };
  c.border = { bottom: { style: "thin", color: { argb: "FFE0DCE7" } } };
}
function makeSheet(book, n, list, L, url) {
  const s = book.addWorksheet(n + L(" teams", " 队"), {
    views: [{ showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: "portrait",
      fitToPage: true,
      fitToHeight: 1,
      fitToWidth: 1,
    },
  });
  s.properties.defaultRowHeight = 17;
  [9, 20, 9, 9, 20, 9, 10, 10].forEach(
    (w, i) => (s.getColumn(i + 1).width = w),
  );
  function banner(i, v, bg, fg, size) {
    s.mergeCells("A" + i + ":H" + i);
    const c = s.getCell("A" + i);
    c.value = v;
    paint(c, bg, fg, true, size);
    s.getRow(i).height = size + 12;
  }
  banner(
    1,
    L(
      n +
        (double
          ? "-team double round robin   /   "
          : "-team round robin   /   ") +
        list.length +
        " matches",
      n +
        (double ? " 队双循环赛   /   " : " 队单循环赛   /   ") +
        list.length +
        " 场",
    ) + "     ·     Hugh Games",
    ink,
    white,
    16,
  );
  banner(
    2,
    L(
      "Edit yellow cells only. Enter BOTH scores. Win 3 · Draw 1 · Loss 0. Ties share rank.",
      "只编辑黄色格：填写队名、双方比分。胜 3 分，平 1 分，负 0 分。同分并列。",
    ),
    mint,
    ink,
    11,
  );
  banner(
    3,
    {
      text: L("Play this schedule online", "在线玩同一赛程") + "   →   " + url,
      hyperlink: url,
    },
    white,
    "FF4233AE",
    10,
  );
  function row(i, values, edit = [], bg = ink) {
    const r = s.getRow(i);
    r.values = values;
    values.forEach((_, j) =>
      paint(
        r.getCell(j + 1),
        edit.includes(j) ? sun : bg,
        bg === ink ? white : ink,
        bg === ink || edit.includes(j),
      ),
    );
  }
  const f = (formula, result = 0) => ({ formula, result });
  row(
    4,
    L(
      ["ID", "Team name", "W", "D", "L", "Played", "Pts", "Rank"],
      ["编号", "队名", "胜", "平", "负", "已赛", "积分", "排名"],
    ),
  );
  for (let t = 1; t <= n; t++) {
    const i = t + 4;
    function total(code) {
      return f(
        list
          .flatMap(({ a, b }, k) =>
            a === t || b === t
              ? [
                  "IF(F" +
                    (k + 15) +
                    '="' +
                    (a === t ? code : { A: "B", B: "A", D: "D" }[code]) +
                    '",1,0)',
                ]
              : [],
          )
          .join("+"),
      );
    }
    row(
      i,
      [
        "P" + t,
        "P" + t,
        total("A"),
        total("D"),
        total("B"),
        f("SUM(C" + i + ":E" + i + ")"),
        f("3*C" + i + "+D" + i),
        f("1+COUNTIF($G$5:$G$" + (4 + n) + ',">"&G' + i + ")", 1),
      ],
      [1],
      i % 2 ? white : mint,
    );
  }
  for (let i = 5 + n; i < 13; i++) s.getRow(i).hidden = true;
  banner(
    13,
    L(
      "A = orange wins    /    B = purple wins    /    D = draw    /    Blank = pending",
      "A = 橙方胜    /    B = 紫方胜    /    D = 平局    /    空白 = 未赛",
    ),
    mint,
    ink,
    11,
  );
  row(
    14,
    L(
      [
        "Round",
        "A · Orange",
        "A pts",
        "B pts",
        "B · Purple",
        "Result",
        "Bye",
        "Match",
      ],
      [
        "轮次",
        "A · 橙方",
        "A 得分",
        "B 得分",
        "B · 紫方",
        "赛果",
        "轮空",
        "场次",
      ],
    ),
  );
  list.forEach(({ round, a, b }, k) => {
    const i = k + 15;
    const bye = Array.from({ length: n }, (_, j) => j + 1).find((t) =>
      list.every((m) => m.round !== round || (m.a !== t && m.b !== t)),
    );
    row(
      i,
      [
        round,
        f("B" + (a + 4), "P" + a),
        null,
        null,
        f("B" + (b + 4), "P" + b),
        f(
          "IF(COUNT(C" +
            i +
            ":D" +
            i +
            ')<2,"",IF(C' +
            i +
            "=D" +
            i +
            ',"D",IF(C' +
            i +
            ">D" +
            i +
            ',"A","B")))',
          "",
        ),
        bye ? "P" + bye : "–",
        { text: "#" + (k + 1) + " ↗", hyperlink: url + "/" + (k + 1) },
      ],
      [2, 3],
      round % 2 ? white : "FFF2EEFF",
    );
    paint(s.getCell("H" + i), "FFE6E1FF", "FF4233AE", true);
    for (const col of ["C", "D"])
      s.getCell(col + i).dataValidation = {
        type: "whole",
        operator: "between",
        allowBlank: true,
        showErrorMessage: true,
        error: L("Enter 0–99999", "请输入 0–99999 的整数"),
        formulae: [0, 99999],
      };
  });
}
function verify(s, n, list, url, standings) {
  const { HyperFormula } = require("hyperformula");
  assert.equal(s.getCell("A3").hyperlink, url);
  list.forEach((_, i) =>
    assert.equal(s.getCell("H" + (15 + i)).hyperlink, url + "/" + (i + 1)),
  );
  const rows = s
    .getSheetValues()
    .slice(1)
    .map((r) =>
      Array.from({ length: 8 }, (_, i) => {
        const v = r?.[i + 1];
        return v?.formula ? "=" + v.formula : (v?.text ?? v ?? null);
      }),
    );
  const h = HyperFormula.buildFromArray(
    Array.from(rows, (r) => r || []),
    { licenseKey: "gpl-v3" },
  );
  const set = (row, col, v) => h.setCellContents({ sheet: 0, row, col }, [[v]]);
  set(4, 1, "Hugh");
  for (const pattern of [[null], [-1], [0, 1, -1, null, 1], [1, 0]]) {
    const scores = list.map((_, i) => pattern[i % pattern.length]);
    scores.forEach((side, k) => {
      set(k + 14, 2, side === 0 ? 1 : 0);
      set(k + 14, 3, side === null ? null : side === 1 ? 1 : 0);
    });
    const grid = h.getSheetValues(0);
    for (const p of standings(n, scores, legs))
      assert.deepEqual(grid[p.id + 3].slice(2, 8), [
        p.w,
        p.d,
        p.l,
        p.w + p.d + p.l,
        p.pts,
        p.rank,
      ]);
    list.forEach(({ a, b }, i) => {
      for (const [id, col] of [
        [a, 1],
        [b, 4],
      ])
        assert.equal(grid[i + 14][col], id === 1 ? "Hugh" : "P" + id);
    });
  }
  h.destroy();
}
(async () => {
  const { fixtures, standings, leaguePath } =
    await import("./public/round-robin.js");
  for (const lang of ["en", "zh"]) {
    const zh = lang === "zh",
      L = (en, cn) => (zh ? cn : en);
    const path =
      "public/print/" +
      (double ? "double-" : "") +
      "round-robin-" +
      lang +
      ".xlsx";
    const book = new Excel.Workbook();
    book.creator = "Hugh Games";
    book.created = book.modified = new Date("2026-12-21T00:00:00Z");
    book.calcProperties.fullCalcOnLoad = true;
    if (check) await book.xlsx.readFile(path);
    for (let n = 3; n <= 8; n++) {
      const url =
        "https://game.chcbz.net/" +
        L("", "zh/") +
        "team-building-games/" +
        leaguePath(n, legs);
      if (check)
        verify(book.worksheets[n - 3], n, fixtures(n, legs), url, standings);
      else makeSheet(book, n, fixtures(n, legs), L, url);
    }
    if (!check) await book.xlsx.writeFile(path);
    console.log(path, check ? "verified" : "written");
  }
})();
