import { boards, pictures } from "./picture-rules.js";

// Each GIF is a fixed first board. Never publish a player's actual choices.
export const cards = [
  { seed: 513, slots: [2, 4, 8] },
  { seed: 628, slots: [1, 3, 7] },
  { seed: 914, slots: [1, 5, 9] },
];
export function recall(hash) {
  const match = /^#recall\/(513|628|914)\/([1-9])$/.exec(hash);
  if (!match) return null;
  const seed = Number(match[1]),
    slot = Number(match[2]);
  return cards.find((c) => c.seed === seed)?.slots.includes(slot)
    ? { seed, slot }
    : null;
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
