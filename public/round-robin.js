// Circle rotation with a single dummy for odd groups. Orient each pairing
// around the player-number circle so neither side gets more than one extra start.
export function fixtures(n) {
  if (!Number.isInteger(n) || n < 3 || n > 8) throw new RangeError("players");
  const ring = Array.from({ length: n }, (_, i) => i + 1);
  if (n % 2) ring.push(0);
  const all = [];
  for (let round = 1; round < ring.length; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      let a = ring[i],
        b = ring[ring.length - 1 - i];
      if (!a || !b) continue;
      const distance = (b - a + n) % n;
      if (distance > n / 2 || (distance === n / 2 && a > b)) [a, b] = [b, a];
      all.push({ round, a, b });
    }
    ring.splice(1, 0, ring.pop());
  }
  return all;
}
export function standings(n, results) {
  const table = Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    w: 0,
    d: 0,
    l: 0,
    pts: 0,
  }));
  fixtures(n).forEach(({ a, b }, i) => {
    const pair = [table[a - 1], table[b - 1]],
      side = results[i];
    if (side === -1) {
      for (const p of pair) {
        p.d++;
        p.pts++;
      }
    } else if (side === 0 || side === 1) {
      pair[side].w++;
      pair[side].pts += 3;
      pair[1 - side].l++;
    }
  });
  table.sort((a, b) => b.pts - a.pts || a.id - b.id);
  table.forEach(
    (p, i) =>
      (p.rank = i && p.pts === table[i - 1].pts ? table[i - 1].rank : i + 1),
  );
  return table;
}
export function leagueSize(hash) {
  const match = /^#league\/([3-8])(?:\/([1-9]\d?))?$/.exec(hash);
  if (!match) return null;
  const n = Number(match[1]);
  return Number(match[2]) > (n * (n - 1)) / 2 ? null : n;
}
