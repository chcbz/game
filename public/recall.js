import { boards, pictures } from "./picture-rules.js";

import { random, shuffle } from "./engine.js";

// A separate seed keeps the daily scored set unseen. Never offer the location
// of the second question as a distractor: that square must remain selectable.
export function inboxCard(seed) {
  const { cells, asks } = boards(seed)[0];
  const other = shuffle(
    cells.filter((id) => !asks.includes(id)),
    random(seed + 1),
  );
  const slots = [asks[0], ...other.slice(0, 2)]
    .map((id) => cells.indexOf(id) + 1)
    .sort((a, b) => a - b);
  return { seed, slots, cells, first: asks[0] };
}

// Each GIF is a fixed first board. Never publish a player's actual choices.
export const cards = [
  { seed: 513, slots: [2, 4, 8] },
  { seed: 628, slots: [1, 3, 7] },
  { seed: 914, slots: [1, 5, 9] },
];
export function recall(hash) {
  const match = /^#recall\/(513|628|914|12\d{7})\/([1-9])$/.exec(hash);
  if (!match) return null;
  const seed = Number(match[1]),
    slot = Number(match[2]);
  let card = cards.find((c) => c.seed === seed);
  if (!card) {
    const date = match[1].slice(1);
    const iso = date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6);
    if (
      !Number.isFinite(Date.parse(iso)) ||
      new Date(iso).toISOString().slice(0, 10) !== iso
    )
      return null;
    card = inboxCard(seed);
  }
  return card.slots.includes(slot) ? { seed, slot } : null;
}
export function challenge(card, zh) {
  const { seed, slots } = card;
  const origin = "https://game.chcbz.net";
  const target = origin + (zh ? "/zh/" : "/") + "visual-memory-test/";
  const first = boards(seed)[0].asks[0];
  const name = pictures[first][zh ? 1 : 0];
  const question = zh
    ? "记住九宫格，" + name + "在哪一格？"
    : "Memorize the grid. Where was the " + name.toLowerCase() + "?";
  const src = "/memory/recall-" + seed + ".gif";
  const links = slots.map((n) => ({
    n,
    url: target + "#recall/" + seed + "/" + n,
  }));
  const start = target + "#pic/" + seed;
  const again = zh ? "重新看图" : "Study again";
  const alt = zh ? "五秒记忆挑战 #" + seed : "5 second memory game #" + seed;
  const markdown = `![${alt}](${origin + src})

**${question}** ${links.map(({ n, url }) => `[**${n}**](${url})`).join(" · ")} · [${again}](${start})`;
  const html = `<img src="${origin + src}" width="720" style="max-width:100%;height:auto" alt="${alt}">
<p><strong>${question}</strong> ${links.map(({ n, url }) => `<a href="${url}">[${n}]</a>`).join(" · ")} · <a href="${start}">${again}</a></p>`;
  return { src, question, links, markdown, html };
}
