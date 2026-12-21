// The chart and windows are part of the shared #duet/tempo/score format.
export const tempos = [80, 100, 120];
export const chart = [
  "L",
  "R",
  "L",
  "B",
  "R",
  "L",
  "R",
  "B",
  "L",
  "L",
  "B",
  "B",
  "R",
  "R",
  "B",
  "B",
];
export function invite(hash) {
  const m = /^#duet\/(80|100|120)(?:\/([0-9]|1[0-6]))?$/.exec(hash);
  return m ? { bpm: +m[1], goal: m[2] === undefined ? null : +m[2] } : null;
}
export function makeRun(bpm) {
  if (!tempos.includes(bpm)) throw RangeError("Unknown tempo");
  return { step: 60000 / bpm, taps: chart.map(() => [null, null]) };
}
// Times relative to the first scoring beat. Assign each press to exactly
// one beat, and ignore repeats on that side until the next beat.
export function strike(run, side, ms) {
  if (![0, 1].includes(side) || !Number.isFinite(ms)) return false;
  const index = Math.floor(ms / run.step + 0.5);
  const row = run.taps[index];
  if (!row || row[side] !== null) return false;
  row[side] = ms - index * run.step;
  return true;
}
export function judge(run, index) {
  const [left, right] = run.taps[index];
  const kind = chart[index];
  if ((kind === "L" && right !== null) || (kind === "R" && left !== null))
    return "extra";
  const offsets = kind === "B" ? [left, right] : [kind === "L" ? left : right];
  if (offsets.includes(null)) return "miss";
  for (const offset of offsets)
    if (Math.abs(offset) > 150) return offset < 0 ? "early" : "late";
  if (kind === "B" && Math.abs(left - right) > 90) return "split";
  return "hit";
}
export function summary(run, count = chart.length) {
  const marks = chart.slice(0, count).map((_, i) => judge(run, i));
  let hits = 0,
    duos = 0,
    combo = 0,
    best = 0;
  marks.forEach((m, i) => {
    if (m === "hit") {
      hits++;
      if (chart[i] === "B") duos++;
      best = Math.max(best, ++combo);
    } else combo = 0;
  });
  return { hits, duos, combo, best, marks };
}
