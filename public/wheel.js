import { games } from "./catalog.js";
import { shuffle, random } from "./engine.js";

// v1 mask bit order is part of published links, independent of catalog ordering.
const ids =
  "flash tug stop bank beat echo odd reverse match clock dash guard".split(" ");
export const selection = (mask) => ids.filter((_, i) => mask & (1 << i));
export const maskOf = (list) =>
  ids.reduce((mask, id, i) => (list.includes(id) ? mask | (1 << i) : mask), 0);
export function drawState(mask, seed, step) {
  const list = selection(mask);
  if (
    !Number.isInteger(mask) ||
    mask < 1 ||
    mask >= 1 << ids.length ||
    list.length < 2 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 4294967295 ||
    !Number.isInteger(step) ||
    step < 1 ||
    step > list.length
  )
    return null;
  const order = shuffle(list, random(seed)),
    picked = order.slice(0, step),
    winner = picked.at(-1);
  const sectors = list.filter((id) => id === winner || !picked.includes(id));
  const angle = -90 - (sectors.indexOf(winner) * 360) / sectors.length;
  return {
    mask,
    seed,
    step,
    picked,
    winner,
    sectors,
    angle,
    hash: "#spin/" + mask + "/" + seed + "/" + step,
  };
}
export function readDraw(hash) {
  const m = /^#spin\/([1-9]\d{0,3})\/(0|[1-9]\d{0,9})\/([1-9]\d?)$/.exec(hash);
  return m ? drawState(+m[1], +m[2], +m[3]) : null;
}
export function wheelSVG(list, zh) {
  const colors = ["#ffda58", "#b299ff", "#a1e0c3", "#ff966f"];
  const n = list.length;
  if (!n) return "";
  const half = Math.PI / n,
    x = 192 * Math.cos(half),
    y = 192 * Math.sin(half);
  return `<svg viewBox="-200 -200 400 400" xmlns="http://www.w3.org/2000/svg">${list
    .map((id, i) => {
      const label = games.find((g) => g[0] === id)[zh ? 3 : 2];
      const fill = colors[i % 4 === 0 && i === n - 1 && i > 0 ? 2 : i % 4];
      return `<g transform="rotate(${(i * 360) / n})" fill="${fill}" stroke="#211e2c" stroke-width="2">${n === 1 ? '<circle r="192"/>' : `<path d="M0 0L${x} ${-y} A192 192 0 0 1 ${x} ${y}Z"/>`}<text x="116" y="6" text-anchor="middle" stroke="none" fill="#211e2c" font-weight="850" font-size="${zh ? 21 : label.length >= 11 ? 16 : 18}">${label}</text></g>`;
    })
    .join(
      "",
    )}<circle r="192" fill="none" stroke="#211e2c" stroke-width="5"/><circle r="27" fill="#fffaf1" stroke="#211e2c" stroke-width="5"/><path fill="#211e2c" d="M-4 -17 H10 L2 -3 H12 L-8 18 L-3 4 H-12Z"/></svg>`;
}
