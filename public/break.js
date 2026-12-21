import { random, shuffle } from "./engine.js";

// One deck for the projector and downloads. Never put answers in the question DOM.
export function breakDeck(seed, zh) {
  const L = (a, b) => (zh ? b : a);
  const rng = random(seed),
    pick = (n) => Math.floor(rng() * n);
  const range = Array.from({ length: 9 }, (_, i) => i);
  const odds = shuffle(
    Array.from({ length: 20 }, (_, i) => i + 1),
    rng,
  ).slice(0, 12);
  const hits = shuffle(range, rng).slice(0, 2 + pick(4));
  const pairs = range.map((i) => {
    const [a, b] = shuffle(range, rng);
    return "" + a + b + " · " + (hits.includes(i) ? "" + a + b : "" + b + a);
  });
  const digits = shuffle(range, rng).slice(0, 6);
  const gap = pick(4) + 1;
  const odd = (n) => n % 2 === 1,
    same = (_, i) => hits.includes(i);
  function reveal(items, valid) {
    const n = items.filter(valid).length;
    return {
      items,
      marks: items.map(valid),
      title: L(n + " correct tiles", "共 " + n + " 格符合条件"),
      hint: L("One point for the correct count.", "数量答对得 1 分。"),
    };
  }
  return [
    {
      round: 0,
      title: L("Team brain break", "团队破冰三连赛"),
      hint: L(
        "One point per round. Highest score wins. Ties share the win.",
        "每轮答对得 1 分，总分最高获胜，同分并列。",
      ),
      items: L(
        ["Form teams", "Write one answer", "Reveal together"],
        ["分成小队", "每队写一个答案", "同时亮答案"],
      ),
    },
    {
      round: 1,
      title: L("How many odd numbers?", "有几个奇数？"),
      hint: L(
        "Count the tiles ending in 1, 3, 5, 7 or 9. Write the total.",
        "数出末位是 1、3、5、7、9 的格子，写下总数。",
      ),
      items: odds,
    },
    { round: 1, ...reveal(odds, odd), game: "odd" },
    {
      round: 2,
      title: L("How many pairs match?", "有几组完全相同？"),
      hint: L(
        "Compare both codes in each tile. Order matters.",
        "比较每一格里的两串数字，顺序也要相同。",
      ),
      items: pairs,
    },
    { round: 2, ...reveal(pairs, same), game: "match" },
    {
      round: 3,
      title: L("Remember the sequence", "记住这串数字"),
      hint: L(
        "No writing yet. Host: advance after five seconds.",
        "先别动笔。主持人展示 5 秒后翻页。",
      ),
      items: digits,
    },
    {
      round: 3,
      title: L("Which digit is missing?", "消失的数字是几？"),
      hint: L(
        "Write the missing digit. Then show your answer.",
        "写出问号处的数字，再一起亮答案。",
      ),
      items: digits.map((v, i) => (i === gap ? "?" : v)),
    },
    {
      round: 3,
      title: L("Missing digit: ", "消失的数字：") + digits[gap],
      hint: L(
        "One point if correct. Add your three scores!",
        "答对得 1 分。算算三轮一共得了几分？",
      ),
      items: digits,
      marks: digits.map((_, i) => i === gap),
      game: "echo",
    },
  ];
}
export function breakSlide(s, i, zh, qr = "") {
  const L = (a, b) => (zh ? b : a);
  const link =
    "https://game.chcbz.net/" + (zh ? "zh/" : "") + "play/" + s.game + "/";
  return `<div class="break-slide"><div class="break-top"><b>Hugh Games</b><span>${s.round ? L("ROUND ", "第 ") + s.round + L(" / 3", " 轮") : L("HOW TO PLAY", "游戏规则")}</span><span>0${i + 1} / 08</span></div>
 <div class="break-body"><div><h2>${s.title}</h2><p>${s.hint}</p>
 <div class="break-grid break-n${s.items.length}">${s.items.map((item, j) => `<div class="${s.marks?.[j] ? "yes" : ""}">${item}</div>`).join("")}</div></div>
 ${s.game ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${qr}${L("Play a 2P game", "双人加赛")} ↗</a>` : ""}</div></div>`;
}
