// Circle rotation with a single dummy for odd groups. Orient each pairing
// around the player-number circle so neither side gets more than one extra start.
export function fixtures(n, legs = 1) {
  if (legs !== 1 && legs !== 2) throw RangeError("legs");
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
  if (legs === 2) {
    const offset = ring.length - 1;
    return all.concat(
      all.map(({ a, b, round }) => ({ a: b, b: a, round: round + offset })),
    );
  }
  return all;
}
export function standings(n, results, legs = 1) {
  const table = Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    w: 0,
    d: 0,
    l: 0,
    pts: 0,
  }));
  fixtures(n, legs).forEach(({ a, b }, i) => {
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
export function leaguePath(n, legs = 1) {
  return "#league/" + (legs === 2 ? "double/" : "") + n;
}
export function leagueRoute(hash) {
  const match = /^#league\/(double\/)?([3-8])(?:\/([1-9]\d?))?$/.exec(hash);
  if (!match) return null;
  const n = Number(match[2]),
    legs = match[1] ? 2 : 1;
  return Number(match[3]) > (n * (n - 1) * legs) / 2 ? null : { n, legs };
}
export function leagueSize(hash) {
  return leagueRoute(hash)?.n ?? null;
}

// v1 freezes fixture order and 3/1/0 scoring. One symbol per match; no names,
// rankings or free text. Recompute the standings from validated results.
const outcomes = [null, 0, 1, -1];
const alphabet = "xabd";
export function tableHash(n, legs, results) {
  if (results.length !== fixtures(n, legs).length)
    throw RangeError("fixture count");
  const code = Array.from(results, (value) => {
    const index = outcomes.indexOf(value);
    if (index < 0) throw RangeError("outcome");
    return alphabet[index];
  }).join("");
  if (!/[abd]/.test(code)) throw RangeError("empty table");
  return "#table/v1/" + legs + "/" + n + "/" + code;
}
export function readTable(hash) {
  const m = /^#table\/v1\/([12])\/([3-8])\/([xabd]{3,56})$/.exec(hash);
  if (!m || !/[abd]/.test(m[3])) return null;
  const legs = Number(m[1]),
    n = Number(m[2]);
  if (m[3].length !== fixtures(n, legs).length) return null;
  return {
    legs,
    n,
    results: Array.from(m[3], (c) => outcomes[alphabet.indexOf(c)]),
  };
}
