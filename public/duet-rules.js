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
export function validChart(notes) {
  return (
    Array.isArray(notes) &&
    notes.length === 16 &&
    notes.every((n) => ["L", "R", "B"].includes(n)) &&
    ["L", "R", "B"].every((n) => notes.filter((x) => x === n).length >= 2)
  );
}
export function invite(hash) {
  const m = /^#duet\/(80|100|120)(?:\/([lrb]{16}))?(?:\/([0-9]|1[0-6]))?$/.exec(
    hash,
  );
  if (!m) return null;
  const result = { bpm: +m[1], goal: m[3] === undefined ? null : +m[3] };
  if (m[2]) {
    result.notes = [...m[2].toUpperCase()];
    if (!validChart(result.notes)) return null;
  }
  return result;
}
export function makeRun(bpm, notes = chart) {
  if (!tempos.includes(bpm)) throw RangeError("Unknown tempo");
  if (!validChart(notes)) throw RangeError("Invalid rhythm");
  return {
    step: 60000 / bpm,
    notes: [...notes],
    taps: notes.map(() => [null, null]),
  };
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
  const kind = run.notes[index];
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
  const marks = run.notes.slice(0, count).map((_, i) => judge(run, i));
  let hits = 0,
    duos = 0,
    combo = 0,
    best = 0;
  marks.forEach((m, i) => {
    if (m === "hit") {
      hits++;
      if (run.notes[i] === "B") duos++;
      best = Math.max(best, ++combo);
    } else combo = 0;
  });
  return { hits, duos, combo, best, marks };
}

// Keep the original chart validation. A single bar can be all one lane.
export function practiceRun(bpm, notes, bar) {
  if (!Number.isInteger(bar) || bar < 0 || bar > 3)
    throw RangeError("Invalid bar");
  const run = makeRun(bpm, notes);
  run.bar = bar;
  run.notes = run.notes.map((_, i) => notes[4 * bar + (i % 4)]);
  return run;
}
export function barScores(marks) {
  return [0, 1, 2, 3].map(
    (i) => marks.slice(i * 4, i * 4 + 4).filter((m) => m === "hit").length,
  );
}
export function loopInvite(hash) {
  const m = /^#loop\/([1-4])\/(80|100|120)(?:\/([lrb]{16}))?$/.exec(hash);
  if (!m) return null;
  const target = invite("#duet/" + m[2] + (m[3] ? "/" + m[3] : ""));
  return target ? { ...target, bar: Number(m[1]) - 1 } : null;
}
