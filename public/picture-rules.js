import { random, shuffle } from "./engine.js";

// Keep this order stable: printed cards identify their boards by seed alone.
// Each path uses the same 80-unit coordinate system in SVG and Canvas.
export const pictures = [
  [
    "Star",
    "星星",
    "#ffda58",
    "M40 5 50 28 75 31 56 48 62 73 40 60 18 73 24 48 5 31 30 28Z",
    "M34 31 39 20",
  ],
  [
    "Cherry",
    "樱桃",
    "#ff7162",
    "M36 54a15 15 0 1 1-30 0 15 15 0 1 1 30 0 M74 55a15 15 0 1 1-30 0 15 15 0 1 1 30 0 M44 13Q23 2 13 14Q23 30 44 13Z",
    "M21 39Q38 32 44 13Q60 21 59 40M14 53l3-4M53 53l3-4",
  ],
  [
    "Moon",
    "月亮",
    "#bc9aff",
    "M54 8A33 33 0 1 0 73 55Q22 58 54 8Z",
    "M60 25v14M53 32h14",
  ],
  [
    "Boat",
    "帆船",
    "#72c7ff",
    "M5 51H75L61 69H21Z M39 6V44H9Z M47 18V44H69Z",
    "M28 60H51",
  ],
  [
    "Heart",
    "爱心",
    "#ff93c4",
    "M40 70 11 40C-7 15 25-4 40 20C55-4 87 15 69 40Z",
    "M17 28Q17 20 25 20",
  ],
  [
    "Leaf",
    "叶子",
    "#76d7a7",
    "M16 62Q-1 12 69 8Q77 77 16 62Z",
    "M8 73 54 25M32 48V31M32 48H49",
  ],
  [
    "Bolt",
    "闪电",
    "#ff985d",
    "M34 6H64L45 33H69L22 74 31 46H10Z",
    "M29 32 39 16",
  ],
  [
    "Ringed planet",
    "土星",
    "#84dfeb",
    "M68 40a28 28 0 1 1-56 0 28 28 0 1 1 56 0",
    "M13 42C-32 85 102 23 66 25M26 30l7-5",
  ],
  [
    "Crown",
    "皇冠",
    "#ffc74d",
    "M13 62 6 21 26 37 40 10 54 37 74 21 67 62Z",
    "M16 52H64M40 35V41",
  ],
];
const order = pictures.map((_, i) => i);
export function boards(seed) {
  const rng = random(seed);
  return [2, 3, 4].map((n) => ({
    cells: shuffle(order, rng),
    asks: shuffle(order, rng).slice(0, n),
  }));
}
export function invitation(hash) {
  const m = /^#(pic|card|pair)\/(0|[1-9]\d{0,9})(?:\/([0-9]))?$/.exec(hash);
  if (!m || +m[2] > 4294967295 || (m[1] !== "pic" && m[3] !== undefined))
    return null;
  return {
    seed: +m[2],
    pair: m[1] === "pair",
    scan: m[1] === "card",
    goal: m[3] === undefined ? null : +m[3],
  };
}
export function evaluate(board, picks) {
  return board.asks.map((icon, i) => ({
    icon,
    slot: board.cells.indexOf(icon),
    hit: board.cells[picks[i]] === icon,
  }));
}
// A player's marks and points are only computed once both turns are in.
export function duelResult(board, turns) {
  if (
    turns.length !== 2 ||
    ![0, 1].every((i) => turns[i]?.length === board.asks.length)
  )
    return null;
  const marks = turns.map((picks) => evaluate(board, picks));
  return { marks, points: marks.map((row) => row.filter((m) => m.hit).length) };
}
export function iconArt(id) {
  const [, , color, body, detail] = pictures[id];
  return `<g stroke="#211e2c" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path fill="${color}" d="${body}"/><path fill="none" d="${detail}"/></g>`;
}
export function boardArt(cells) {
  return `<svg viewBox="0 0 324 324" aria-hidden="true">${cells.map((id, i) => `<g transform="translate(${6 + (i % 3) * 106},${6 + Math.floor(i / 3) * 106})"><rect x="1" y="4" width="98" height="98" rx="18" fill="#211e2c"/><rect width="98" height="98" rx="18" stroke="#211e2c" stroke-width="4" fill="#fffaf1"/><g transform="translate(9 9)">${iconArt(id)}</g></g>`).join("")}</svg>`;
}

export function bonusBoard(seed) {
  const [{ cells, asks }] = boards(seed);
  // Never reveal a square that the player will be asked to find on scan.
  const other = pictures.map((_, id) => id).filter((id) => !asks.includes(id));
  const icon = other[seed % other.length];
  return {cells, icon};
}
