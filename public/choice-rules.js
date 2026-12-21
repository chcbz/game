export const trials = 12;
export const keys = (size) => (size === 4 ? "DFJK" : "FJ");
export function readChallenge(hash) {
  const m = /^#choice\/(2|4)(?:\/(0|[1-9]|1[0-2])\/(0|[1-9]\d{0,3}))?$/.exec(
    hash,
  );
  if (!m || +m[3] > 2000 || (m[2] === "0" && +m[3] !== 0)) return null;
  return {
    size: +m[1],
    target: m[2] === undefined ? null : { correct: +m[2], median: +m[3] },
  };
}
export function judge(expected, pressed, elapsed) {
  if (expected === null || elapsed < 0) return { status: "early" };
  if (elapsed >= 2000 || pressed === null) return { status: "late" };
  if (expected !== pressed) return { status: "wrong" };
  return { status: "hit", ms: Math.round(elapsed) };
}
export function score(rows) {
  const times = rows
    .filter((x) => x.status === "hit")
    .map((x) => x.ms)
    .sort((a, b) => a - b);
  const n = times.length;
  return {
    correct: n,
    median: n ? Math.round((times[(n - 1) >> 1] + times[n >> 1]) / 2) : 0,
  };
}
export function compare(a, b) {
  return Math.sign(a.correct - b.correct || b.median - a.median);
}
