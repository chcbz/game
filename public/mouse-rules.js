export const buttons = ["left", "middle", "right"];
export const limits = [40, 80, 120];
export const cooldown = 700;
export function settings(hash) {
  const match = /^#mouse\/(left|right|middle)\/(40|80|120)\/(slow|free)$/.exec(
    hash,
  );
  return match ? { button: match[1], limit: +match[2], mode: match[3] } : null;
}
// Each guided cue accepts one intended press. Count extra downs during
// its entire wait, including the final cue. Compare unrounded timestamps.
export function sample({ button, limit, mode }) {
  const guided = mode === "slow";
  const stats = {
    downs: 0,
    cues: 0,
    short: 0,
    min: null,
    last: null,
    recent: [],
    waiting: false,
    done: false,
  };
  let previous = null;
  return {
    stats,
    press(which, time) {
      if (
        stats.done ||
        buttons[which] !== button ||
        !Number.isFinite(time) ||
        time < 0 ||
        (previous !== null && time < previous)
      )
        return false;
      if (guided && !stats.waiting) {
        stats.cues++;
        stats.waiting = true;
      }
      stats.downs++;
      if (previous !== null) {
        const gap = time - previous;
        stats.last = gap;
        stats.min = Math.min(stats.min ?? Infinity, gap);
        if (gap < limit) stats.short++;
        stats.recent.push(gap);
        if (stats.recent.length > 10) stats.recent.shift();
      }
      previous = time;
      return true;
    },
    ready() {
      stats.waiting = false;
      stats.done = stats.cues === 10;
    },
    disconnect() {
      previous = null;
    },
  };
}
