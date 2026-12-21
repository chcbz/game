// Coordinates are relative to the test pad, never the whole display.
export const columns = 4,
  rows = 6;
export function square(x, y, width = columns, height = rows) {
  if (!(x >= 0 && x < 1 && y >= 0 && y < 1)) return null;
  return Math.floor(y * height) * width + Math.floor(x * width);
}
export const rounds = [
  [6, 17],
  [1, 22],
  [11, 12],
  [4, 19],
  [9, 14],
];
export function matching(points, round) {
  const target = rounds[round];
  return (
    !!target &&
    points.size === 2 &&
    target.every((cell) => [...points.values()].includes(cell))
  );
}
export function session() {
  const points = new Map(),
    visited = new Set();
  let peak = 0,
    round = 0,
    wait = false;
  function update(id, cell) {
    points.set(id, cell);
    if (cell !== null) visited.add(cell);
    peak = Math.max(
      peak,
      [...points.values()].filter((c) => c !== null).length,
    );
  }
  return {
    points,
    visited,
    get peak() {
      return peak;
    },
    get round() {
      return round;
    },
    get waiting() {
      return wait;
    },
    get ready() {
      return !wait && matching(points, round);
    },
    down: update,
    move(id, cell) {
      if (points.has(id)) update(id, cell);
    },
    up(id) {
      points.delete(id);
      if (!points.size) wait = false;
    },
    clear() {
      points.clear();
      wait = false;
    },
    advance() {
      if (this.ready) {
        round++;
        wait = true;
        return true;
      }
      return false;
    },
  };
}
