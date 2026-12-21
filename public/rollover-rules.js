import { pairs } from "./keys.js";

export const jumpSteps = [
  ["KeyW"],
  ["Space"],
  ["KeyW", "Space"],
  ["ShiftLeft", "KeyW", "Space"],
  ["ShiftRight", "KeyW", "Space"],
  ["KeyW", "KeyA", "Space"],
  ["KeyW", "KeyD", "Space"],
];
export const presets = {
  jump: jumpSteps[0],
  move: ["KeyW", "KeyD", "Space"],
  race: ["KeyW", "KeyD", "ArrowUp", "ArrowLeft"],
  six: ["KeyA", "KeyS", "KeyD", "KeyJ", "KeyK", "KeyL"],
  ...pairs,
  free: [],
};
const rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
export const layout = [
  ...rows.map((row) =>
    Array.from(row, (k) => (/\d/.test(k) ? "Digit" : "Key") + k),
  ),
  [
    "ShiftLeft",
    "Space",
    "ArrowLeft",
    "ArrowUp",
    "ArrowDown",
    "ArrowRight",
    "ShiftRight",
  ],
];
const supported = new Set(layout.flat());
export const label = (code) =>
  ({
    ShiftLeft: "L⇧",
    ShiftRight: "R⇧",
    Space: "Space",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
  })[code] || code.at(-1);

// Keep only the currently depressed set and aggregate checks, never a typed sequence.
export function tester(id, target = presets[id]) {
  const down = new Set();
  let peak = 0,
    overlap = false,
    forward = false,
    reverse = false,
    clean = true;
  return {
    down,
    clear() {
      down.clear();
      clean = true;
    },
    release(code) {
      down.delete(code);
      if (!down.size) clean = true;
    },
    press(code) {
      if (!supported.has(code) || down.has(code)) return false;
      down.add(code);
      peak = Math.max(peak, down.size);
      if (!target.includes(code)) clean = false;
      if (clean && target.length && down.size === target.length) {
        overlap = true;
        if (target.length === 2) {
          if (code === target[1]) forward = true;
          else reverse = true;
        }
        clean = false;
      }
      return true;
    },
    get status() {
      return {
        peak,
        overlap,
        forward,
        reverse,
        passed:
          id !== "jump" && target.length === 2 ? forward && reverse : overlap,
      };
    },
  };
}

// Only step outcomes, never timing or the order of typed keys. A lost focus
// is not a release, and a missed combination requires explicit confirmation.
export function jumpGuide() {
  const results = jumpSteps.map(() => null);
  let index = 0;
  let current = tester("jump", jumpSteps[index]);
  function select(i) {
    index = i;
    current = tester("jump", jumpSteps[i] || []);
  }
  function record(seen) {
    results[index] = seen;
    select(results.indexOf(null));
  }
  return {
    results,
    get index() {
      return index;
    },
    get target() {
      return jumpSteps[index] || [];
    },
    get down() {
      return current.down;
    },
    get status() {
      return current.status;
    },
    retry(i) {
      if (jumpSteps[i]) {
        results[i] = null;
        select(i);
      }
    },
    skip() {
      if (index >= 0 && !current.down.size) record(false);
    },
    clear() {
      select(index);
    },
    press(code) {
      return index >= 0 && current.press(code);
    },
    release(code) {
      if (!current.down.has(code)) return;
      current.release(code);
      if (!current.down.size && current.status.passed) record(true);
    },
  };
}
